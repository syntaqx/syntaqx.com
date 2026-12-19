+++
title = "Metrics"
description = "Instrument types, temporality, histograms that aggregate, RED and USE, cardinality and its bill, exemplars, recording rules, and pull versus push."
category = "Observability"
order = 2403
tags = ["observability", "metrics", "prometheus", "opentelemetry", "histograms", "cardinality"]
+++

Metrics are the cheapest signal and the one alerts fire on. A metric is a number aggregated over time: requests counted, durations bucketed, a queue's depth sampled. Aggregation makes them cheap (a million requests become a few numbers per interval) and limits them: once a value is folded into a count, the individual request is gone. Metrics answer "is something wrong, and how much?"; [traces](/docs/observability/tracing) and [logs](/docs/observability/logs) answer "for which request, and why?".

I instrument with the [OpenTelemetry](/docs/observability/opentelemetry) metrics API and store in Prometheus or something that speaks its query language. The concepts come from the [OpenTelemetry metrics specification](https://opentelemetry.io/docs/specs/otel/metrics/) and the [Prometheus best-practice guides](https://prometheus.io/docs/practices/naming/), which agree more than their vocabularies suggest.

## Instrument Types

The OpenTelemetry metrics API (status: "Stable, except where otherwise specified") defines a few instruments. The choice matters: the instrument decides how values combine across time and instances.

| Instrument | The spec says | Use it for |
| --- | --- | --- |
| Counter | "supports non-negative increments" | Requests served, bytes sent, orders placed |
| UpDownCounter | "supports increments and decrements" | Items in a queue, open connections, in-flight requests |
| Gauge | records "non-additive value(s)" | Temperature, CPU utilization, a config version |
| Histogram | reports "arbitrary values" whose distribution matters | Request duration, payload size, batch size |

Counter, UpDownCounter and Gauge each have an asynchronous form, a callback the SDK calls at collection time. Use it when the value already exists (the runtime's heap size, a pool's free connections) instead of counting it again.

The deciding question: **does adding values from two instances mean something?** Two servers' request counts add up to the fleet's, so that's a counter. In-flight requests add up too but go down as well as up: an UpDownCounter. CPU temperatures don't add to anything: a gauge. The spec agrees: "if the value is monotonically increasing, use Counter instead," and "if the value is non-additive, use Asynchronous Gauge instead."

```go tab="Go"
meter := otel.Meter("checkout")

orders, _ := meter.Int64Counter("checkout.orders",
    metric.WithUnit("{order}"))
orders.Add(ctx, 1, metric.WithAttributes(
    attribute.String("payment.method", "card")))

duration, _ := meter.Float64Histogram("checkout.duration",
    metric.WithUnit("s"))
duration.Record(ctx, elapsed.Seconds())
```

```rust tab="Rust"
let meter = global::meter("checkout");

let orders = meter.u64_counter("checkout.orders").with_unit("{order}").build();
orders.add(1, &[KeyValue::new("payment.method", "card")]);

let duration = meter.f64_histogram("checkout.duration").with_unit("s").build();
duration.record(elapsed.as_secs_f64(), &[]);
```

```python tab="Python"
from opentelemetry import metrics

meter = metrics.get_meter("checkout")

orders = meter.create_counter("checkout.orders", unit="{order}")
orders.add(1, {"payment.method": "card"})

duration = meter.create_histogram("checkout.duration", unit="s")
duration.record(elapsed_seconds)
```

```ts tab="Node.js"
import { metrics } from "@opentelemetry/api";

const meter = metrics.getMeter("checkout");

const orders = meter.createCounter("checkout.orders", { unit: "{order}" });
orders.add(1, { "payment.method": "card" });

const duration = meter.createHistogram("checkout.duration", { unit: "s" });
duration.record(elapsedSeconds);
```

```java tab="Java"
Meter meter = GlobalOpenTelemetry.getMeter("checkout");

LongCounter orders = meter.counterBuilder("checkout.orders")
    .setUnit("{order}").build();
orders.add(1, Attributes.of(stringKey("payment.method"), "card"));

DoubleHistogram duration = meter.histogramBuilder("checkout.duration")
    .setUnit("s").build();
duration.record(elapsedSeconds);
```

Units are part of the name's contract. Prometheus wants base units (seconds, bytes) as a plural suffix (`http_request_duration_seconds`) and `_total` on counters; OpenTelemetry carries the unit as metadata (`s`, `By`) and the Prometheus exporter adds the suffixes. Mixing milliseconds and seconds on one axis is a bug waiting for an incident. Where a [semantic convention](https://opentelemetry.io/docs/specs/semconv/) exists, use its name: `http.server.request.duration` is a stable histogram in seconds that any backend knowing the convention charts without configuration.

## Temporality: Cumulative or Delta

A counter can be reported two ways, which the [data model](https://opentelemetry.io/docs/specs/otel/metrics/data-model/) defines by start time. With **cumulative** temporality, the model Prometheus uses, "successive data points repeat the starting timestamp": each report is the count since the process started. With **delta** temporality, the model StatsD uses, "successive data points advance the starting timestamp": each report is the count since the last one.

| | Cumulative | Delta |
| --- | --- | --- |
| A lost report | Costs nothing; the next one includes it | Loses that interval's counts for good |
| A process restart | Shows as a reset; `rate()` handles it | Invisible |
| Memory in the SDK | Keeps every series it has seen | Can forget series after each export |
| Native to | Prometheus, OpenMetrics | StatsD, several commercial backends |

Pick the one your backend wants and set it once on the exporter. Prometheus states that "cumulative temporality is the default in Prometheus," and warns that `rate()` and `increase()` "are designed for cumulative metrics." Its OTLP receiver can convert delta to cumulative behind an experimental flag (`otlp-deltatocumulative`). Converting in the [Collector](/docs/observability/collector) also works, as long as every delta stream for a series reaches the same converter.

## Histograms, Summaries and Percentiles

Latency is a distribution, and the mean hides it. The [SRE Book](https://sre.google/sre-book/monitoring-distributed-systems/) recommends collecting "request counts bucketed by latencies (suitable for rendering a histogram), rather than actual latencies": the histogram's job.

Two ways to get a percentile out of a service; only one survives a fleet:

- **A summary** computes quantiles (p50, p99) inside each process. Accurate for that process, useless beyond it: Prometheus lists summary aggregation as "Not aggregatable," noting that "averaging the quantiles yields statistically nonsensical values." The p99 of ten servers isn't the average of their p99s.
- **A histogram** exports counts per bucket. Buckets from every instance add up, and the percentile is estimated at query time over any set of instances, routes or regions. The cost is precision: for a classic histogram the "Error is limited by the width of the bucket the quantile is located in."

My rule: **histograms everywhere, summaries never**, unless one process's exact quantile is the only question.

### Explicit Buckets or Exponential

A classic histogram has fixed boundaries chosen up front; choose badly and the interesting latencies land in one wide bucket. The OpenTelemetry SDK's default boundaries are `[0, 5, 10, 25, 50, 75, 100, 250, 500, 750, 1000, 2500, 5000, 7500, 10000]`, shaped for milliseconds and wrong for seconds; the HTTP semantic conventions advise `[0.005, 0.01, 0.025, 0.05, 0.075, 0.1, 0.25, 0.5, 0.75, 1, 2.5, 5, 7.5, 10]` for `http.server.request.duration`. Changing boundaries later breaks aggregation across the change.

An **exponential histogram** removes the choice. OpenTelemetry's version places boundaries at powers of a base set by a `scale` parameter, "suitable for conveying high dynamic range data with small relative error," and the SDK fits the scale to the data within 160 buckets by default. Prometheus's **native histograms** are the same idea ("The Prom _schema_ is equal to the _scale_ in OTel"), with sparse buckets so empty ones cost almost nothing. They became stable in Prometheus v3.8.0 and need `scrape_native_histograms` enabled and protobuf scraping negotiated. Prometheus now advises: "If you can, use native histograms and prefer them over both classic histograms and summaries."

My default for new services is exponential histograms end to end, falling back to explicit buckets with semantic-convention boundaries where a backend can't store them.

## What to Measure: Golden Signals, RED and USE

Three overlapping checklists, each for a different kind of thing:

| Method | For | Signals |
| --- | --- | --- |
| [Four golden signals](https://sre.google/sre-book/monitoring-distributed-systems/) (Google SRE) | A user-facing service | Latency, traffic, errors, saturation |
| [RED](https://grafana.com/blog/2018/08/02/the-red-method-how-to-instrument-your-services/) (Tom Wilkie) | Every service, including internal ones | Rate, errors, duration |
| [USE](https://www.brendangregg.com/usemethod.html) (Brendan Gregg) | Every resource: CPU, disk, pool, queue | Utilization, saturation, errors |

RED is the golden signals without saturation; USE is where saturation lives. Gregg: "For every resource, check utilization, saturation, and errors," with saturation "the degree to which the resource has extra work which it can't service, often queued." Wilkie calls them "two different views on the same system": RED for what callers experience, USE for why the machine struggles.

Every service exports RED for inbound requests and for each dependency it calls (split by dependency, so a slow API points at the database or the processor), and every bounded resource (connection pool, worker pool, queue, disk) exports USE. Two refinements from the SRE Book: track failed-request latency separately, because a fast `500` drags the average down while users suffer, and count errors that aren't `5xx` (a `200` with the wrong content, a response slower than promised). Prometheus's [instrumentation guide](https://prometheus.io/docs/practices/instrumentation/) adds that online-serving systems "should be monitored on both the client and server side."

## Business Metrics Are First-Class

Request metrics say the service is up; business metrics say it's working. Orders per minute, sign-ups completed, authorization rate by processor, messages delivered within the promise, jobs stuck in `pending`: each shows trouble that never produces an error, like a broken checkout button that sends no request, or a processor declining everything with a healthy `200`.

- **Emit them from the service, as metrics,** beside the technical ones, with the same instruments and label discipline. A daily warehouse report is analytics; a counter on the hot path is monitoring ([Analyzing Product Data](/docs/product-analytics/analyzing-product-data) covers the other side).
- **Alert on the rate against its own past.** Orders per minute has a daily shape; "30% below the same hour last week" catches a silent failure no error rate will.
- **Put them on the service's dashboard,** below the golden signals ([Dashboards & Alerts](/docs/observability/dashboards-and-alerts)).

## Cardinality

Every distinct combination of label values is a separate time series. Prometheus: "every unique combination of key-value label pairs represents a new time series," which "can dramatically increase the amount of data stored." Labels multiply: a metric with `route` (50 values), `status` (10) and `region` (5) is up to 2,500 series per instance, before anyone adds `customer_id`.

The guidance is concrete:

- Prometheus's [instrumentation guide](https://prometheus.io/docs/practices/instrumentation/#do-not-overuse-labels): "try to keep the cardinality of your metrics below 10," "The vast majority of your metrics should have no labels," and for anything "over 100 or the potential to grow that large, investigate alternate solutions." Its example, a per-user label across 10,000 users on 10,000 nodes, reaches "a double digit number of millions" of series.
- Vendors bill on the same unit. Datadog defines a custom metric as "a unique combination of a metric's name and tag values (including the host tag)," so each new label value is a new invoice line. Vendor pricing models are in [Observability Platforms](/books/hosting-and-cloud/observability-platforms).
- The OpenTelemetry SDK caps each metric stream at 2000 combinations by default; new ones fold into one series with `otel.metric.overflow=true`. Seeing that attribute on a dashboard means a label is out of control.

My rules: labels are **bounded enums**. Route templates (`/orders/{id}`), never raw paths; status classes or codes, never error messages; processor names, never payment IDs; customer _tier_, never customer ID. Per-entity detail belongs on spans and log lines, priced per event rather than per combination, which an [exemplar](#exemplars) can link to.

## Exemplars

An exemplar is a sample request pinned to a metric point. The [data model](https://opentelemetry.io/docs/specs/otel/metrics/data-model/#exemplars) defines it as "a recorded value that associates OpenTelemetry context to a metric event": in practice, a trace ID on a histogram bucket. The dot in a latency chart's p99 band links to a trace that landed there.

```text
http_request_duration_seconds_bucket{route="/orders/{id}",le="0.5"} 1142 # {trace_id="4bf92f3577b34da6a3ce929d0e0e4736"} 0.47
```

- **OpenTelemetry SDKs record them by default** for measurements inside a sampled span: the default exemplar filter "SHOULD be `TraceBased`."
- **OpenMetrics carries them** in the text format, limited to 128 UTF-8 characters of labels: room for a trace ID and little else.
- **Prometheus stores them** only with `--enable-feature=exemplar-storage`, in "a fixed size circular buffer," so they cover recent incidents, not history.

Exemplars are the cheapest bridge from the cheap signal to the detailed one, and why high-cardinality IDs never need to be labels. They only work if the trace was kept, so pair them with tail sampling that keeps slow and failed traces ([Tracing](/docs/observability/tracing)).

## Recording Rules and Pre-Aggregation

A dashboard that computes the fleet's p99 from raw buckets across every pod on every refresh is slow and expensive. Recording rules "precompute frequently needed or computationally expensive expressions and save their result as a new set of time series."

```yaml tab="Prometheus"
groups:
  - name: checkout
    rules:
      - record: job:http_requests:rate5m
        expr: sum by (job, status_class) (rate(http_requests_total[5m]))
      - record: job:http_request_duration_seconds:p99_5m
        expr: >
          histogram_quantile(0.99,
            sum by (job, le) (rate(http_request_duration_seconds_bucket[5m])))
```

- **Record what dashboards and alerts read:** RED per service, SLO ratios, burn rates. [SLO burn-rate alerts](/docs/operations/slos#alerting-on-burn-rate) over a 3-day window are impractical without them.
- **Aggregate away labels you never query.** Dropping `pod` and `instance` turns thousands of series into dozens and lets the raw ones age out on shorter retention.
- **Pre-aggregate before storage when the label is the cost.** The [Collector](/docs/observability/collector) can drop or merge attributes before export, cheaper than storing a dimension and summing it away.

## Pull or Push

Prometheus pulls: it scrapes each target's HTTP endpoint on a schedule. OTLP, OpenTelemetry's native protocol, pushes: the SDK exports to a Collector or backend. Prometheus now accepts both, serving OTLP on `/api/v1/otlp/v1/metrics` with `--web.enable-otlp-receiver`.

| | Pull (scrape) | Push (OTLP) |
| --- | --- | --- |
| Liveness | A failed scrape is itself a signal (`up == 0`) | Silence is ambiguous: dead, or idle? |
| Short-lived work | Batch jobs and functions end before the scrape | Exports before exit |
| Networking | Scraper must reach every target | Targets reach one endpoint, through NAT and firewalls |
| Discovery | Scraper needs service discovery | Each process needs the endpoint's address |

My default is OTLP push from the SDK to a local [Collector](/docs/observability/collector), which handles temporality, attributes and batching and exports to whatever the backend speaks. Things that already expose a Prometheus endpoint (databases, proxies, Kubernetes components) get scraped by the Collector's Prometheus receiver, so there's one pipeline. With push, alert on missing data per service (`absent()`, or the backend's equivalent) to recover what `up` gave for free.

## Checklist

- Instruments match the data: counters for things that only go up, UpDownCounters for levels, gauges for non-additive values, histograms for distributions.
- Units are base units, declared once; names follow semantic conventions where one exists.
- Temporality is set on the exporter to what the backend expects.
- Latency is a histogram, exponential where supported; no summaries averaged across instances.
- Every service exports RED for inbound requests and per dependency; every bounded resource exports USE.
- Business metrics sit beside technical ones and alert against their own history.
- Labels are bounded enums; IDs go on spans, logs and exemplars.
- Dashboards and SLO alerts read recording rules, not raw series.

## References

**Specifications**

- [OpenTelemetry: Metrics API](https://opentelemetry.io/docs/specs/otel/metrics/api/), instrument kinds and when to use each
- [OpenTelemetry: Metrics data model](https://opentelemetry.io/docs/specs/otel/metrics/data-model/), temporality, exponential histograms and exemplars
- [OpenTelemetry: Metrics SDK](https://opentelemetry.io/docs/specs/otel/metrics/sdk/), default bucket boundaries, exponential histogram size, the 2000-series cardinality limit and the `TraceBased` exemplar filter
- [OpenTelemetry: HTTP metrics semantic conventions](https://opentelemetry.io/docs/specs/semconv/http/http-metrics/), `http.server.request.duration` and its advised buckets
- [OpenMetrics specification](https://prometheus.io/docs/specs/om/open_metrics_spec/), exemplars and their 128-character limit
- [Prometheus: Native histograms](https://prometheus.io/docs/specs/native_histograms/), schemas, the mapping to OpenTelemetry scale, and stability from v3.8.0

**In practice**

- [Prometheus: Metric and label naming](https://prometheus.io/docs/practices/naming/), base units, suffixes and labels as series
- [Prometheus: Instrumentation](https://prometheus.io/docs/practices/instrumentation/), what to measure in online-serving systems and the cardinality guideline
- [Prometheus: Histograms and summaries](https://prometheus.io/docs/practices/histograms/), why summary quantiles can't be aggregated
- [Prometheus: Recording rules](https://prometheus.io/docs/prometheus/latest/configuration/recording_rules/), precomputing expensive expressions
- [Prometheus: Using Prometheus as an OpenTelemetry backend](https://prometheus.io/docs/guides/opentelemetry/), the OTLP receiver and delta temporality
- [Prometheus: Feature flags](https://prometheus.io/docs/prometheus/latest/feature_flags/), exemplar storage and delta-to-cumulative conversion
- [Google SRE Book: Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/), the four golden signals and worrying about the tail
- [Grafana: The RED method](https://grafana.com/blog/2018/08/02/the-red-method-how-to-instrument-your-services/), rate, errors and duration for services
- [Brendan Gregg: The USE method](https://www.brendangregg.com/usemethod.html), utilization, saturation and errors for resources
- [Datadog: Custom metrics](https://docs.datadoghq.com/metrics/custom_metrics/), a billable metric as a unique name and tag combination
