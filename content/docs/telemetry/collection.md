+++
title = "Collecting Events"
description = "Getting events from devices and servers to the warehouse: batching SDKs, retries with event IDs, two clocks, sampling, page lifecycle, CDPs, late data and cost."
category = "Telemetry & Analytics"
order = 1252
tags = ["telemetry", "analytics", "sdk", "ingestion", "sampling", "data-pipelines"]
+++

A well-designed event ([Event Design & Instrumentation](/docs/telemetry/event-design)) still has to reach a queryable table, and the path is hostile. A tab closes mid-request. A phone enters a tunnel, or the OS suspends the app before it sends. An ad blocker drops requests to known analytics hosts. A clock is three hours wrong. A collector deploy errors for ninety seconds and ten thousand clients retry at once. A game client sends a thousand position updates a minute and the bill arrives.

None of these is rare, and each quietly biases the numbers unless collection is designed for it, whether events come from a SaaS dashboard, a checkout, a game, a technician's app or a banking app.

## The SDK Is a Queue

Every serious analytics SDK works the same way: `track()` appends to a local queue and returns, and a separate loop uploads batches. Nothing on the user's path waits on the network.

- **Persist before acknowledging.** On mobile and desktop the queue lives on disk (SQLite or a file), surviving the app being killed. In a browser, an in-memory queue plus `localStorage` or IndexedDB for unsent events covers most closes and reloads.
- **Flush on whichever comes first:** a count, an interval or a lifecycle moment. Defaults vary by orders of magnitude, so they're tuning choices. Segment's Kotlin SDK flushes at 20 events or every 30 seconds; Amplitude's browser SDK batches up to 30 events and flushes every second. Freshness wants the short interval; a battery-powered device on a metered connection wants the long one.
- **Batch to the collector's limits.** Segment's HTTP API takes at most 32 KB per event and 500 KB per batch, and answers oversized payloads with `400`. Stay below the limit and split rather than fail.
- **Bound the queue.** A device offline for a week shouldn't fill the disk. Cap by count or bytes, drop the oldest low-value events first, and report the dropped count on the next batch so the loss is visible.

