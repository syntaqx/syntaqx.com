+++
title = "HTTP QUERY"
description = "Supporting RFC 10008's QUERY method today: one query model behind GET, QUERY and a POST fallback, plus caching, CORS, and where the ecosystem still falls short."
category = "Requests & Responses"
order = 355
tags = ["api", "http", "query", "rfc10008", "standards"]
aliases = ["http-query"]
+++

[RFC 10008](https://www.rfc-editor.org/rfc/rfc10008.html), published June 2026, adds the `QUERY` method: the query goes in the body like `POST`, but the request is **safe and idempotent** like `GET`. That closes a gap [Filtering & Sorting](/docs/requests/filtering-and-sorting) runs into. A complex search in the URL fights length limits, encoding and filters showing up in logs, while `POST /search` loses caching, automatic retries, and the meaning of "this is a read". The ecosystem is still catching up, so this is how I support `QUERY` now without leaving clients behind.

## What QUERY Is

```http
QUERY /payments
Content-Type: application/json
Accept: application/json

{
  "status": ["captured", "settled"],
  "amount_gte": 10000,
  "created_after": "2026-10-01T00:00:00Z",
  "sort": "-created_at"
}
```

The body uses the same field names, operator suffixes and `sort` as the query-string filters, with a comma list becoming an array. It can also express what a query string can't, such as nested `any` and `all` groups for `(a AND b) OR c`.

```http
HTTP/1.1 200 OK
Content-Type: application/json
Link: <https://api.example.com/payments?query_id=8c2e51d0-4b7a-8f13-9d2e-6a1b3c4d5e6f&cursor=eyJpZCI6IjEyMyJ9>; rel="next"

[
  { "id": "01932c6c-7616-7590-a8db-cb4b0e4d1c8a", "status": "captured", "amount": 25000, "currency": "USD" }
]
```

| Property | `GET` | `QUERY` | `POST` |
| -------- | ----- | ------- | ------ |
| Safe (no side effects) | Yes | Yes | No |
| Idempotent (safe to retry) | Yes | Yes | No |
| Request body has meaning | No | Yes | Yes |
| Cacheable | Yes | Yes, keyed on the body | Rarely |

## One Query Model, Three Doors

Every searchable collection has **one** query model and three ways to send it, all reaching the same handler:

| Door | When | Example |
| ---- | ---- | ------- |
| `GET` with a query string | Simple filters that fit in a URL and aren't sensitive | `GET /payments?status=captured&sort=-created_at` |
| `QUERY` with a body | The preferred form for anything structured, long, or sensitive | `QUERY /payments` |
| `POST` with a method override | Clients or infrastructure that can't send `QUERY` yet | `POST /payments` + `X-HTTP-Method-Override: QUERY` |

`GET /payments?status=captured` and `QUERY /payments` with `{"status": "captured"}` return the same thing.

### The POST Fallback

A `POST` to the collection with `X-HTTP-Method-Override: QUERY` is handled **exactly** as a `QUERY`. I don't add a separate `POST /payments/search`, which would be a second URL for the same read, with its own docs and drift.

```http
POST /payments
X-HTTP-Method-Override: QUERY
Content-Type: application/json

{ "status": ["captured"] }
```

- **The only allowed override is `POST` to `QUERY`.** Any other gets `400`: an override that can turn a request into `DELETE` is a security hole.
- **No side effects, ever.** It runs the read-only `QUERY` handler; an `Idempotency-Key` is ignored.
- **The header keeps its `X-` prefix.** These docs otherwise drop `X-` ([RFC 6648](https://datatracker.ietf.org/doc/html/rfc6648)), but gateways, SDKs and Google's APIs already send `X-HTTP-Method-Override`, and renaming it would break the clients it exists for.
- **Responses tell caches the truth.** Intermediaries see a `POST` and won't cache it, and the response says `Cache-Control: private, no-store`. Clients that want caching use the stored query (below).

## Discovery

A client shouldn't have to try `QUERY` and see what breaks. Resources that support it say so with RFC 10008's headers:

```http
HTTP/1.1 200 OK
Allow: GET, HEAD, OPTIONS, QUERY
Accept-Query: application/json
```

- `Allow` on `OPTIONS` responses, and on any `405 Method Not Allowed`.
- `Accept-Query` lists the query formats the resource understands, as a [Structured Field](https://www.rfc-editor.org/rfc/rfc9651.html) list that applies to every URL with the same path.
- Clients can also send `QUERY` and fall back to the override on `405` or `501`.

## Status Codes

| Situation | Status |
| --------- | ------ |
| Missing `Content-Type`, or it doesn't match the body | `400` |
| Body is larger than the limit (64 KB) | `413` |
| Unsupported query format | `415`, with `Accept-Query` listing what is |
| Valid JSON, but the query can't run (unknown field, bad operator) | `422`, with field-level `errors` |
| `Accept` asks for a format the resource can't produce | `406` |

The server never sniffs the body to guess its type: the RFC forbids it, and it's how parsers get confused into doing the wrong thing.

## Stored Queries

A `QUERY` body can't be bookmarked, linked, or cached by most of today's infrastructure. RFC 10008's answer is the **equivalent resource**: a URL meaning "this query, against this collection", which anyone can `GET`.

```http
HTTP/1.1 200 OK
Location: /payments?query_id=8c2e51d0-4b7a-8f13-9d2e-6a1b3c4d5e6f
ETag: "a3f9c1"
```

- `Location` points to the stored query: the collection's own `GET` with its ID in `query_id`. That `GET` reruns the query for current results without resending the body, and refuses any other filter or sort beside it (`422`): the stored query carries its own.
- It's a collection parameter, not a path beneath it (`/payments/queries/{id}`), because such a path collides with item sub-resources: `/payments/{id}/refunds` and `/payments/queries/{id}` both match `/payments/queries/refunds`, and routers refuse or misroute the pair.
- That `GET` works with everything `GET` does: [conditional requests](/docs/requests/caching) (`If-None-Match` and `304`), CDNs, browser caches, pagination links.
- The ID comes from a hash of the normalized query, so the same query always gets the same URL. The body is untrusted input, so it's a [name-based UUID v8](/docs/fundamentals/identifier-conventions) over SHA-256 rather than v5's SHA-1.
- Stored queries expire after 24 hours without use. A `GET` after that returns `404`, and the client re-sends the original `QUERY`.
- The URL never contains the query's contents, so nothing sensitive reaches logs, as the RFC requires.

Pagination links on `QUERY` responses point at the stored query, so following `rel="next"` is a plain `GET`.

## Caching

`QUERY` responses are cacheable, and the cache key **includes the body**, which caches may normalize (key order, whitespace, content encoding) for the key only.

Assume no shared cache understands `QUERY` yet: send `Cache-Control` as you would for the equivalent `GET`, and rely on the stored-query `GET` URL for CDN caching.

The exception is a pure computation (hashing the body, say). The same input always gives the same answer, so it needs no stored query and its native responses can be `public` and `immutable`; requests through the `POST` override still get `private, no-store`.

## Limitations

The method is standardized; support isn't. Each gap has a workaround, which is why the fallback exists.

| Layer | Limitation | Workaround |
| ----- | ---------- | ---------- |
| Browsers | `fetch()` can send `QUERY`, but it isn't [CORS-safelisted](https://fetch.spec.whatwg.org/#cors-safelisted-method), so every cross-origin call needs a preflight. HTML forms can't send it at all. | List `QUERY` in `Access-Control-Allow-Methods` and cache preflights with `Access-Control-Max-Age` |
| Frameworks | Many routers dispatch only the classic methods. Next.js route handlers export only `GET`, `HEAD`, `OPTIONS`, `POST`, `PUT`, `DELETE` and `PATCH`, and reject a native `QUERY` (Next.js 16 answers with an empty `400`). | Route `QUERY` at the server or proxy layer where possible; the `POST` override always works |
| CDNs, WAFs, load balancers | Some reject unknown methods outright, and most don't cache `QUERY` with a body-aware key yet | Allow `QUERY` explicitly in edge rules, and cache through stored-query `GET` URLs |
| Runtimes | Older HTTP parsers reject the method. Node.js parses it in current releases (`http.METHODS` includes `QUERY` in Node 24 and later). | Check the runtime before relying on native support |
| API descriptions | [OpenAPI 3.2](https://spec.openapis.org/oas/v3.2.0.html) has a `query` operation. 3.1 and older tooling doesn't. | Describe `QUERY` in 3.2 where tooling supports it, and document the `POST` override alongside it |
| Logging and observability | Tools that log method + URL see the same URL for every query | Log a hash of the normalized body with the [request ID](/docs/observability/overview#request-ids), never the body itself |

## References

**Specifications**

- [RFC 10008: The HTTP QUERY Method](https://datatracker.ietf.org/doc/html/rfc10008), the method, `Accept-Query`, and equivalent resources
- [RFC 9110: HTTP Semantics](https://datatracker.ietf.org/doc/html/rfc9110), safe and idempotent methods, status codes and `Allow`
- [RFC 9111: HTTP Caching](https://datatracker.ietf.org/doc/html/rfc9111), the cache model QUERY responses extend
- [RFC 9651: Structured Field Values for HTTP](https://datatracker.ietf.org/doc/html/rfc9651), the syntax of `Accept-Query`
- [WHATWG: Fetch Standard](https://fetch.spec.whatwg.org/#cors-safelisted-method), CORS-safelisted methods and preflights
- [OpenAPI Specification 3.2](https://spec.openapis.org/oas/v3.2.0.html), the `query` operation

**Reference**

- [MDN: QUERY](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/QUERY), browser-side behavior of the method
- [MDN: Preflight request](https://developer.mozilla.org/en-US/docs/Glossary/Preflight_request), why cross-origin QUERY calls need one
- [Node.js: HTTP](https://nodejs.org/api/http.html#httpmethods), `http.METHODS` lists what the parser accepts

**In practice**

- [OpenAPI Initiative: HTTP Methods](https://learn.openapis.org/specification/http-methods), describing QUERY operations in an API description
