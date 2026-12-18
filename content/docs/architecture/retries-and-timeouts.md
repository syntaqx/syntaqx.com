+++
title = "Retries & Timeouts"
description = "When to retry, how long to wait, and when to give up: timeouts on every call, exponential backoff with jitter, retry budgets, and what is safe to retry."
category = "Architecture"
order = 202
tags = ["reliability", "retries", "timeouts", "operations"]
aliases = ["retries-and-timeouts", "operations/retries-and-timeouts"]
+++

Across a [service boundary](/docs/architecture/service-boundaries), every call can fail, hang, or succeed silently. Good retries absorb the blips; bad ones turn a ten-second database hiccup into an hour-long incident, as every client retries at once and keeps the recovering service down. This policy applies to API clients, [jobs](/docs/architecture/background-jobs), [events](/docs/architecture/events) and [webhooks](/docs/api-design/webhooks).

## Every Call Has a Timeout

No call waits forever. Without a timeout, a hung dependency holds a thread, a connection and a user's request until something else gives out, usually your connection pool.

- **Set timeouts explicitly.** Library defaults are often infinite, or minutes long.
- **Size them to the work.** Set it just above the call's legitimate slowest time (p99.9), not the median. Too short fails good work; too long lets a hung dependency hold everything. Card authorizations are the classic long case: an issuer can take tens of seconds, so Stripe's SDK waits up to 80 seconds by default. Internal calls should be far shorter.
- **Budget from the top down.** If the API promises 10 seconds, its downstream calls share them. Pass the remaining deadline along (gRPC deadlines, or an agreed header); three hops with fresh 10-second timeouts can make the user wait 30 and still fail.
- **Separate connect and read timeouts.** A 1 to 3 second connect timeout catches a dead host fast; the read timeout depends on the call.

## What Is Safe to Retry

The question isn't "did it fail?" but "if I send this again, can it happen twice?"

| Situation | Retry? |
| --------- | ------ |
| Connection refused, DNS failure, reset before the request was sent | Yes. Nothing reached the server |
| Timeout or dropped connection after the request was sent | Idempotent requests: yes. Writes: only with the same [Idempotency-Key](/docs/requests/idempotency) |
| `409 Conflict` (same idempotency key still executing) | Yes, same key, after a short wait |
| `429 Too Many Requests` | Yes, after `Retry-After` (see [Rate Limiting](/docs/requests/rate-limiting)) |
| `502`, `503`, `504` | Yes, with backoff (and the same key for writes) |
| `500` on an idempotent read | Yes, with backoff |
| `500` on a keyed write | No. The outcome is unknown. Reconcile first |
| Other `4xx` | No. The request is wrong and will stay wrong |

`GET`, [`QUERY`](/docs/requests/http-query), `PUT` and `DELETE` are idempotent by definition, and `PATCH` is when written that way ([REST & HTTP Verbs](/docs/fundamentals/rest-http-verbs)). A `POST` is only safe to retry with an idempotency key, so every client should send one.

A `500` on a write needs care. Retrying with the same key returns the same `500`, because an idempotent server stores and replays keyed results, errors included. A *new* key is worse: if the first attempt succeeded before failing, the work happens twice. Fetch the object, check events, then decide.

## Exponential Backoff With Jitter

An immediate retry adds load at the worst moment, since the failure is usually load or a brief outage. Backoff gives the dependency room to recover; jitter stops every client returning at once.

```text
delay = random(0, min(cap, base * 2^attempt))
```

