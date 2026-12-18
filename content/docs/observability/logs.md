+++
title = "Logs"
description = "Structured JSON logs, levels with meaning, trace correlation, the OpenTelemetry logs model and bridges, what never to log, sampling noise, and retention."
category = "Observability"
order = 1202
tags = ["observability", "logging", "opentelemetry", "security", "operations"]
+++

A log record is the most detailed thing a system says about itself: one event, with every field you attached. That's why investigations end in logs, and why logs cost the most to store, leak the most when careless, and drown the signal when everything writes to them. This page covers format, levels, trace correlation, OpenTelemetry's logs model, what never to log, cutting noise, and retention.

## Structured Logs

Logs are JSON, one event per line, with consistent fields:

```json
{
  "time": "2026-10-22T14:23:45.123Z",
  "level": "error",
  "message": "processor call failed",
  "request_id": "019a0b6e-4c2d-7f31-9b8e-2d5a6c7e8f90",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "span_id": "00f067aa0ba902b7",
  "service": "payments",
  "payment_id": "01932c6c-7616-7590-a8db-cb4b0e4d1c8a",
  "processor": "acme",
  "duration_ms": 10003
}
```

- **Structured, not printed.** Fields can be filtered and aggregated (`processor = acme AND duration_ms > 5000`); a sentence needs a regex that breaks when someone rewords it.
- **Constant messages, data in fields.** `"processor call failed"` with `processor` as a field, not `"acme call failed after 10003ms"`, so events group and count.
- **IDs on every line.** The `request_id` from the edge ([Request IDs](/docs/observability/overview#request-ids)), the current `trace_id` and `span_id`, and the business IDs involved. High-cardinality fields are what logs are for ([Cardinality](/docs/observability/overview#cardinality-metrics-bounded-events-wide)).
- **Context once, not repeated by hand.** The logger carries request-scoped fields (request, trace, tenant) from context; a call site writes only what's new.
- **Times are UTC** per [Time & Date Formats](/docs/fundamentals/time), with milliseconds or better.
- **Written to stdout** in containers, collected by the platform or the [Collector](/docs/observability/collector#an-agent-configuration). The application doesn't manage files or rotation.

Structure is also security. OWASP notes that "unstructured text log formats are susceptible to log entry injection through Carriage Return (CR) or Line Feed (LF) characters" and recommends "structured log formats, such as JSON": a user-supplied newline can forge a whole plain-text line, but not an escaped JSON field.

## Levels That Mean Something

A level is a promise about who needs to read the line. The OpenTelemetry [logs data model](https://opentelemetry.io/docs/specs/otel/logs/data-model/) defines severity numbers in six ranges, so every language's levels map onto one scale:

| Range | Level | Data model's meaning | My rule |
| ----- | ----- | -------------------- | ------- |
| 1-4 | `TRACE` | "A fine-grained debugging event. Typically disabled in default configurations." | Off in production |
| 5-8 | `DEBUG` | "A debugging event." | Off by default; on per request or per service, temporarily |
| 9-12 | `INFO` | "An informational event. Indicates that an event happened." | Things that happened as designed, including expected failures |
| 13-16 | `WARN` | "Not an error but is likely more important than an informational event." | Degraded but handled: a retry that succeeded, a fallback used |
| 17-20 | `ERROR` | "Something went wrong." | A human should look at it |
| 21-24 | `FATAL` | "A fatal error such as application or system crash." | The process is going down |

The level describes the system, not the user's outcome. A declined card, a failed login and a `422` are `INFO`: the system did what it should. A processor timeout after retries is `ERROR`. When everything logs at `ERROR`, real errors drown and a log error-rate alert becomes noise ([Dashboards & Alerts](/docs/observability/dashboards-and-alerts)). The extra numbers within each range (`ERROR2`, `ERROR3`) exist for libraries with finer levels; I don't use them in application code.

## Correlation with Traces

The data model gives every log record `TraceId`, `SpanId` and `TraceFlags` fields. Filled in, they make "find the logs for this trace" a lookup instead of a time-window search, and let a tracing view show each span's log lines inline.

They come from the active context when the line is written: automatically with an OpenTelemetry log bridge or agent, or via a small hook that adds `trace_id` and `span_id` to a plain JSON logger. Two consequences:

- **Log inside the span.** A line written after the span ends, or on a thread that didn't inherit the context, has no trace ID. Async code is where this breaks; propagate context into workers ([Async Work](/docs/observability/tracing#async-work-queues-batches-and-webhooks)).
- **Unsampled traces still have IDs.** Logs from unsampled requests still group by trace even though the trace view has nothing. The `request_id` is the join that always works.

Exceptions are now logs too: OpenTelemetry is moving exception reporting from span events to log records inside the span ([Events and Exceptions](/docs/observability/tracing#events-and-exceptions)), so the stack trace lives in one place, correlated, at the level it deserves.

## The OpenTelemetry Logs Model and Bridges

OpenTelemetry defined new APIs for traces and metrics. "For logs we did not take the same path": its [logs specification](https://opentelemetry.io/docs/specs/otel/logs/) says "we embrace existing logging solutions and make sure OpenTelemetry works nicely with existing logging libraries." The pieces:

- **The data model** (Stable): `Timestamp` ("time when the event occurred"), `ObservedTimestamp` ("time when the event was observed"), the trace fields, `SeverityText` and `SeverityNumber`, `Body`, `Resource`, `InstrumentationScope`, `Attributes` and `EventName`. Any log maps onto it.
- **The Logs API and bridges.** The API is "primarily designed for library authors to build log appenders," which "bridge logs from existing logging libraries to the OpenTelemetry data model." The [concepts page](https://opentelemetry.io/docs/concepts/signals/logs/) is blunter: "the Logs Bridge API should not be called by you directly." Application code keeps using Log4j, Logback, `logging`, Serilog, zap or `slog`; an appender or handler sends records to the SDK, which adds resource and trace context and exports OTLP.
- **Events.** "A log record with a non-empty event name is an Event," and "not all logs are events, but all events are logs." OpenTelemetry uses events for structured occurrences with a defined shape (exceptions, browser events, GenAI messages); named operational events with attributes follow the same model. Product analytics events have a different pipeline ([Event Design & Instrumentation](/docs/telemetry/event-design)).

Two ways into the pipeline:

| Path | How | When |
| ---- | --- | ---- |
| **Bridge to OTLP** | The logging library's OpenTelemetry appender sends records to the SDK | The language's logs SDK is stable and you want resource and trace fields filled in for you |
| **stdout to the Collector** | The application writes JSON to stdout; the Collector's `filelog` receiver parses it | Any language, including where the logs SDK isn't stable; also catches output that bypasses the logger |

Language maturity decides as much as preference: in December 2026 the logs SDK is stable in C++, .NET, Go, Java, PHP and Rust, and in development in JavaScript, Python and Ruby ([Signal Status](/docs/observability/opentelemetry#signal-status-in-december-2026)). Pick one path per service; sending lines both ways doubles the bill and the search results.

## What Not to Log

A log line is copied to more places, kept by more systems and read by more people than the database row it describes. The [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) lists what "should usually not be recorded directly in the logs," including:

- "Session identification values" and "access tokens"
- "Authentication passwords"
- "Database connection strings" and "encryption keys and other primary secrets"
- "Bank account or payment card holder data"
- "Sensitive personal data and some forms of personally identifiable information (PII)"
- "Data of a higher security classification than the logging system is allowed to store"
- "Information a user has opted out of collection, or not consented to"

The cheat sheet's remedy is to remove, mask, sanitize, hash or encrypt. My rules for making that hold:

- **Redact at the logger,** not downstream. A serializer that knows which fields are sensitive (by type or annotation) masks them before the line exists; the Collector's [redaction](/docs/observability/collector#redacting-and-filtering) is a backstop.
- **No request or response bodies** for endpoints that accept sensitive data. Log the request ID, route and outcome; the request ID finds the rest ([Sensitive Data](/docs/security/sensitive-data)).
- **Opaque IDs, not personal data.** A user ID is searchable and joinable; an email address is personal data in every log store, backup and vendor it reaches ([GDPR & Privacy](/docs/compliance/gdpr)).
- **URLs are data.** Query strings carry tokens and personal data; log the route template and vetted parameters.
- **Sanitize what users control.** Strip or escape control characters in user-supplied values, even in JSON, before they reach someone reading a terminal.
- **Test it.** A test that logs a request with a known card number and token, and fails if either appears in the output, catches what code review misses.

## Sampling and Rate-Limiting Noisy Logs

Most log volume comes from a few hot-path lines. Before sampling, fix the source: demote the line, aggregate it into a metric, or delete it. Sample what's left, with rules:

- **Rate-limit repeats, don't drop at random.** Zap's sampler is the model: it logs "the first N entries with a given level and message each tick," then "every Mth message," and drops the rest; its production defaults are 100 and 100 per second. The first occurrences of a new error always get through, and a flood is capped. Its stated purpose is to cap "the global CPU and I/O load that logging puts on your process while attempting to preserve a representative subset of your logs."
- **Count what you drop.** Silent drops hide the size of the problem; the dropped count is a metric.
- **Never sample errors at the source** below a sane rate limit, and never sample an [audit](#debug-logs-are-not-audit-logs) or security event.
- **Keep debug off, and switchable.** Debug logging for one request (a header honored only from inside the network), one tenant or one service for an hour, via [feature flags](/docs/delivery/feature-flags) or dynamic configuration, beats leaving it on everywhere.
- **Drop known noise centrally.** Health check and probe logs go in the Collector's `filter` processor, once, not in every service.

## Retention Tiers and Cost

Logs are billed on ingestion and on retention, two separate decisions. The providers show the shape:

- **Google Cloud Logging** keeps the `_Default` bucket for 30 days and the `_Required` bucket (audit logs) for 400 days, "not configurable," with custom retention from 1 to 3,650 days and charges beyond the default ([quotas and limits](https://docs.cloud.google.com/logging/quotas)).
- **AWS CloudWatch Logs** offers an [Infrequent Access log class](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/CloudWatch_Logs_Log_Classes.html) with "a lower ingestion price per GB" and fewer features (no live tail, metric filters or subscription filters); the classes "differ in ingestion costs only," and "after a log group is created, its log class can't be changed."

My tiers:

| Tier | Holds | Retention |
| ---- | ----- | --------- |
| Hot, searchable | Everything at `INFO` and above | 14 to 30 days: enough to investigate most incidents and write the postmortem |
| Cheap or archived | Selected streams (security, access logs) | Months, per policy; security streams stay searchable longer, then move to archive, per [Security Logging & Detection](/docs/security/detection) |
| Audit store | Audit events, separately | As long as the obligation requires ([Audit Trails](/docs/building-blocks/audit-trails)) |

Retention is also a privacy obligation: personal data in logs lives as long as the logs, so the retention period belongs in the privacy notice, not just the bill ([Data Retention & Deletion](/docs/building-blocks/data-retention)). Vendor log pricing is in the Hosting & Cloud book's [Observability Platforms](/books/hosting-and-cloud/observability-platforms).

## Debug Logs Are Not Audit Logs

Diagnostic logs and audit trails look alike (timestamped records of what happened) but are opposites in every property that matters. Diagnostic logs are sampled, rate-limited, rotated, redacted and free to change format between releases; an audit trail must be complete, append-only, retained for a set period and stable enough to show an auditor years later. Audit events in the application log fail on every count: the sampler drops one, retention deletes them, a pipeline outage loses them silently.

Write audit events transactionally with the change they describe, to their own store ([Audit Trails](/docs/building-blocks/audit-trails)). They can carry the same `request_id` and `trace_id` so an investigator can move to the diagnostic logs; they never depend on them.

## Checklist

- JSON to stdout, one event per line, constant messages, data in fields.
- `request_id`, `trace_id` and `span_id` on every line, from context.
- Levels follow the severity ranges; expected failures are `INFO`.
- One path per service: an OpenTelemetry bridge where the logs SDK is stable, or stdout to the Collector.
- Sensitive fields are masked at the logger; no bodies, tokens, secrets or card data; a test proves it.
- Repeats are rate-limited, drops are counted, errors and audit events are never sampled.
- Hot retention in weeks, archives by policy, retention documented as a privacy period.
- Audit events go to the audit trail, never only to the log.

## References

**Specifications**

- [OpenTelemetry: Logs data model](https://opentelemetry.io/docs/specs/otel/logs/data-model/), fields, severity number ranges and events
- [OpenTelemetry: Logs specification](https://opentelemetry.io/docs/specs/otel/logs/), working with existing logging libraries through appenders
- [OpenTelemetry: Exceptions in logs](https://opentelemetry.io/docs/specs/semconv/exceptions/exceptions-logs/), exceptions as log records

**In practice**

- [OpenTelemetry: Logs](https://opentelemetry.io/docs/concepts/signals/logs/), the Logs Bridge API and events as log records
- [OWASP: Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html), what not to log and log injection
- [zap: Sampler](https://pkg.go.dev/go.uber.org/zap/zapcore#NewSamplerWithOptions), first N then every Mth per tick
- [zap: Config](https://github.com/uber-go/zap/blob/master/config.go), sampling's purpose and the production defaults
- [Google Cloud Logging: Quotas and limits](https://docs.cloud.google.com/logging/quotas), `_Default` and `_Required` bucket retention
- [Google Cloud Logging: Buckets](https://docs.cloud.google.com/logging/docs/buckets), retention costs beyond the default
- [AWS: CloudWatch Logs log classes](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/CloudWatch_Logs_Log_Classes.html), Standard and Infrequent Access
