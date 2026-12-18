+++
title = "API Design Principles"
nav_title = "Principles"
description = "The rules every endpoint follows: resources and methods, bare JSON with metadata in headers, status codes that mean something, and a Request-Id on all of it."
category = "API Design"
order = 301
tags = ["api", "design", "rest"]
aliases = ["api-design-principles"]
+++

An API's real users integrate against it at 11 p.m. with a deadline. Every rule here makes their first guess correct: having used one endpoint, they can predict the next without its docs. Consistency is the feature; a clever exception costs every integrator a lookup, forever. These rules build on the method and status-code promises in [REST & HTTP Verbs](/docs/fundamentals/rest-http-verbs).

## Resources, Methods, Status Codes

- **URLs name things, methods say what you're doing to them.** `GET /uuid`, not `GET /generateUuid`. Verb-shaped URLs hide intent from caches, retries and tooling.
- **Status codes carry the outcome.** `2xx` worked, `4xx` means the client should change something, `5xx` means the server failed. Every HTTP client, proxy, monitor and retry library understands that, so no `"success": true` in the body can disagree with the status.
- **`400` and `422` mean different things.** `400` is a request the server couldn't parse (bad JSON, a missing header); `422` is a well-formed request with invalid values. The client knows from the code alone whether to fix the format or the data. See [Error Responses](/docs/requests/error-responses).

## Bodies Carry Resources, Headers Carry Metadata

A single resource is a JSON object. A list is a JSON array. No envelope.

```json
{
  "id": "01932c6c-7616-7590-a8db-cb4b0e4d1c8a",
  "name": "Sample Object",
  "created_at": "2026-10-22T14:23:45Z"
}
```

```json
[
  { "id": "01932c6c-7616-7590-a8db-cb4b0e4d1c8a", "name": "Object A" },
  { "id": "0194a7f3-2b11-7e80-9c3d-4e8f1a2b5c70", "name": "Object B" }
]
```

The common alternative wraps the payload in an envelope, under `data` beside a `meta` object for pagination and counts. I don't:

- **The envelope is noise.** Every client unwraps `data` on every call, forever.
- **HTTP already has a place for metadata.** Pagination goes in the `Link` header ([RFC 8288](https://datatracker.ietf.org/doc/html/rfc8288)), rate limits in `RateLimit`, versions in `Api-Version`, tracing in `Request-Id`. Generic tooling reads headers without knowing your body schema.
- **A resource has one shape everywhere.** A payment looks the same in `GET /payments/{id}`, in a list, and in a webhook; envelopes tend to grow a wrapper per context.

GitHub's REST API, the most widely used example, shows unwrapped responses scale. Naming and types inside the body are in [JSON Field Conventions](/docs/requests/json-conventions).

## Content Negotiation

JSON is the default. For another representation of the same resource, the client asks with `Accept` instead of using parallel URLs like `/report.csv`:

```http
GET /reports/01932c6c-7616-7590-a8db-cb4b0e4d1c8a
Accept: text/csv
```

- One URL per resource, many representations, so links, caches and permissions don't fork per format.
- Responses that vary by `Accept` send `Vary: Accept`, so caches don't serve CSV to a client that asked for JSON.
- A format the endpoint can't produce gets `406 Not Acceptable`, not unrequested JSON.

## Versioning

Clients pin a dated version with the `Api-Version` header. Additive changes ship to every version; breaking changes ship as a new version, with old ones announced for removal via `Deprecation` and `Sunset`. The URL identifies the resource, not the API revision. See [Versioning & Deprecation](/docs/api-design/versioning).

## Every Response Has a Request-Id

```http
Request-Id: 01a1648f-c612-79f6-9e96-d0e9005fb00c
```

Every response, success or error, carries a unique ID logged on every server log line for that request. When an integrator reports a problem, it turns "it failed around 3 p.m." into one search, so clients should log it beside their own errors. See [Request IDs](/docs/observability/overview#request-ids).

No `X-` prefix: [RFC 6648](https://datatracker.ietf.org/doc/html/rfc6648) deprecated it because "experimental" headers become permanent and can never be renamed.

## Request Headers

| Header | Purpose |
| ------ | ------- |
| `Content-Type` | `application/json` for request bodies |
| `Accept` | The representation the client wants (default `application/json`) |
| `Api-Version` | The dated API version to use |
| `Idempotency-Key` | Makes a `POST` safe to retry ([Idempotency](/docs/requests/idempotency)) |
| `User-Agent` | Who's calling, so their traffic can be found and contacted |

## References

**Specifications**

- [RFC 9110: HTTP Semantics](https://datatracker.ietf.org/doc/html/rfc9110), methods, status codes, `Accept` and `406`
- [RFC 8288: Web Linking](https://datatracker.ietf.org/doc/html/rfc8288), the `Link` header used for pagination
- [RFC 6648: Deprecating the "X-" Prefix](https://datatracker.ietf.org/doc/html/rfc6648), why `Request-Id` has no `X-`

**Reference**

- [MDN: Content negotiation](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Content_negotiation), how `Accept` picks a representation
- [MDN: HTTP response status codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status), what each status code means

**In practice**

- [GitHub REST API: Getting started](https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api), bare arrays and objects with metadata in headers
- [Stripe: Request IDs](https://docs.stripe.com/api/request_ids), the `Request-Id` response header
- [Google AIP-121: Resource-oriented design](https://google.aip.dev/121), resources as nouns with standard methods
- [Zalando RESTful API Guidelines](https://opensource.zalando.com/restful-api-guidelines/), a thorough public rulebook to compare against
