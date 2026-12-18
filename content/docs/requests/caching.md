+++
title = "Caching & Conditional Requests"
nav_title = "HTTP Caching"
description = "Cache-Control, ETags and conditional requests: cheap revalidation with 304, safe concurrent updates with If-Match and 412, and Vary on Api-Version."
category = "Requests & Responses"
order = 359
tags = ["api", "caching", "http", "concurrency"]
aliases = ["caching"]
+++

Caching and concurrency control ask the same question: is my copy still current? HTTP answers it with validators (`ETag`, `Last-Modified`) and conditional requests, defined in [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110) and [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111). Use that model and every browser, CDN, proxy and HTTP library already takes part.

## Cache-Control

Every response says how it may be cached. Without `Cache-Control`, caches use heuristics, and a shared cache that guesses "cacheable" on an account-specific response serves one customer's data to another.

| Response | `Cache-Control` |
| -------- | --------------- |
| Account-specific data (most API responses) | `private, no-cache` |
| Public, slowly changing data | `public, max-age=300` |
| Immutable data (a versioned asset, a settled ledger entry) | `public, max-age=31536000, immutable` |
| Anything with secrets or card data | `no-store` |

- **`private`** keeps account-specific responses out of shared caches (CDNs, corporate proxies); only the client's own cache may store them.
- **`no-cache` doesn't mean "don't cache".** It means "revalidate before reuse": a round trip, but almost no bandwidth with the ETags below. It's the right default for data that changes unpredictably.
- **`no-store` forbids storing,** for responses that must never sit on a disk: secrets, card data, one-time tokens.
- **`immutable`** tells the client never to revalidate, for content that can't change.

## Validators: ETag and Last-Modified

Every `GET` on a resource returns an `ETag`, and a `Last-Modified` where the resource has a meaningful update time.

```http
HTTP/1.1 200 OK
ETag: "a3f1c9"
Last-Modified: Thu, 22 Oct 2026 14:23:45 GMT
Cache-Control: private, no-cache
```

- **Strong ETags** (`"a3f1c9"`) when the bytes are identical: a hash of the body or the row's version number.
- **Weak ETags** (`W/"a3f1c9"`) when representations are equivalent but not byte-identical (different compression, key order). They're fine for revalidating reads, but `If-Match` compares strongly, so a resource with conditional writes needs a strong one. [HTTP Compression](/docs/requests/http-compression#vary-and-the-cache-key) covers how compression and validators interact.

Prefer `ETag` to `Last-Modified`. `Last-Modified` has one-second resolution, so two writes in one second look identical, and server clocks disagree. A version number or hash has neither problem.

Apply it to every deterministic `GET`: an `ETag` hashed from the body where the response can change, `immutable` where a given input always produces the same response, and `no-store` on generated values like a fresh UUID.

## Revalidation: 304 Not Modified

Clients send the validator back. If nothing changed, the response is an empty `304`:

```http
GET /payments/01932c6c-7616-7590-a8db-cb4b0e4d1c8a
If-None-Match: "a3f1c9"
```

```http
HTTP/1.1 304 Not Modified
ETag: "a3f1c9"
```

Make revalidation the cheap path for polling clients. A `304` costs the server a lookup and a comparison, not a serialized body, so it shouldn't cost [rate-limit](/docs/requests/rate-limiting) quota either; otherwise the polite client pays the same as one that downloads everything. [GitHub](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api) works this way: an authorized conditional request that returns `304` doesn't count against its primary rate limit.

When a proxy or middleware counts each request before the response exists, the endpoint refunds the request when it answers `304`: one extra store command per revalidation.

One trap: some platforms answer conditional requests at their edge. Vercel compares `If-None-Match` with your `ETag` itself and strips the header before your code runs, so the handler never sees a revalidation and can't refund it. The refund works locally and silently does nothing in production. If your code needs to know, forward the header under a name the platform leaves alone, from a layer that still sees it.

## Optimistic Concurrency: If-Match

Two clients read the same resource, both edit it, and the second write silently overwrites the first. Conditional writes prevent the lost update:

```http
PATCH /customers/0194a7f3-2b11-7e80-9c3d-4e8f1a2b5c70
If-Match: "a3f1c9"
Content-Type: application/merge-patch+json

{ "email": "alice@example.com" }
```

| Situation | Response |
| --------- | -------- |
| ETag matches | `200`, with the new `ETag` |
| ETag doesn't match (changed by someone else) | `412 Precondition Failed` |
| `If-Match` required but missing | `428 Precondition Required` ([RFC 6585](https://www.rfc-editor.org/rfc/rfc6585)) |

On `412`, the client re-reads, reapplies its change and retries. Instead of locking, every write proves it was based on the current version, and the rare conflict goes to the client, the only party that knows what the user meant. `If-Match` is required where a lost update is costly (configuration, settings, anything humans edit in two tabs). In the database it's a guarded update, `UPDATE ... WHERE id = $1 AND version = $2`, as in [Transactions & Concurrency](/docs/database/transactions-and-concurrency).

## Vary

Caches key on the URL by default. Every request header that changes the response must be in `Vary`, or a cache serves one client's representation to another: a CSV to a client that asked for JSON, or the `2026-10-01` shape to a client pinned to an older version.

```http
Vary: Accept, Api-Version, Accept-Encoding
```

- `Accept` because of [content negotiation](/docs/api-design/principles).
- `Api-Version` because each version can shape the response differently ([Versioning](/docs/api-design/versioning)).
- `Authorization` responses should be `private` rather than rely on `Vary: Authorization`, which shared caches handle poorly.

## Don't Cache Errors by Accident

`4xx` and `5xx` responses get `Cache-Control: no-store` unless the error is stable (a `404` on an ID that can never exist, a `410` after [sunset](/docs/api-design/versioning)). A cached `503` turns a ten-second blip into a ten-minute outage.

## References

**Specifications**

- [RFC 9110: HTTP Semantics](https://datatracker.ietf.org/doc/html/rfc9110), validators, conditional requests and `412`
- [RFC 9111: HTTP Caching](https://datatracker.ietf.org/doc/html/rfc9111), `Cache-Control` and cache keys
- [RFC 6585: Additional HTTP Status Codes](https://datatracker.ietf.org/doc/html/rfc6585), `428 Precondition Required`

**Reference**

- [MDN: HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching), how browsers and shared caches behave
- [MDN: HTTP conditional requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Conditional_requests), revalidation and lost-update prevention
- [MDN: Cache-Control](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control), every directive in one place
- [MDN: ETag](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/ETag), strong and weak validators

**In practice**

- [GitHub Docs: Best practices for using the REST API](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api), conditional requests that don't count against the rate limit
- [Google AIP-154: Resource freshness validation](https://google.aip.dev/154), ETags on resources
- [Microsoft: Azure REST API Guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md), conditional requests and optimistic concurrency
