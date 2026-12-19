+++
title = "REST & HTTP Verbs"
description = "What GET, QUERY, POST, PUT, PATCH and DELETE promise to clients, caches and retries, and why breaking those promises causes real outages."
category = "API Design"
order = 702
tags = ["api", "rest", "http"]
aliases = ["rest-http-verbs", "fundamentals/rest-http-verbs"]
+++

An HTTP method is a promise, and software you don't control acts on it. Caches store `GET` responses. Browsers, link previewers and crawlers follow `GET` links on their own. Clients and proxies retry idempotent requests after a dropped connection without asking. If a method lies about what an endpoint does, that machinery does the wrong thing.

That's the practical case for REST ([Fielding's dissertation](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm) is the theory): resources have URLs, methods say what you're doing to them, status codes say how it went. The rest of the playbook builds on those promises.

## The Two Properties That Matter

**Safe** means the client isn't asking for any change. A safe request can be repeated, prefetched, cached and crawled.

**Idempotent** means sending the request twice has the same effect on the server as sending it once. The response may differ (a second `DELETE` finds nothing to delete), but the state is the same. These are the requests you can retry after a timeout without knowing whether the first landed.

| Method | Safe | Idempotent | Body has meaning |
| ------ | ---- | ---------- | ---------------- |
| `GET` | Yes | Yes | No |
| `QUERY` | Yes | Yes | Yes |
| `PUT` | No | Yes | Yes |
| `DELETE` | No | Yes | Rarely |
| `PATCH` | No | Only if the patch format makes it so | Yes |
| `POST` | No | No | Yes |

The definitions come from [RFC 9110](https://datatracker.ietf.org/doc/html/rfc9110#section-9.2) and [RFC 5789](https://datatracker.ietf.org/doc/html/rfc5789). Anything not idempotent needs its own retry story ([Idempotency](/docs/requests/idempotency)); the rest gets one for free.

## GET: Read

Retrieve a resource or a collection, and never change anything, not even "harmless" things like marking a notification read. Mail scanners and link previewers fire a `GET /emails/{id}/unsubscribe` link before a human sees it.

```http
GET /users/01932c6c-7616-7590-a8db-cb4b0e4d1c8a
```

```json
{
  "id": "01932c6c-7616-7590-a8db-cb4b0e4d1c8a",
  "name": "Alice",
  "email": "alice@example.com"
}
```

Collections return an array, even with one item. Making a client check for object or list hands it a bug.

```json
[
  { "id": "01932c6c-7616-7590-a8db-cb4b0e4d1c8a", "name": "Alice" },
  { "id": "0194a7f3-2b11-7e80-9c3d-4e8f1a2b5c70", "name": "Bob" }
]
```

## QUERY: Read With a Body

A search with its criteria in the body, safe and idempotent like `GET` ([RFC 10008](https://datatracker.ietf.org/doc/html/rfc10008)). Use it when filters are too long, structured or sensitive for a URL that ends up in logs.

```http
QUERY /users
Content-Type: application/json

{ "email_domain": "example.com", "sort": "-created_at" }
```

`POST /users/search` works but lies: caches won't store it and clients won't retry it, because `POST` says "this might change something". [HTTP QUERY](/docs/requests/http-query) covers discovery and the fallback for clients that can't send it yet.

## POST: Create, or Do Something

`POST` is for operations a URL the client already knows doesn't fully describe: creating a resource whose ID the server assigns, or triggering a process.

```http
POST /users
Content-Type: application/json

{ "name": "Alice", "email": "alice@example.com" }
```

```http
HTTP/1.1 201 Created
Location: /users/01932c6c-7616-7590-a8db-cb4b0e4d1c8a
```

Return `201`, a `Location`, and the resource in the body so the client skips a second request. Actions that aren't a field update get a noun-like sub-resource:

```http
POST /users/01932c6c-7616-7590-a8db-cb4b0e4d1c8a/password-resets
```

```http
HTTP/1.1 202 Accepted
```

`202` means accepted, not finished; a client that needs to follow it gets a status resource ([Long-Running Operations](/docs/requests/long-running-operations)).

`POST` is the one method nobody can retry blind. A timed-out `POST /payments` might have charged the card, so every `POST` accepts an `Idempotency-Key`.

## PUT: Replace at a Known URL

`PUT` replaces the whole resource at a URL the client already knows. Five sends equal one, so it's retry-safe.

```http
PUT /users/01932c6c-7616-7590-a8db-cb4b0e4d1c8a/preferences
Content-Type: application/json

{ "theme": "dark", "locale": "en-US" }
```

"Whole" is the part people get wrong: a field missing from a `PUT` body is cleared, not left alone. Two clients each sending their full copy of a large resource overwrite each other's changes. Use it for small, self-contained documents (settings, a configuration blob) and for creating a resource at a client-chosen ID.

## PATCH: Change Some Fields

`PATCH` changes only what you send. [RFC 5789](https://datatracker.ietf.org/doc/html/rfc5789) defines it as "neither safe nor idempotent", because a patch can say "append this to the list" and appending twice isn't appending once.

The patch format decides. I use [JSON Merge Patch](https://datatracker.ietf.org/doc/html/rfc7396): the body is the fields to set, `null` clears a field, absent fields are untouched. Setting a field is idempotent, so merge-patch requests are safe to retry in practice.

```http
PATCH /users/01932c6c-7616-7590-a8db-cb4b0e4d1c8a
Content-Type: application/merge-patch+json

{ "email": "alice@new.example.com" }
```

Where lost updates matter, pair it with `If-Match` so a stale client gets `412` instead of silently overwriting someone else's edit ([Caching & Conditional Requests](/docs/requests/caching)).

## DELETE: Remove

```http
DELETE /users/01932c6c-7616-7590-a8db-cb4b0e4d1c8a
```

```http
HTTP/1.1 204 No Content
```

Deleting something already gone returns `204` again, not `404`. A client sends `DELETE`, the connection drops, and it retries after the first request did the work; a `404` would report failure for a delete that succeeded. The state the client asked for (the resource gone) is true, so say so.

## When No Method Fits

When no method fits, the resource is usually wrong, not the method. "Approve this invoice" isn't a missing verb; it's `POST /invoices/{id}/approvals`, a record that the approval happened.

## References

**Specifications**

- [RFC 9110: HTTP Semantics, Section 9](https://datatracker.ietf.org/doc/html/rfc9110#section-9.2), safe and idempotent methods defined
- [RFC 5789: PATCH Method for HTTP](https://datatracker.ietf.org/doc/html/rfc5789), why `PATCH` is not idempotent by definition
- [RFC 7396: JSON Merge Patch](https://datatracker.ietf.org/doc/html/rfc7396), the patch format that makes it so in practice
- [RFC 10008: The HTTP QUERY Method](https://datatracker.ietf.org/doc/html/rfc10008), safe reads with a request body
- [Roy Fielding: Architectural Styles and the Design of Network-based Software Architectures, Chapter 5](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm), the dissertation that defines REST

**Reference**

- [MDN: HTTP request methods](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods), every method with browser behavior
- [MDN: Idempotent](https://developer.mozilla.org/en-US/docs/Glossary/Idempotent), what idempotency does and doesn't promise
- [MDN: Safe (HTTP Methods)](https://developer.mozilla.org/en-US/docs/Glossary/Safe/HTTP), which methods never change state
- [MDN: Location](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Location), pointing at a newly created resource

**In practice**

- [Martin Fowler: Richardson Maturity Model](https://martinfowler.com/articles/richardsonMaturityModel.html), why resources plus verbs beat RPC over HTTP
