+++
title = "Instrumenting with OpenTelemetry"
nav_title = "OpenTelemetry"
description = "API and SDK, zero-code agents and the Kubernetes Operator, resources, failing open, semantic conventions, OTLP, propagation, signal status and GenAI spans."
category = "Observability"
order = 1205
tags = ["observability", "opentelemetry", "instrumentation", "tracing", "kubernetes"]
+++

OpenTelemetry is the standard way to get traces, metrics and logs out of a service: an API to record telemetry, SDKs implementing it per language, instrumentation for common libraries and frameworks, a wire protocol (OTLP), and a [Collector](/docs/observability/collector) to receive, process and forward it. It is "not an observability backend itself": "the backend (storage) and the frontend (visualization) of telemetry data are intentionally left to other tools," open source or commercial.

That split is why I default to it. Instrumentation is the expensive part to write and the hardest to change; with OpenTelemetry it's written once against a vendor-neutral API, and where the data goes is configuration. This page covers how a service produces telemetry, with agents or code, and what every service must configure. What goes in spans is [Tracing & Sampling](/docs/observability/tracing); what goes in log records is [Logs](/docs/observability/logs).

## API and SDK

The [specification overview](https://opentelemetry.io/docs/specs/otel/overview/) separates two things often conflated:

- **The API** "consist[s] of the cross-cutting public interfaces used for instrumentation": get a tracer, start a span, record a metric, emit a log record.
- **The SDK** "is the implementation of the API provided by the OpenTelemetry project": samplers, processors, exporters, resource detection.

The rule that follows: "Instrumentation authors MUST NOT directly reference any SDK package of any kind, only the API." A library depends on the API alone, and "when the SDK is not installed, the API calls should be no-ops which generate minimal overhead" ([library guidelines](https://opentelemetry.io/docs/specs/otel/library-guidelines/)). A shared library can be instrumented without forcing a pipeline on every application using it; the application decides at startup whether and where telemetry goes.

My rules for a codebase: shared libraries import only the API; each deployable service configures the SDK in one place (its entry point, or an agent); nobody constructs exporters in business code.

## Zero-Code and Code-Based Instrumentation

There are two ways in, and "you can use both solutions simultaneously":

- **Zero-code** instrumentation "adds the OpenTelemetry API and SDK capabilities to your application," typically "as an agent or agent-like installation," using "bytecode manipulation, monkey patching, or eBPF." It captures the application's edges: "requests and responses, database calls, message queue calls."
- **Code-based** instrumentation uses the API directly and gives "deeper insight and rich telemetry from your application itself": the business decisions, the IDs, the steps that matter.

"Zero-code solutions are great for getting started, or when you can't modify the application." My default for a new service is the agent for the edges plus a handful of manual spans and attributes for what only the code knows.

### Zero-Code Agents by Language

Each language's agent works differently with the same result: the service starts with the SDK configured and common libraries instrumented. These are the documented starts, configured through the standard environment variables below. Go and Rust have no agent, so their tabs show the packages for instrumenting in code:

```bash tab="Go"
# No agent: wrap servers and clients in code (see Go below)
go get go.opentelemetry.io/otel go.opentelemetry.io/otel/sdk \
  go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracehttp \
  go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp
```

```bash tab="Rust"
# No agent: set up the SDK in main and instrument in code (see Rust below)
cargo add opentelemetry opentelemetry_sdk opentelemetry-otlp
```

```bash tab="Java"
# Download opentelemetry-javaagent.jar from the opentelemetry-java-instrumentation releases
java -javaagent:path/to/opentelemetry-javaagent.jar \
  -Dotel.service.name=your-service-name \
  -jar myapp.jar
```

```bash tab=".NET"
# After running the release's verified otel-dotnet-auto-install.sh
chmod +x $HOME/.otel-dotnet-auto/instrument.sh
. $HOME/.otel-dotnet-auto/instrument.sh
OTEL_SERVICE_NAME=your-service-name dotnet run
```

```bash tab="Python"
pip install opentelemetry-distro opentelemetry-exporter-otlp
opentelemetry-bootstrap -a install
OTEL_SERVICE_NAME=your-service-name opentelemetry-instrument python myapp.py
```

```bash tab="Node.js"
npm install --save @opentelemetry/api @opentelemetry/auto-instrumentations-node
OTEL_SERVICE_NAME=your-service-name \
  node --require @opentelemetry/auto-instrumentations-node/register app.js
```

```bash tab="PHP"
pecl install opentelemetry   # then extension=opentelemetry.so in php.ini (PHP 8.0+)
composer require open-telemetry/sdk open-telemetry/exporter-otlp \
  open-telemetry/opentelemetry-auto-slim open-telemetry/opentelemetry-auto-psr18
OTEL_PHP_AUTOLOAD_ENABLED=true OTEL_SERVICE_NAME=your-service-name php myapp.php
```

What each one needs to know:

- **Java.** The agent rewrites bytecode at class load. Settings are system properties (`-Dotel.service.name`) or the equivalent environment variables. [Extensions](https://opentelemetry.io/docs/zero-code/java/agent/extensions/) "add capabilities to the agent without having to create a separate distribution," loaded with `-Dotel.javaagent.extensions=/path/to/my-extension.jar`: custom samplers, span processors that redact, instrumentation for an in-house library. Turn off individual instrumentations with `otel.instrumentation.[name].enabled=false`; `otel.instrumentation.common.default-enabled=false` flips the default so only what you list is enabled.
- **.NET.** An install script puts the runtime in `$HOME/.otel-dotnet-auto`, and `instrument.sh` sets the environment the .NET runtime needs to load it; a PowerShell module does the same on Windows, and the `OpenTelemetry.AutoInstrumentation` NuGet package ships it inside the application. The [.NET docs](https://opentelemetry.io/docs/zero-code/dotnet/) verify the installer's release attestation before running it; copy that step.
- **Python.** `opentelemetry-bootstrap -a install` installs instrumentation libraries matching the installed packages; `opentelemetry-instrument` wraps the process.
- **Node.js.** `--require` loads the instrumentation before the application's modules so it can patch them; `NODE_OPTIONS="--require @opentelemetry/auto-instrumentations-node/register"` does the same without changing the start command. `OTEL_NODE_ENABLED_INSTRUMENTATIONS="http,express"` limits it to what you use, which helps startup time.
- **PHP.** Auto-instrumentation needs the `opentelemetry` PHP extension for the hooks, plus a Composer package per framework or library.
- **Go.** A static binary has no runtime to hook, so the [Go zero-code options](https://opentelemetry.io/docs/zero-code/go/) differ in kind: eBPF from outside the process (OBI, below), compile-time instrumentation, and an "Auto SDK" to "integrate manual spans with zero-code eBPF spans." The page calls the project "currently work in progress." For Go, I instrument in code with the libraries for `net/http`, gRPC and the database driver.
- **Rust.** The [zero-code section](https://opentelemetry.io/docs/zero-code/) has no Rust entry, so Rust is instrumented in code with the `opentelemetry` crates. Check maturity first: the [Rust page](https://opentelemetry.io/docs/languages/rust/) lists metrics and logs as Stable but traces as Beta.

### The Kubernetes Operator

On Kubernetes, the [OpenTelemetry Operator](https://opentelemetry.io/docs/platforms/kubernetes/operator/automatic/) injects the agents. An `Instrumentation` resource sets where telemetry goes and how to sample; a workload annotation picks the language agent:

```yaml tab="Kubernetes"
apiVersion: opentelemetry.io/v1alpha1
kind: Instrumentation
metadata:
  name: default
spec:
  exporter:
    endpoint: http://otel-collector:4318
  propagators:
    - tracecontext
    - baggage
  sampler:
    type: parentbased_traceidratio
    argument: "0.25"
---
# On the Deployment's pod template:
spec:
  template:
    metadata:
      annotations:
        instrumentation.opentelemetry.io/inject-java: "true"
```

The annotations are `inject-java`, `inject-python`, `inject-nodejs` and `inject-dotnet`, on a pod template or on a namespace to cover all of it. Go injection runs the eBPF instrumentation as a privileged sidecar, needs the `otel-go-auto-target-exe` annotation naming the binary, is behind a feature gate that is off by default, and doesn't support multi-container pods. For the admission webhook, "in most cases, you will need to install cert-manager". Watch the ports: the docs show the Node.js agent with gRPC on 4317 and the others with HTTP on 4318.

The Operator also manages Collectors through an `OpenTelemetryCollector` resource (`opentelemetry.io/v1beta1`) whose mode is a Deployment (the default), a DaemonSet, a StatefulSet or a sidecar; a pod annotated `sidecar.opentelemetry.io/inject: "true"` gets a sidecar Collector. Choosing among them is [Running the OpenTelemetry Collector](/docs/observability/collector#deployment-patterns).

### eBPF Instrumentation (OBI)

[OpenTelemetry eBPF Instrumentation](https://opentelemetry.io/docs/zero-code/obi/) (OBI) watches processes from the kernel and produces spans and RED metrics (rate, errors, duration) for any language without touching the application. It started from Beyla, which Grafana Labs donated to OpenTelemetry in 2025. It reads protocols on the wire, not code: HTTP and HTTP/2, gRPC, Kafka, NATS, MQTT, PostgreSQL, MySQL, MSSQL and Redis on both sides, and several more as a client only. It needs Linux 5.8 or later with BTF (or a RHEL-family 4.18 kernel with the backports), and either root or a set of capabilities including `CAP_BPF`, `CAP_PERFMON` and `CAP_SYS_PTRACE`.

On 30 October 2026 it shipped [v1.0.0](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/releases/tag/v1.0.0), "the project's first stable release": breaking changes to configuration, CLI flags and stable telemetry now need a new major version, though "telemetry and attributes not marked `stable` can still change" and the Collector receiver stays on a separate v0 line. I use it for what has no agent (a Go or Rust service nobody can change this quarter, a third-party binary) and to see the whole cluster's traffic on day one; its own docs point to "language agents or manual instrumentation when you need custom spans." Its privilege is a security decision, like any privileged DaemonSet ([Kubernetes](/docs/operations/kubernetes)).

### When an Agent Isn't Enough

An agent sees calls, not meaning. It knows a `POST` took 2 seconds and hit the database 40 times, not which customer, payment or feature flag, or why. It also can't:

- Name the business operation inside a generic handler (one RPC endpoint that dispatches twenty commands).
- Propagate context through anything it doesn't recognize: a custom queue, a job table, a homegrown RPC.
- Decide what's sensitive. Redaction is yours ([Logs](/docs/observability/logs#what-not-to-log), and the Collector's [redaction](/docs/observability/collector#redacting-and-filtering)).
- Avoid unwanted cost. It instruments every library it finds, chatty ones included; enable explicitly in production.

### Mixing Agents and Manual Spans

The agent registers the global SDK, so manual spans made through the API join the agent's trace with no setup. The two operations I use most: enrich the agent's span, and wrap a business step in its own span:

```go tab="Go"
// otelhttp's server span is in the request's context
trace.SpanFromContext(ctx).SetAttributes(attribute.String("app.payment.id", paymentID))

ctx, span := otel.Tracer("payments").Start(ctx, "choose_processor")
defer span.End()
span.SetAttributes(attribute.String("app.processor", processor))
```

```rust tab="Rust"
let tracer = global::tracer("payments");

get_active_span(|span| span.set_attribute(KeyValue::new("app.payment.id", payment_id)));

tracer.in_span("choose_processor", |cx| {
    cx.span().set_attribute(KeyValue::new("app.processor", processor));
});
```

```java tab="Java"
// The agent's server span is current inside the handler
Span.current().setAttribute("app.payment.id", paymentId);

// opentelemetry-instrumentation-annotations: a span per call
@WithSpan
public Decision chooseProcessor(@SpanAttribute("app.payment.id") String paymentId) { ... }
```

```python tab="Python"
from opentelemetry import trace

tracer = trace.get_tracer("payments")

trace.get_current_span().set_attribute("app.payment.id", payment_id)

with tracer.start_as_current_span("choose_processor") as span:
    span.set_attribute("app.processor", processor)
```

```ts tab="Node.js"
import { trace } from "@opentelemetry/api";

const tracer = trace.getTracer("payments", "1.4.0");

tracer.startActiveSpan("choose_processor", (span) => {
  span.setAttribute("app.payment.id", paymentId);
  // ...
  span.end();
});
```

The Java agent's [API page](https://opentelemetry.io/docs/zero-code/java/agent/api/) recommends `@WithSpan` over hand-built spans for most cases. In any language, a manual span must end on every path, including exceptions; the context-manager and callback forms do that for you.

## Resources Say Who Sent It

Every span, metric point and log record carries a **resource**: attributes describing what produced it. They let you filter all three signals to one service, version and environment, and they're a service's most important configuration. From the [service conventions](https://opentelemetry.io/docs/specs/semconv/resource/service/) and the [deployment attribute registry](https://opentelemetry.io/docs/specs/semconv/registry/attributes/deployment/):

| Attribute | Status | Value |
| --------- | ------ | ----- |
| `service.name` | Stable, required | The logical service: `payments-api` |
| `service.version` | Stable | The build: a version or commit SHA |
| `service.namespace` | Stable | A group of services owned together: `payments` |
| `service.instance.id` | Stable | This process or pod, unique |
| `deployment.environment.name` | Stable | `production`, `staging`; it replaced `deployment.environment`, now deprecated |

Without `service.name`, SDKs "MUST fallback to `unknown_service:` concatenated with the process executable name," which is how dashboards fill up with `unknown_service:java`. Set it explicitly, everywhere. Resource detectors add host, container, cloud and Kubernetes attributes; in a cluster, the Collector's `k8sattributes` processor adds pod, namespace and workload names ([Running the OpenTelemetry Collector](/docs/observability/collector)).

## Configuring with Environment Variables

SDKs and agents read the same [environment variables](https://opentelemetry.io/docs/specs/otel/configuration/sdk-environment-variables/), so one deployment template configures a service in any language:

```bash tab="Shell"
OTEL_SERVICE_NAME=payments-api
OTEL_RESOURCE_ATTRIBUTES=service.version=2026.10.28,deployment.environment.name=production
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
OTEL_TRACES_SAMPLER=parentbased_traceidratio
OTEL_TRACES_SAMPLER_ARG=0.25
```

- `OTEL_SERVICE_NAME` "takes precedence" over a `service.name` in `OTEL_RESOURCE_ATTRIBUTES`.
- `OTEL_EXPORTER_OTLP_ENDPOINT` defaults to `http://localhost:4318` for HTTP and `http://localhost:4317` for gRPC, and the [exporter spec](https://opentelemetry.io/docs/specs/otel/protocol/exporter/) says the default protocol "SHOULD be `http/protobuf`" unless an SDK has strong reasons (such as backward compatibility) to keep another, so set it explicitly. With this general variable the SDK appends `/v1/traces`, `/v1/metrics` and `/v1/logs`; per-signal variables take the full URL.
- `OTEL_TRACES_SAMPLER` defaults to `parentbased_always_on`; `OTEL_TRACES_SAMPLER_ARG` is the ratio for the ratio samplers ([Head or Tail Sampling](/docs/observability/tracing#head-or-tail-sampling)).
- `OTEL_EXPORTER_OTLP_HEADERS` (`key1=value1,key2=value2`) carries a backend's API key when exporting directly. It's a secret: from the secret store, never a committed file ([Environments & Configuration](/docs/operations/environments)).
- `OTEL_PROPAGATORS` defaults to `tracecontext,baggage`.

### Declarative Configuration

Environment variables can't describe two exporters, a redacting processor or a per-route sampler. The [declarative configuration](https://opentelemetry.io/docs/languages/sdk-configuration/declarative-configuration/) is a YAML file, pointed to by `OTEL_CONFIG_FILE`, that describes the whole SDK:

```yaml
file_format: "1.2"
resource:
  attributes_list: ${OTEL_RESOURCE_ATTRIBUTES}
propagator:
  composite:
    - tracecontext:
    - baggage:
tracer_provider:
  sampler:
    parent_based:
      root:
        always_on:
  processors:
    - batch:
        exporter:
          otlp_http:
            endpoint: ${OTEL_EXPORTER_OTLP_ENDPOINT:-http://localhost:4318}/v1/traces
```

Its [data model](https://opentelemetry.io/docs/specs/otel/configuration/data-model/) is Stable, and the docs say "the declarative configuration schema is stable," with anything still experimental carrying a `/development` suffix; but "support for declarative configuration in various implementations is still experimental," and Java is the one SDK the page lists. When the file is set, the SDK ignores other `OTEL_*` variables except those substituted into it with `${...}`. My default as of December 2026: environment variables everywhere, and the file only where an SDK supports it and the variables fall short.

## Failing Open

Telemetry runs inside every request, so a telemetry outage must never become an application outage. Per the [error handling principles](https://opentelemetry.io/docs/specs/otel/error-handling/), implementations "MUST NOT throw unhandled exceptions at runtime," the API or SDK "MAY _fail fast_ and cause the application to fail on initialization" but "MUST NOT cause the application to fail later at runtime," and "users would prefer to lose telemetry data rather than have the library significantly change the behavior of the instrumented application." The spec guarantees that much; configuration and deployment decide whether an outage costs minutes of data or your latency and memory.

My rule: every hop between a request and the backend is bounded in time and memory, and drops what it can't hold. Then each failure costs this:

| What fails | What the application sees | What bounds it |
| ---------- | ------------------------- | -------------- |
| The backend or vendor | Nothing | The gateway's sending queue and persistent queue ([Not Losing Data](/docs/observability/collector#not-losing-data)) |
| The gateway tier | Nothing | The agent's sending queue, which drops when full |
| The node agent or sidecar Collector | Failed exports in the background | The SDK's export timeout and bounded queue (below) |
| An overloaded Collector | Refused exports, retried in the background | The Collector's `memory_limiter` and the same SDK bounds |
| The Operator's injection webhook | Pods start without instrumentation | A fail-open webhook (below) |
| The SDK or agent itself | Whatever the bug does | A kill switch that needs no build (below) |

### Bounding the SDK

**Use the batch processor, never the simple one, in production.** The [trace SDK spec](https://opentelemetry.io/docs/specs/otel/trace/sdk/) has a simple processor that passes spans to the exporter "as soon as they are finished" and a batching processor that "create[s] batches of finished spans." A processor's `OnEnd` "MUST be called synchronously within the" `Span.End()` call, so the simple processor exports on every span's end; the batch processor queues and exports later, off the request path. Getting-started examples sometimes wire the simple processor or a console exporter; neither belongs in production. The declarative file above uses `batch`. The [logs SDK](https://opentelemetry.io/docs/specs/otel/logs/sdk/) has the same pair, and its `OnEmit` runs "synchronously on the thread that emitted the `LogRecord`," so the same rule applies.

**Know the bounds and set them deliberately.** Batch processor queues are bounded and drop when full ("After the size is reached, spans are dropped"), and every export has a timeout ([SDK environment variables](https://opentelemetry.io/docs/specs/otel/configuration/sdk-environment-variables/), [OTLP exporter](https://opentelemetry.io/docs/specs/otel/protocol/exporter/)):

| Variable | Default | What it bounds |
| -------- | ------- | -------------- |
| `OTEL_BSP_MAX_QUEUE_SIZE` | 2048 | Spans held in memory while the exporter is failing |
| `OTEL_BSP_EXPORT_TIMEOUT` | 30000 (ms) | One span export |
| `OTEL_BLRP_MAX_QUEUE_SIZE` | 2048 | Log records held in memory |
| `OTEL_BLRP_EXPORT_TIMEOUT` | 30000 (ms) | One log export |
| `OTEL_METRIC_EXPORT_TIMEOUT` | 30000 (ms) | One metric export |
| `OTEL_EXPORTER_OTLP_TIMEOUT` | 10s | "Each batch export, including all request attempts and waits between retries" |

The exporter must retry transient errors with "an exponential back-off with jitter to avoid overwhelming the destination," and `Export()` "MUST NOT block indefinitely." So a dead Collector costs a full queue of memory (queue size times span size, so large attributes cost more) and a background thread waiting on timeouts, and nothing on the request. The defaults are sane; I set them explicitly in the deployment template so they're visible and reviewed, and lower the queue on memory-tight services rather than raise it.

**Bound shutdown too.** `Shutdown` and `ForceFlush` "SHOULD complete or abort within some timeout." Flush after the server drains its requests, with a timeout shorter than the rest of the pod's grace period ([Graceful Shutdown](/docs/operations/kubernetes#graceful-shutdown)), so an unreachable Collector can't hold a deploy hostage.

**Keep logs on stdout as well.** A log record sent only over OTLP is lost when the queue drops it. Logs on stdout, collected from the container's log files by the node agent ([Running the OpenTelemetry Collector](/docs/observability/collector#an-agent-configuration)) survive an agent restart: the file is the buffer.

### Collector Outages Close to the Application

**A down node agent** fails the SDK's exports quickly (connection refused), and the bounds above take over. If services reach the DaemonSet through a Service with [`internalTrafficPolicy: Local`](https://kubernetes.io/docs/concepts/services-networking/service-traffic-policy/), "the Service behaves as if it has zero endpoints (for Pods on this node)" when that node's agent is down: that node's data is lost until it's back, and nothing else is affected.

**A sidecar Collector is in the pod's fate.** Declare it as a [native sidecar](https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/) (an init container with `restartPolicy: Always`, stable since Kubernetes 1.33): "the kubelet postpones terminating sidecar containers until the main application container has fully stopped," so the final flush has somewhere to go. But "if a `readinessProbe` is specified for this init container, its result will be used to determine the `ready` state of the Pod." A readiness probe on a telemetry sidecar pulls the application from the load balancer when telemetry breaks. Give it a liveness probe instead.

### The Operator's Webhook

Agent injection runs through a mutating admission webhook on the path of every pod creation in the namespaces it covers. The Operator's [Helm chart](https://github.com/open-telemetry/opentelemetry-helm-charts/blob/main/charts/opentelemetry-operator/values.yaml) sets the pod webhook to `failurePolicy: Ignore` and explains both options: "Ignore, the injection is fail-open. The pod will be created, but the sidecar won't be injected," and "Fail, the injection is fail-close. If the webhook pod is not ready, pods cannot be created." Keep it `Ignore`. With `Fail`, an Operator outage or an expired cert-manager certificate stops deploys, scale-ups and rescheduled pods across the cluster. If you install the Operator another way, check the `failurePolicy` on its `MutatingWebhookConfiguration`. The cost of `Ignore`: pods started during the outage run uninstrumented until their next restart, showing up as a service going quiet in traces.

### A Kill Switch

When the SDK or an agent is the problem (a memory leak, an instrumentation that breaks a library, unaffordable startup cost during an incident), turning it off must be a configuration change, not a build. The spec's `OTEL_SDK_DISABLED=true` disables "the SDK for all signals," leaving the API as a no-op; check that your language's SDK honors it. The Java agent has its own: `OTEL_JAVAAGENT_ENABLED=false` (or `-Dotel.javaagent.enabled=false`) "to disable the agent entirely." Both take effect on restart, so they ride a normal rollout. With the Operator, remove the inject annotation and restart.

**Test it.** In staging, under load: stop the node agent, then make the gateway unreachable, then fill the Collector's memory limit. It passes if request latency and error rate don't move and memory stays flat once the SDK's queue is full; the only signal should be the Collector's drop and failure metrics ([Monitoring the Collector](/docs/observability/collector#monitoring-the-collector)).

## Semantic Conventions

[Semantic conventions](https://opentelemetry.io/docs/specs/semconv/) are the agreed names: `http.request.method`, `http.route`, `db.system.name`, `messaging.operation.type`. They let one dashboard, alert or vendor feature work across services from different teams and languages. Use them before inventing names, and put your own attributes in your own namespace (`app.` or a company prefix).

Each area has a stability status, and unstable names change:

| Area | Status |
| ---- | ------ |
| HTTP spans | Stable |
| Database spans | Stable, except where marked |
| RPC | Release Candidate |
| Messaging | Development |
| GenAI | Development, in its own repository (below) |

When an area stabilizes, instrumentations move with an opt-in: `OTEL_SEMCONV_STABILITY_OPT_IN` takes values such as `http` ("emit the new, stable HTTP and networking conventions") or `http/dup` ("emit both the old and the stable"), and the same pattern for `database` and `messaging`. `/dup` is the migration path: emit both, move dashboards and alerts to the new names, then switch to the stable set. Treat a convention upgrade like a schema migration and nothing breaks silently ([Zero-Downtime Migrations](/docs/database/zero-downtime-migrations) is the same expand-and-contract idea).

## OTLP

[OTLP](https://opentelemetry.io/docs/specs/otlp/) is the protocol between SDKs, Collectors and backends. It is "Stable for the trace, metric and log signals" and "Development for the profiles signal," over gRPC or HTTP, where "OTLP/HTTP uses Protobuf payloads encoded either in binary format or in JSON format." The default ports are 4317 for gRPC and 4318 for HTTP, and the HTTP paths are `/v1/traces`, `/v1/metrics` and `/v1/logs`. Most backends accept OTLP directly, so switching them is a configuration change. I use HTTP/protobuf unless there's a reason not to: it passes through every proxy and load balancer that speaks HTTP.

## Vendor Neutrality, and What It Doesn't Buy

OpenTelemetry is "vendor- and tool-agnostic," so your instrumentation is portable. Not everything is:

- **Dashboards, alerts and queries** use each backend's own language. Moving backends means rewriting them, often most of the work.
- **Vendor features** built on top (automatic service maps, AI-assisted root cause, profiling views) are each vendor's own.
- **Vendor distributions** of agents and Collectors add components and defaults; their extras tie you in like a proprietary agent ([distributions](/docs/observability/collector#distributions-and-building-your-own)).
- **Cost** is metered per vendor in its own units: hosts, gigabytes, spans, active series. Vendors and their metering are in the Hosting & Cloud book's [Observability Platforms](/books/hosting-and-cloud/observability-platforms).

It does buy the expensive part: instrumentation in every service, and the option to send the same data from a Collector to two backends during a migration.

## Context Propagation

Propagation is how one service's span becomes the next service's parent. The default propagators are [W3C Trace Context](https://www.w3.org/TR/trace-context/) and [W3C Baggage](https://www.w3.org/TR/baggage/).

**Trace Context** has been a W3C Recommendation since 23 November 2021. Its `traceparent` header is `version-traceid-parentid-flags`, with a 16-byte trace ID and an 8-byte parent ID in hex:

```http
traceparent: 00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01
tracestate: ot=th:c
```

The last field's low bit says whether the caller sampled the trace; that's how `ParentBased` samplers agree. `tracestate` carries vendor-specific values, at most 32 list members; OpenTelemetry's entry (`ot=`) carries the sampling threshold.

**Baggage** carries application key-value pairs with the trace: a tenant ID, a feature flag, a synthetic-traffic marker. The [specification](https://www.w3.org/TR/baggage/) is a Candidate Recommendation (snapshot of 30 May 2024), with minimum limits of 64 list members and 8,192 bytes. Its risks:

- **It leaves your system.** The spec warns that "the baggage header can contain user-identifiable data" and "keys and values can be propagated to other systems"; OpenTelemetry's [baggage docs](https://opentelemetry.io/docs/concepts/signals/baggage/) say "sensitive Baggage items can be shared with unintended resources, like third-party APIs." Every instrumented HTTP client sends it to every host it calls.
- **It isn't on your spans.** Baggage is "unassociated with attributes on spans, metrics, or logs without explicitly adding them," so baggage values aren't searchable.
- **It's caller-controlled input.** An outside request can bring any baggage it likes.

My rules: no personal data, secrets or authorization decisions in baggage, ever; strip inbound `baggage` (and decide deliberately whether to trust inbound `traceparent`) at the edge from the internet; don't propagate either to third parties; and copy the few values worth searching onto spans explicitly.

## Signal Status in December 2026

The [specification status](https://opentelemetry.io/docs/specs/status/) and the [per-language status](https://opentelemetry.io/status/) pages, as read on 10 December 2026:

| Signal | Specification | Languages |
| ------ | ------------- | --------- |
| Traces | API, SDK and protocol stable | Stable in most languages; Rust beta, Kotlin in development |
| Metrics | API and protocol stable, SDK mixed | Stable in C++, .NET, Go, Java, JavaScript, PHP, Python and Rust; in development elsewhere |
| Logs | Bridge API, SDK and protocol stable | Stable in C++, .NET, Go, Java, PHP and Rust; JavaScript, Python, Ruby and others in development |
| Profiles | Protocol in development | Java only, in development |

Profiles entered public alpha in 2026, and OpenTelemetry's announcement says "the signal should not be used for critical production workloads" ([Errors & Profiling](/docs/observability/errors-and-profiling)). So traces are safe everywhere, metrics nearly everywhere, and logs depend on the language: another reason to keep your logging library and add the OpenTelemetry bridge ([Logs](/docs/observability/logs#the-opentelemetry-logs-model-and-bridges)) rather than rewrite logging around a development-status API.

## GenAI Calls

LLM calls are outbound calls with unusual cost and latency, and deserve the same instrumentation as a payment processor call. OpenTelemetry's GenAI conventions cover them but, in December 2026, are in flux: they "have moved to the OpenTelemetry GenAI semantic conventions repository" ([semantic-conventions-genai](https://github.com/open-telemetry/semantic-conventions-genai)), and the client inference spans are "Development."

The attributes that matter, from that repository:

| Attribute | What it records |
| --------- | --------------- |
| `gen_ai.operation.name` | `chat`, `embeddings`, and so on |
| `gen_ai.provider.name` | The provider; it replaced `gen_ai.system` |
| `gen_ai.request.model` / `gen_ai.response.model` | The model asked for, and the model that answered |
| `gen_ai.usage.input_tokens` / `gen_ai.usage.output_tokens` | Tokens consumed, which is the cost |

Span names "SHOULD be `{gen_ai.operation.name} {gen_ai.request.model}`," and the conventions define duration and token-usage metrics beside the spans. Metric names changed in the move: the new repository's first release, v0.1.0 (November 2026), lists as breaking changes the replacement of the `gen_ai.client.token.usage` histogram and its `gen_ai.token.type` attribute "with the `gen_ai.client.inference.operation.input_tokens` and `gen_ai.client.inference.operation.output_tokens` histograms," the new `gen_ai.client.inference.duration`, and the renaming of the time-to-first-chunk and time-per-output-chunk metrics to `gen_ai.client.inference.*`. A 0.x release with every span and attribute marked "Development" promises no stability, so I pin the instrumentation version and treat names as unstable. For streaming responses, record both full-response latency and time to first token.

**Prompts and completions are opt-in.** The conventions say instrumentations "SHOULD NOT capture them by default, but SHOULD provide an option for users to opt in," because message content "is likely to contain sensitive information including user/PII data," and they recommend storing content externally with a reference on the span. My default is off, with token counts, model and outcome always on; content capture is a reviewed decision with its own retention, like any personal data ([AI & LLM Security](/docs/security/ai-security), [AI Agents in the Product](/docs/building-blocks/ai-agents)).

## Checklist

- Libraries depend on the API only; each service configures the SDK in one place.
- Agents cover the edges; manual spans and attributes cover business decisions.
- Production agents enable only the instrumentations the service uses.
- `service.name`, `service.version` and `deployment.environment.name` are set on every service.
- Configuration comes from the standard `OTEL_*` variables, with exporter headers from the secret store.
- Batch processors only; queue sizes and export timeouts set explicitly; shutdown flush bounded by the grace period.
- The Operator's pod webhook is fail-open (`failurePolicy: Ignore`); sidecar Collectors have no readiness probe.
- `OTEL_SDK_DISABLED` (or the agent's own switch) can turn telemetry off with a rollout, and stopping the Collector in staging doesn't move latency or memory.
- Semantic conventions before custom names; custom names in your own namespace; stability opt-ins migrated deliberately.
- Services export OTLP to a local Collector, not straight to a vendor.
- Baggage carries no personal data or secrets, and is stripped at the edge and never sent to third parties.
- GenAI spans record model, provider and tokens; prompt and completion capture is off unless reviewed.

## References

**Specifications**

- [OpenTelemetry: Specification overview](https://opentelemetry.io/docs/specs/otel/overview/), API and SDK and the rule that instrumentation depends on the API only
- [OpenTelemetry: Library guidelines](https://opentelemetry.io/docs/specs/otel/library-guidelines/), no-op API without an SDK
- [OpenTelemetry: SDK environment variables](https://opentelemetry.io/docs/specs/otel/configuration/sdk-environment-variables/), `OTEL_SERVICE_NAME`, sampler and propagator defaults, batch processor queue and timeout defaults, `OTEL_SDK_DISABLED`
- [OpenTelemetry: OTLP exporter configuration](https://opentelemetry.io/docs/specs/otel/protocol/exporter/), default endpoints, protocols and per-signal paths, `OTEL_EXPORTER_OTLP_TIMEOUT` and retry with backoff
- [OpenTelemetry: Error handling](https://opentelemetry.io/docs/specs/otel/error-handling/), no runtime failures and losing telemetry over changing the application's behavior
- [OpenTelemetry: Tracing SDK](https://opentelemetry.io/docs/specs/otel/trace/sdk/) and [Logs SDK](https://opentelemetry.io/docs/specs/otel/logs/sdk/), simple and batching processors, queue drops, export and shutdown timeouts
- [OpenTelemetry: Configuration data model](https://opentelemetry.io/docs/specs/otel/configuration/data-model/), the declarative configuration file and `OTEL_CONFIG_FILE`
- [OpenTelemetry: OTLP](https://opentelemetry.io/docs/specs/otlp/), transports, ports and per-signal status
- [OpenTelemetry: Service resource conventions](https://opentelemetry.io/docs/specs/semconv/resource/service/), `service.*` attributes and the `unknown_service` fallback
- [OpenTelemetry: Deployment attributes](https://opentelemetry.io/docs/specs/semconv/registry/attributes/deployment/), `deployment.environment.name` replacing `deployment.environment`
- [OpenTelemetry: Semantic conventions](https://opentelemetry.io/docs/specs/semconv/), per-area status and `OTEL_SEMCONV_STABILITY_OPT_IN`
- [OpenTelemetry: GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai), spans, attributes, metrics and content capture
- [OpenTelemetry GenAI semantic conventions: v0.1.0 release](https://github.com/open-telemetry/semantic-conventions-genai/releases/tag/v0.1.0), the first standalone release and its breaking changes
- [OpenTelemetry GenAI semantic conventions: pull request #374](https://github.com/open-telemetry/semantic-conventions-genai/pull/374), `gen_ai.client.token.usage` replaced by per-direction, per-operation token usage histograms
- [OpenTelemetry GenAI semantic conventions: pull request #521](https://github.com/open-telemetry/semantic-conventions-genai/pull/521), `gen_ai.client.inference.duration` and the time-to-first-chunk and time-per-output-chunk metrics renamed to `gen_ai.client.inference.*`
- [OpenTelemetry: Specification status](https://opentelemetry.io/docs/specs/status/), API, SDK and protocol status per signal
- [W3C: Trace Context](https://www.w3.org/TR/trace-context/), `traceparent` and `tracestate`
- [W3C: Baggage](https://www.w3.org/TR/baggage/), limits and privacy considerations

**In practice**

- [OpenTelemetry: What is OpenTelemetry?](https://opentelemetry.io/docs/what-is-opentelemetry/), not a backend, vendor- and tool-agnostic
- [OpenTelemetry: Instrumentation](https://opentelemetry.io/docs/concepts/instrumentation/) and [zero-code instrumentation](https://opentelemetry.io/docs/concepts/instrumentation/zero-code/), the two approaches and using both
- [OpenTelemetry: Java agent](https://opentelemetry.io/docs/zero-code/java/agent/getting-started/), [extensions](https://opentelemetry.io/docs/zero-code/java/agent/extensions/), [disabling instrumentation](https://opentelemetry.io/docs/zero-code/java/agent/disable/) and [using the API with the agent](https://opentelemetry.io/docs/zero-code/java/agent/api/)
- [OpenTelemetry: .NET zero-code](https://opentelemetry.io/docs/zero-code/dotnet/), [Python zero-code](https://opentelemetry.io/docs/zero-code/python/), [JavaScript zero-code](https://opentelemetry.io/docs/zero-code/js/), [PHP zero-code](https://opentelemetry.io/docs/zero-code/php/auto/) and [Go zero-code](https://opentelemetry.io/docs/zero-code/go/)
- [OpenTelemetry: Python instrumentation](https://opentelemetry.io/docs/languages/python/instrumentation/) and [JavaScript instrumentation](https://opentelemetry.io/docs/languages/js/instrumentation/), manual spans
- [OpenTelemetry: Declarative configuration](https://opentelemetry.io/docs/languages/sdk-configuration/declarative-configuration/), the getting-started file and implementation status
- [OpenTelemetry Operator: Auto-instrumentation](https://opentelemetry.io/docs/platforms/kubernetes/operator/automatic/), the `Instrumentation` resource and inject annotations
- [OpenTelemetry Operator](https://opentelemetry.io/docs/platforms/kubernetes/operator/), the `OpenTelemetryCollector` resource
- [OpenTelemetry Helm charts: Operator values](https://github.com/open-telemetry/opentelemetry-helm-charts/blob/main/charts/opentelemetry-operator/values.yaml), the pod webhook's `failurePolicy` and what fail-open and fail-closed mean
- [OpenTelemetry: Disabling the Java agent](https://opentelemetry.io/docs/zero-code/java/agent/disable/), `otel.javaagent.enabled`
- [Kubernetes: Sidecar containers](https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/), native sidecars, shutdown order and readiness
- [Kubernetes: Service internal traffic policy](https://kubernetes.io/docs/concepts/services-networking/service-traffic-policy/), node-local endpoints
- [OpenTelemetry: eBPF Instrumentation (OBI)](https://opentelemetry.io/docs/zero-code/obi/), protocols, kernel requirements and [capabilities](https://opentelemetry.io/docs/zero-code/obi/security/)
- [OpenTelemetry eBPF Instrumentation repository](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation), development status
- [Grafana: Beyla 2.5 and OpenTelemetry eBPF Instrumentation](https://grafana.com/blog/2025/08/04/building-on-the-foundation-of-opentelemetry-ebpf-instrumentation-what-s-new-in-grafana-beyla-2-5/), the donation of Beyla to OpenTelemetry
- [OpenTelemetry: Baggage](https://opentelemetry.io/docs/concepts/signals/baggage/), the risk of sharing baggage with third parties
- [OpenTelemetry: Profiles enter public alpha](https://opentelemetry.io/blog/2026/profiles-alpha/), not for critical production workloads
- [OpenTelemetry: Language status](https://opentelemetry.io/status/), per-language signal status