This is "full jitter": a random delay between zero and the exponential ceiling. Backoff alone keeps clients that failed together in lockstep (1s, 2s, 4s); randomizing across the whole range spreads them out. [AWS's analysis](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/) found it finishes the work with less total load than fixed delays or unjittered backoff.

For synchronous, user-facing calls, start around `base = 500ms` and `cap = 5s`; the retries have to fit inside the request's own deadline.

![Dimensional drawing of one request's deadline budget. A 10-second caller deadline D1 is split into 0.5 s of API work, three attempts with a 2.5 s timeout each, full-jitter backoffs of up to 0.5 s and 1.0 s between them, and 0.5 s reserved for the response, summing to exactly 10 s. A detail shows the full-jitter backoff J2 as a random draw up to its 1.0 s ceiling. A section compares three calls given a fresh 10 s timeout each, which can hold the user for 30 s (W1), with one propagated deadline that ends everything at 10 s (W2). A variable table gives each value and formula.](/diagrams/pb-architecture-deadline-budget.svg "Work backward from the deadline: once the response reserve and the worst-case backoffs are set aside, what's left divided by the attempts is each attempt's timeout.")

- **Cap the attempts.** For synchronous calls, one or two retries. If attempts fail independently with probability `p`, two retries take the failure rate from `p` to `p³`: a 1% transient error rate becomes one in a million. Beyond that, attempts add latency and load for little reliability, and the failure probably isn't independent.
- **Background jobs can be patient,** retrying over minutes or hours on a schedule like the one in [Webhooks](/docs/api-design/webhooks), since nobody is waiting.
- **Honor `Retry-After`** when sent. The server knows when it will recover; your formula is a guess.
- **Stop retrying writes after 24 hours,** how long idempotency keys are guaranteed to be kept. After that, the old key can run as a brand-new operation, so an unresolved operation is reconciled, never retried.

## Retry Budgets

Retries multiply. Three layers each retrying three times turn one failure into 27 attempts at the bottom, when it can least handle them.

- **Retry at one layer.** Usually the outermost caller that knows whether the operation is idempotent. Inner layers fail fast and report up.
- **Cap retries as a ratio.** A client retries only while retries are under, say, 10% of its recent requests, often as a token bucket refilled by successful calls. Blips are absorbed; a dead dependency stops getting piled on.

## Circuit Breakers

A retry budget limits how hard one client pushes; a [circuit breaker](https://martinfowler.com/bliki/CircuitBreaker.html) stops calling a dependency that's clearly down. It wraps the call and counts failures. Past a threshold it **opens**, and calls fail immediately without touching the network. After a cooldown it goes **half-open** and lets a trial call through: success closes it, failure reopens it.

Failing fast is the feature. A quick error lets the caller degrade (serve a cached value, hide a widget, queue the work) instead of holding threads, and gives the dependency quiet to recover. Breakers are per dependency, not per endpoint of yours, and an open breaker is an alert: something you rely on is down.

Asynchronous work retries over minutes or hours, then lands in a dead-letter queue; [Background Jobs](/docs/architecture/background-jobs) and [Events](/docs/architecture/events) cover that side.

## Payments Specifics

- **Don't retry a decline as if it were an outage.** A `402` decline is an answer: the issuer said no. Some can never succeed (a lost, stolen or closed card), and retrying them looks like card testing; others (insufficient funds) may clear over days, not seconds. Visa and Mastercard charge merchants for retrying a decline that can never succeed and cap how often one card can be retried; [Stored Cards & Recurring Billing](/books/payments/stored-credentials) has the current limits.
- **Reconcile unknowns.** When a processor call times out with an unknown outcome, record the payment as `pending`, then resolve it by querying the processor with the same idempotency key, not by charging again.

## References

**Specifications**

- [RFC 9110: HTTP Semantics](https://datatracker.ietf.org/doc/html/rfc9110), idempotent methods and `Retry-After`

**Reference**

- [MDN: Idempotent](https://developer.mozilla.org/en-US/docs/Glossary/Idempotent), which methods are safe to repeat
- [MDN: Retry-After](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After), header syntax
- [MDN: 503 Service Unavailable](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/503), a retryable server error

**In practice**

- [AWS Builders' Library: Timeouts, retries, and backoff with jitter](https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter), choosing timeouts from latency percentiles, retrying at one layer, token-bucket retry limits
- [AWS Architecture Blog: Exponential backoff and jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/), the full jitter formula and its comparison
- [AWS Builders' Library: Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/), why retries need idempotency
- [Google SRE Book: Addressing Cascading Failures](https://sre.google/sre-book/addressing-cascading-failures/), retry amplification and deadline propagation
- [Martin Fowler: CircuitBreaker](https://martinfowler.com/bliki/CircuitBreaker.html), closed, open and half-open states
- [Stripe: Advanced error handling](https://docs.stripe.com/error-low-level), timeouts, `409`, `500` and reconciliation for a payments API
- [stripe-node](https://github.com/stripe/stripe-node), the 80-second default request timeout