Unlike the [device outbox](/docs/building-blocks/offline-sync#the-device-outbox) for business commands, which must never lose an entry, an analytics queue may drop a scroll event under pressure and say so. So facts that count (orders, payments, completed jobs) come from the server ([Event Design & Instrumentation](/docs/telemetry/event-design#server-side-or-client-side)).

## Retries Without Double Counting

Uploads fail, the SDK retries, and a retry after a lost response resends events the collector already has. The playbook's usual answer applies: **at-least-once delivery plus an idempotent receiver.**

- **The client generates the event ID** (a [UUID v7](/docs/fundamentals/identifier-conventions)) at creation, not at send, and every retry reuses it. Segment deduplicates on `messageId` and asks that every event have a unique one "with fewer than 100 characters"; Snowplow's trackers generate the `event_id`; CloudEvents says consumers "MAY assume that Events with identical `source` and `id` are duplicates."
- **Retry what can succeed later:** network errors, `5xx` and `429`. Segment returns `Retry-After` on `429` with the seconds to wait; honor it.
- **Never retry a `400` unchanged.** A malformed or oversized batch fails forever. Split it, drop or quarantine the bad event, and send the rest.
- **Back off with full jitter** and cap attempts, per [Retries & Timeouts](/docs/architecture/retries-and-timeouts#exponential-backoff-with-jitter), or a collector outage has millions of clients retrying in lockstep. Amplitude's browser SDK caps retryable failures at 5 attempts by default.
- **Deduplicate in the pipeline, not only at the edge.** The collector can drop recent exact repeats, but the warehouse still deduplicates on `event_id` across the partition, because retries can land hours apart on different collector instances.

## Two Clocks

Every client event has at least two times: when the device says it happened and when your server received it. Keep both, named for what they are, and never let one overwrite the other ([Offline-First Sync](/docs/building-blocks/offline-sync#two-clocks) makes the same rule for commands).

Device clocks are often wrong: dead batteries, manual changes, a player winding the clock forward for a daily reward. Both major event pipelines add a third time, when the batch was sent, so the skew cancels. Segment calculates `timestamp = receivedAt - (sentAt - originalTimestamp)`. Snowplow's `derived_tstamp` is "`collector_tstamp` minus the difference between the `dvce_sent_tstamp` and the `dvce_created_tstamp`," and Snowplow recommends it for reporting.

![Plan view of two clock lanes on one true-time axis, 1 second = 4 px. The device clock runs 30 seconds ahead (K1 = 30.00). On the device lane, an event is created at device time O1 = 40.00 and queued offline until it is sent at device time S1 = 120.00, so the dimension Q1 = S1 - O1 = 80.00 is the time in the queue, read entirely on the device clock. On the server lane, the batch is received at server time R1 = 91.00, and the highlighted dimension T1 = R1 - Q1 = 91.00 - 80.00 = 11.00 places the event on the server clock. The true creation time is 10, so the remaining error E1 = 1.00 is the transit time, enlarged in Detail A at 1 second = 60 px. A variable table defines each code.](/diagrams/tm-collection-clocks.svg "The skew cancels: the time in the queue is measured on one clock, so subtracting it from the server's receive time places the event correctly, wrong only by the transit time (illustrative values; formula from Segment and Snowplow).")

This assumes the device clock didn't change while the event was queued and transit was short; Snowplow states both assumptions. Good enough for analytics, never for anything that grants value: a reward cooldown, an offer's expiry or a deadline is always checked on the server's clock.

For order within a session, give each event a **per-session sequence number** from the SDK, so events in the same millisecond, or after a backward clock jump, still sort correctly.

## Sampling

Most events should never be sampled. Some should, because they're plentiful, individually worthless and expensive: scroll and mouse movement, per-frame game performance samples, verbose diagnostics, high-frequency vehicle sensor readings. Sampling them is fine if the result still reads as a population number.

- **Never sample anything that counts:** revenue, sign-ups, purchases, entitlement grants, anything disputable or that reconciles to a ledger.
- **Sample by unit, deterministically.** Hash the user, session or match ID and keep the unit if the hash falls under the rate. A kept unit keeps all its events, so funnels and sessions stay whole. Random per-event sampling keeps totals right in expectation and destroys every per-user question.
- **Record the rate on every sampled event.** OpenTelemetry's probability sampling defines the adjusted count as "the mathematical inverse (reciprocal) of the sampling probability," so an event kept at 10% counts as 10. Summed adjusted counts give an unbiased population estimate even if the rate changes mid-week, so a rate change doesn't look like a behavior change.
- **Stratify for rare cases.** If 1% of sessions are kept, users on an unusual device or plan may vanish. Keep everything for small segments (a new build, a pilot customer, a new region), sample the rest, and weight each stratum by its rate.
- **Make rates remote configuration,** per event family and platform, so a noisy event can be turned down without a release, like a [feature flag](/docs/delivery/feature-flags).

Sampling at collection saves pipeline and storage cost. Sampling in a query (reading 10% of a huge table) saves only query cost, and is the analyst's call, not the SDK's.

## Web and Mobile Constraints

Browsers don't promise to run your code when a page goes away. Chrome's Page Lifecycle guide says the transition to hidden "is also often the last state change that's reliably observable by developers," that relying on `unload` is "extremely unreliable, especially on mobile," and "Never use the `unload` event on modern browsers"; it also blocks the back/forward cache. So:

- **Flush when the page becomes hidden,** on `visibilitychange` with `document.visibilityState === "hidden"`, and on `pagehide` as a fallback. MDN calls `visibilitychange` "the most reliable way" to send end-of-session analytics.
- **Use `navigator.sendBeacon()`** (or `fetch()` with `keepalive: true`) for that final flush. It queues a small POST that outlives the page; queued data is limited to 64 KiB, so keep the final batch small. A `true` return means the browser queued it, not that the server got it. Performance beacons follow the same rules ([Real-User Monitoring](/docs/observability/frontend-and-synthetic#real-user-monitoring)).
- **Don't count on a session-end event.** Sessions end by a pipeline inactivity timeout you choose per product, not by a final event the browser may never send.

Mobile is stricter. iOS and Android suspend backgrounded apps and ration background work ([Offline-First Sync](/docs/building-blocks/offline-sync#background-execution-is-rationed)), so the SDK flushes on backgrounding, persists the rest, and drains on next launch. On cellular, batch larger and less often, and never upload bulky diagnostics outside Wi-Fi without the user's say.

## Ad Blockers and First-Party Collection

Many web users run blockers that drop requests to well-known analytics hosts and scripts. Since blocker use varies by audience, device and country, the loss biases the data. Collecting through your own domain reduces the bias. Snowplow's guidance is to "set up your collector to be on the same domain as the website," to change the tracker's default request path because "many ad blockers will block this path," and to rename the tracker script. It also notes Safari can limit server-set cookie lifetimes "to a maximum of 7 days under some circumstances," even first-party ones, shortening how long an anonymous visitor is recognized.

My line is firm: **first-party collection is for reliability, never for getting around a person's choice.** A blocker is not a consent signal, and routing around one removes no obligation; an SDK that needs consent needs it on your domain too ([Consent & Privacy in Telemetry](/docs/telemetry/consent-and-privacy)). For numbers that matter, the sturdier fix is from [Event Design & Instrumentation](/docs/telemetry/event-design#server-side-or-client-side): record them on the server.

## Server-Side Tracking and CDPs

A customer data platform sits between your sources and the tools that want events. Segment, RudderStack and Snowplow take events from client and server SDKs and deliver them elsewhere; RudderStack describes collecting with "client and server-side SDKs" and sending events to "200+ third-party tools," and Snowplow loads "your data off the real-time streams into the various destinations." What matters is where the fan-out happens:

- **Device mode:** the client loads each vendor's SDK and sends to each directly. Every tool adds script weight ([Web Performance](/docs/frontend/web-performance)) and its own identifiers, and server-side controls don't apply: Segment notes device-mode destinations bypass its suppression point.
- **Cloud mode:** the client sends one stream to one collector, and the CDP or your pipeline forwards server-side. One SDK, one place to validate, one place to enforce consent and deletion.

I default to cloud mode, keeping the raw stream in my own storage whatever forwards it, so the warehouse never depends on a vendor's export. Device mode is for the few tools that must run in the page (session replay, some ad measurement), each reviewed for what it collects.

Backend events enter through server-side SDKs: the order service emitting `order_completed` from its [outbox](/docs/architecture/events#the-transactional-outbox) sends to the same collector under the same schema rules, with the anonymous and user IDs the client passed on the request.

## From Collector to Warehouse

Ingestion follows the [Data Pipelines & Analytics](/docs/data/data-pipelines) layers, with an event stream in front:

1. **Collector.** A stateless HTTP endpoint that authenticates the source (a write key for clients, credentials for servers), stamps the receive time, enforces size limits and writes the raw batch somewhere durable before acknowledging. Snowplow's collector "saves the raw events to storage" first; that raw copy lets you rebuild after a bug.
2. **Validate and enrich.** Each event is checked against its schema; failures go to a failed-events stream to be fixed and replayed, never dropped. Enrichment adds what the client shouldn't be trusted with: the derived timestamp, a coarse location from the IP (after which the IP can be truncated or discarded), bot flags.
3. **Stream.** Valid events go to a log (Kafka, Kinesis, Pub/Sub) partitioned by anonymous or user ID, keeping each person's events in order. Real-time consumers (a live dashboard, an alert, a fraud rule) read here.
4. **Load.** A loader writes the stream to the raw layer as files partitioned by event date; warehouse models deduplicate, resolve identity and build the marts.

Every step is idempotent and replayable: reloading a day replaces its partition, and deduplicating on `event_id` means a replay can't double count.

## Late Data

Mobile and offline clients deliver events hours or days late, and a pipeline that assumes they just happened puts them under the wrong day or drops them. Stream processors make the policy explicit. Apache Beam's watermark is "the system's notion of when all data in a certain window can be expected to have arrived," and anything after it is late data; Beam's default configuration "does not allow late data," and you opt in with an allowed lateness.

For analytics I choose the policy deliberately:

- **Partition by event time** (the derived timestamp), not load time, so a late event lands in its own day.
- **Rebuild a trailing window** of recent days every run, sized from measured lateness (below), so late events are picked up without a manual backfill.
- **Close periods money depends on.** Once a month feeds an invoice, a revenue share or a commission, it's frozen; a late event adjusts the next open period ([Data Pipelines & Analytics](/docs/data/data-pipelines#versions-stamps-and-frozen-periods)).
- **Reject the implausible.** An event dated years ago or in the future is a broken clock, not a late arrival; quarantine it rather than let it create a phantom day in a chart.
- **Measure lateness.** Receive time minus event time, by platform and app version, sizes the trailing window and shows when a release broke the uploader.

## Cost Control

Analytics cost is users times events per user times bytes per event, and vendors usually bill on events or tracked users, so events per user is where cost runs away. My levers, in order:

- **A budget per event family,** in events per user per session or hour, agreed at design review and checked by an automated client test.
- **Aggregate on the device.** One `video_watched` with a duration beats sixty `video_heartbeat` events; a histogram of frame times beats every frame.
- **Sample** high-volume, low-value families, recording the rate.
- **Trim properties.** Send context once per session, not per event, and keep large blobs (full URLs with query strings, stack traces) out of product events.
- **Tier retention.** Raw events for a defined window, aggregates longer ([Data Retention & Deletion](/docs/building-blocks/data-retention)).
- **Kill switches** for every event family via remote configuration, because the day a release floods the pipeline is the day nobody can ship a fix quickly.
- **Report cost per thousand active users** beside the pipeline's metrics, so a feature that doubles the bill shows up the week it ships ([Cost & FinOps](/docs/operations/cost-and-finops)).

## Checklist

- The SDK queues to durable storage, flushes on count, interval and lifecycle, and batches below the collector's limits.
- The queue is bounded; dropped events are counted and reported.
- Event IDs are generated at creation, reused on retry, and deduplicated in the warehouse.
- Retries cover network errors, `5xx` and `429` with jittered backoff; `400` is never retried unchanged.
- Each event keeps device, sent and received times, a derived timestamp and a session sequence number.
- Sampling is per unit, deterministic, recorded on the event, and never applied to anything that counts.
- Web flushes on `visibilitychange` with `sendBeacon`; mobile flushes on backgrounding and drains on launch.
- First-party collection is for reliability, never to bypass consent.
- One stream into your own raw store, with server-side fan-out to tools.
- Late data has a written policy: event-time partitions, a trailing rebuild window and frozen periods.
- Every event family has a volume budget and a kill switch.

## References

**Specifications**

- [CloudEvents 1.0](https://github.com/cloudevents/spec/blob/v1.0.2/cloudevents/spec.md), `source` plus `id` as the duplicate key
- [OpenTelemetry: TraceState probability sampling](https://opentelemetry.io/docs/specs/otel/trace/tracestate-probability-sampling/), the adjusted count as the reciprocal of the sampling probability
- [OpenTelemetry: Sampling](https://opentelemetry.io/docs/concepts/sampling/), head and tail sampling and representativeness

**Reference**

- [MDN: Navigator.sendBeacon()](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/sendBeacon), sending analytics on `visibilitychange` and the 64 KiB queue limit
- [Chrome for Developers: Page Lifecycle API](https://developer.chrome.com/docs/web-platform/page-lifecycle-api), hidden as the last reliable state, and never using `unload`
- [Segment: Spec, common fields](https://www.twilio.com/docs/segment/connections/spec/common), `originalTimestamp`, `sentAt`, `receivedAt` and the clock skew formula
- [Segment: HTTP Tracking API](https://www.twilio.com/docs/segment/connections/sources/catalog/libraries/server/http-api), 32 KB and 500 KB limits, `messageId` deduplication and `429` with `Retry-After`
- [Segment: Analytics-Kotlin](https://www.twilio.com/docs/segment/connections/sources/catalog/libraries/mobile/kotlin-android), `flushAt` and `flushInterval` defaults
- [Amplitude: Browser SDK 2](https://amplitude.com/docs/sdks/analytics/browser/browser-sdk-2), flush queue size, flush interval, retry limit and transport options
- [Snowplow: Canonical event model](https://docs.snowplow.io/docs/fundamentals/canonical-event/), device, sent, collector and derived timestamps
- [Snowplow: Timestamps](https://docs.snowplow.io/docs/events/timestamps/), how `derived_tstamp` is calculated and its assumptions
- [Snowplow: Fundamentals](https://docs.snowplow.io/docs/fundamentals/), collector, enrichment, streams, loaders and failed events
- [Snowplow: Cookies and ad blockers](https://docs.snowplow.io/docs/get-started/tracking/cookies-and-ad-blockers/), first-party collector domains, custom paths and Safari's cookie cap
- [RudderStack: Documentation](https://www.rudderstack.com/docs/), client and server SDKs, transformations and destinations
- [Segment: User deletion and suppression](https://www.twilio.com/docs/segment/privacy/user-deletion-and-suppression), device-mode destinations bypassing server-side suppression
- [Apache Beam: Programming guide](https://beam.apache.org/documentation/programming-guide/), watermarks, late data and allowed lateness
