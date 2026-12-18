+++
title = "Load & Performance Testing"
nav_title = "Load Testing"
description = "Performance budgets tied to SLOs, the test types and when to run each, realistic traffic, capacity headroom, and the measurement trap that hides slow responses."
category = "Quality"
order = 1058
tags = ["operations", "performance", "load-testing", "reliability"]
aliases = ["operations/load-testing"]
+++

"It's fast on my machine" is a measurement of one user. Load testing shows what happens with ten thousand before they arrive on launch day.

## Start From a Budget

Without a target a load test just produces graphs. Set it first, from the [SLOs](/docs/operations/slos): latency at percentiles ("p95 under 300ms and p99 under 1s at 500 requests per second"), an error rate under load ("fewer than 0.1% at peak"), and throughput of expected peak times a safety factor (2x is a reasonable default), because launches and incidents arrive as spikes. The test passes or fails on those numbers, in CI where possible. It sits outside the [test pyramid](/docs/quality/testing): it answers a different question.

## Test Types

Each question needs a different shape of load; run only one and production answers the rest. The names are [k6's](https://grafana.com/docs/k6/latest/testing-guides/test-types/), useful whatever the tool:

| Type | Load | Answers |
| --- | --- | --- |
| **Smoke** | Minimal | Do the script and system work at all? |
| **Average-load** | Normal traffic | Does it meet the budget on an ordinary day? |
| **Stress** | Above normal | How does it degrade, and does it recover? |
| **Soak** | Normal, for hours | Leaks, connection exhaustion, slowly growing queues |
| **Spike** | A sudden surge | Does autoscaling keep up, or does everything fall over first? |
| **Breakpoint** | Rising until failure | Where is the actual limit, and what breaks first? |

Run smoke tests on every change, average-load before every launch and after architecture changes, and stress, soak and spike on a schedule and before events you can see coming.

## Make the Traffic Real

A test that hammers one endpoint with one payload measures your cache.

- **Model real traffic:** the endpoint mix, read/write ratio and payload sizes from production [metrics](/docs/observability/metrics).
- **Realistic data volumes.** Queries instant on 1,000 rows fall over on 100 million. Seed synthetic data at production scale, never a copy ([Test Data & Environments](/docs/quality/test-data#synthetic-data-not-production-copies)).
- **Open load models.** Real users don't wait for your slow response before sending the next request. Generate load at an arrival rate, not a fixed number of looping users, or you undercount the slow periods you're looking for.
- **Somewhere production-like:** same instance sizes, database tier and limits. Results from a smaller environment don't scale linearly.

## Coordinated Omission

Most homemade benchmarks lie this way: when the system stalls, a closed-loop load generator stalls with it and stops sending requests, so the slowest moments are barely recorded. Gil Tene named it [coordinated omission](https://www.scylladb.com/2021/04/22/on-coordinated-omission/). Use tools that schedule requests at a fixed rate and measure from when the request *should* have been sent.

## Tools

My default is [k6](https://k6.io/): JavaScript scripts, arrival-rate executors, and thresholds that fail the run. [Gatling](https://gatling.io/) (scenarios as code, strong reporting) and [Locust](https://locust.io/) (Python, good for complex user behavior) are fine too. Scripts live in the repository, reviewed and versioned with the code they test.

To write load tests in the service's own language:

- **Go:** [Vegeta](https://github.com/tsenart/vegeta) was "built out of a need to drill HTTP services with a constant request rate," the open model above, and works as a CLI or as a Go library inside a test.
- **Rust:** [Goose](https://github.com/tag1consulting/goose) is a Locust-inspired load testing framework with scenarios as Rust code. [oha](https://github.com/hatoo/oha) is a quick HTTP load generator; with a rate set (`-q`), its `--latency-correction` flag corrects for coordinated omission.

Vegeta and oha suit a single endpoint or a recorded request list; for multi-step user journeys, k6 or Goose scenarios stay more readable.

## Distributed Load Generation

One machine runs out before a big system does: the generator's CPU, sockets or bandwidth cap the test, and the results then describe the generator. Grafana's k6 docs give three reasons to distribute: a fully optimized node "cannot produce the load required," the system needs traffic from several source IPs, or you already run on Kubernetes.

The [k6 Operator](https://grafana.com/docs/k6/latest/testing-guides/running-distributed-tests/) splits one script across pods using execution segments. Vegeta documents distributed attacks orchestrated with `pdsh`; Goose's distributed mode was removed in 0.17.0 and is planned to return in 0.20 ([Goose book](https://www.goose.rs/)).

Whatever runs it:

- **Watch the generators.** A generator at full CPU adds its own latency. Track its CPU and network alongside the target, and add nodes before it saturates.
- **Merge histograms, not averages.** Percentiles from several generators can't be averaged; send raw results or mergeable histograms to one place and compute percentiles there.
- **Generate from where users are,** or at least outside the system's network, so CDNs, load balancers and TLS termination are in the path.

## Queues and Async Paths

An HTTP test that gets `202 Accepted` has measured the enqueue, not the work. For anything handed to a [background job](/docs/architecture/background-jobs) or an [event consumer](/docs/architecture/events), the budget is end to end:

- **Measure completion, not acceptance.** Tag each request with an ID, record when the job or downstream event finishes (a callback, a status endpoint, or the consumer's trace), and compute latency from the original request.
- **Watch the queue, not just the API.** Queue depth, oldest-message age and consumer lag show whether consumers keep up. A queue growing steadily at constant load is a failed test even if every request returned in 50 ms.
- **Test the drain.** After a spike, measure how long the backlog takes to clear at normal load. Users waiting on an export or an email notice that recovery time, not the peak.
- **Include retries and dead letters.** Inject a share of failing messages so the test covers retry storms and dead-letter handling.

## What Load Tests Cost

Load tests spend real money and other people's capacity; I plan them like any spend:

- **Autoscaling and egress.** A stress or spike test scales the system up on purpose; set a budget alert and confirm it scales back down ([Cost & FinOps](/docs/operations/cost-and-finops)).
- **Mock third parties.** Payment, SMS and email providers have rate limits and per-call prices, and their sandboxes behave differently. Stripe discourages load testing its sandbox because limits are lower there and gateway calls are mocked with "significantly different latency profiles"; it recommends a configurable mock that sleeps for latencies sampled from real live calls ([Stripe: Rate limits](https://docs.stripe.com/rate-limits#load-testing)). The pattern works for any external API.
- **Tear down.** Production-sized environments and seeded data are expensive to leave running; create and destroy them per test, from the same code.
- **Tell people.** A load test against shared infrastructure or a staging environment other teams use is a scheduled, announced event, with someone watching.

## Capacity Planning

Forecasting, headroom and quotas are in [Capacity Planning](/docs/operations/capacity-planning); this is what load tests feed into it.

- **Find the bottleneck, then the next one.** Load tests end at the first thing that saturates: connection pools, a lock, a downstream rate limit. Fix it and test again.
- **Know your headroom:** current peak versus the breakpoint. Revisit it as traffic grows, not after an outage.
- **Account for limits you don't control,** like provider quotas and third-party rate limits. Take them from the provider's documentation and build them into your mocks rather than load testing someone else's API. Your capacity is the smallest of them.

## Profile, Don't Guess

Load tests say *that* it's slow; profiles say *why*. Capture CPU and allocation profiles and database query plans during the test, and optimize what the profile shows. A continuous profiler already running makes this free; see [Continuous Profiling](/docs/observability/errors-and-profiling#continuous-profiling).

## References

**Reference**

- [Grafana k6: Test types](https://grafana.com/docs/k6/latest/testing-guides/test-types/), smoke, average-load, stress, soak, spike and breakpoint
- [k6](https://k6.io/), load tests as JavaScript with pass/fail thresholds
- [Gatling](https://gatling.io/), load testing with scenarios as code
- [Locust](https://locust.io/), load tests written in Python
- [Grafana k6: Running distributed tests](https://grafana.com/docs/k6/latest/testing-guides/running-distributed-tests/), when one machine isn't enough and the k6 Operator on Kubernetes
- [Vegeta](https://github.com/tsenart/vegeta), constant-rate HTTP load testing as a Go CLI and library, and distributed attacks with `pdsh`
- [Goose](https://github.com/tag1consulting/goose), a Rust load testing framework inspired by Locust
- [Goose book](https://www.goose.rs/), the status of its distributed (Gaggle) mode
- [oha](https://github.com/hatoo/oha), a Rust HTTP load generator with rate limiting and coordinated-omission correction
- [Stripe: Rate limits](https://docs.stripe.com/rate-limits#load-testing), why not to load test against a sandbox, and mocking with sampled live latencies

**In practice**

- [ScyllaDB: On coordinated omission](https://www.scylladb.com/2021/04/22/on-coordinated-omission/), why closed-loop benchmarks hide slow responses
- [AWS Well-Architected: Reliability pillar](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html), testing for capacity and recovery before production does
