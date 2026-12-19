+++
title = "Long-Running Operations"
description = "Work that outlives a request: 202 Accepted with an operation resource to poll, Retry-After pacing, webhooks on completion, cancellation, and result retention."
category = "Requests & Responses"
order = 808
tags = ["api", "async", "operations", "http"]
aliases = ["long-running-operations"]
+++

Some work takes longer than a client should wait on an open connection: exports, imports, bulk jobs, anything calling slow third parties. Holding the request open fails predictably:

- **Something in the middle gives up first.** Load balancers, proxies and serverless platforms cap request duration, usually well under what a large export takes.
- **The client retries, and the work runs twice.** A timeout doesn't say whether the work finished, so a reasonable client starts a second export.
- **Nobody can see progress** until the request ends.

So accept the work, give it an address, and let the client check back. My threshold is [Google AIP-151](https://google.aip.dev/151)'s: anything that can take more than about 10 seconds is long-running. The work runs as a [background job](/docs/architecture/background-jobs); this is the API in front of it.

## Accepting the Work

The request returns [`202 Accepted`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/202) right away, with a `Location` pointing at an **operation** resource:

```http
POST /exports
Idempotency-Key: f47ac10b-58cc-4372-a567-0e02b2c3d479
Content-Type: application/json

{ "resource": "payments", "created_after": "2026-10-01T00:00:00Z" }
```

```http
HTTP/1.1 202 Accepted
Location: /operations/019a0b70-1e2f-7a3b-8c4d-5e6f7a8b9c0d
Retry-After: 5
```

The body is the operation resource (below), saving a second request. An [Idempotency-Key](/docs/requests/idempotency) makes the `POST` safe to retry: a client that lost the `202` resends and gets the same operation back, not a second job.

## The Operation Resource

```json
{
  "id": "019a0b70-1e2f-7a3b-8c4d-5e6f7a8b9c0d",
  "type": "export",
  "status": "running",
  "progress": 0.42,
  "created_at": "2026-10-22T14:23:45Z",
  "completed_at": null,
  "result_url": null,
  "error": null
}
```

| `status` | Meaning |
| -------- | ------- |
| `queued` | Accepted, not started |
| `running` | In progress |
| `succeeded` | Done; `result_url` points at the result |
| `failed` | Done; `error` uses the standard [error format](/docs/requests/error-responses) |
| `canceled` | Stopped at the client's request |

Terminal states are terminal, as in [Payment States & Ledgers](/docs/money/payment-states): `succeeded` never changes. Errors that prevent acceptance (validation, auth) are ordinary `4xx` responses to the original request, never a `failed` operation. Validate everything you can before returning `202`, so a typo surfaces in seconds, not after polling a doomed job.

### Operation or Pending Resource?

When the work produces a resource of its own, consider creating it immediately in a pending state: `POST /exports` returns `201` with an export whose `status` is `running` and whose `file_url` fills in when done, so the client polls the thing it wants. A generic `/operations` resource earns its place when the work has no natural resource (a reindex, a bulk update), or when many job types should share one polling and cancellation model.

## Polling

```http
GET /operations/019a0b70-1e2f-7a3b-8c4d-5e6f7a8b9c0d
```

- While the operation runs, responses include `Retry-After` (seconds until the next poll), and clients honor it.
- Polls support `If-None-Match` and return `304` when nothing changed ([Caching](/docs/requests/caching)), so polling is cheap.
- On success, the client follows `result_url` to the result, a normal resource.

## Webhooks on Completion

Polling is the fallback. Clients with a [webhook](/docs/api-design/webhooks) endpoint receive `operation.succeeded` or `operation.failed`, with the operation in the payload. Good clients use both: the webhook for speed, an occasional poll for anything it missed.

## Cancellation

```http
POST /operations/019a0b70-1e2f-7a3b-8c4d-5e6f7a8b9c0d/cancel
```

The bare verb is the documented exception to the [noun rule for actions](/docs/api-design/naming-conventions#actions). A cancellation isn't a record worth its own ID, since the operation's state and history carry it. And `cancel` on an operation is the convention of Google's long-running operations service (`POST /v1/{name=operations/**}:cancel`), so clients that know one operation API recognize it.

- Cancellation is a request, not a guarantee: the response is `202`, and the operation moves to `canceled` once the worker stops.
- Canceling a finished operation returns `409` with the current state.
- Work that has side effects (charges, emails) documents what's undone and what isn't.

## Retention

Completed operations and results are kept for **30 days**, the window AIP-151 suggests: long enough to return after a weekend or an incident, short enough that exported files, often holding customer data, don't accumulate forever ([Data Retention & Deletion](/docs/building-blocks/data-retention)). A `GET` on an expired operation returns `404`. Results that must live longer belong in a real resource.

## When Not to Use This

If the work reliably finishes in a second or two, keep it synchronous: an async API costs every client a polling loop, a webhook handler or both. Use operations when the work is slow, variable, or depends on systems you don't control, where a synchronous request eventually times out in production.

## References

**Specifications**

- [RFC 9110: HTTP Semantics](https://datatracker.ietf.org/doc/html/rfc9110), `202 Accepted`, `Location` and `Retry-After`

**Reference**

- [MDN: 202 Accepted](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/202), accepting work that isn't done yet
- [MDN: Retry-After](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After), pacing polls
- [MDN: Location](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Location), pointing at the operation

**In practice**

- [Google AIP-151: Long-running operations](https://google.aip.dev/151), the operation resource and its retention
- [Google APIs: operations.proto](https://github.com/googleapis/googleapis/blob/master/google/longrunning/operations.proto), `CancelOperation` as a best-effort `:cancel` on the operation
- [Microsoft: Azure REST API Guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md), long-running operations and jobs
