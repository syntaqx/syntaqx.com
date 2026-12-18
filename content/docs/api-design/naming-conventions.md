+++
title = "Naming Conventions"
description = "How API paths are named: plural kebab-case nouns, one level of nesting, IDs not names in URLs, actions as sub-resources, and no formats or versions in paths."
category = "API Design"
order = 303
tags = ["api", "naming", "rest"]
aliases = ["naming-conventions"]
+++

A URL outlives the code behind it: it lands in client code, bookmarks, logs, docs and other teams' configs, and renaming it is a breaking change. Name paths once, by rules simple enough that nobody looks them up.

## The Rules

| Rule | Yes | No |
| ---- | --- | -- |
| Plural nouns for collections | `/invoices` | `/invoice`, `/getInvoices` |
| kebab-case path segments | `/line-items` | `/lineItems`, `/line_items` |
| snake_case query parameters | `?created_after=` | `?createdAfter=` |
| Identify by ID | `/users/{userId}` | `/users/alice` |
| Lowercase, no trailing slash | `/invoices` | `/Invoices/` |
| No file extensions | `Accept: text/csv` | `/invoices.csv` |
| No versions | `Api-Version: 2026-10-01` | `/v1/invoices` |

The less obvious ones:

- **Plural, always.** `/invoices` is the collection, `/invoices/{id}` one member. Mix singular and plural and integrators guess wrong half the time.
- **kebab-case paths, snake_case everywhere else.** URLs are case-sensitive and human-read, and hyphens are their conventional separator. Query parameters use snake_case to match the [JSON fields](/docs/requests/json-conventions) and [database columns](/docs/database/naming-conventions) they map to, so nothing is renamed between layers.
- **IDs, not names.** A user renames themselves and every stored URL breaks; an opaque, permanent [ID](/docs/fundamentals/identifier-conventions) never changes. If a human-readable URL matters (a public profile), make the slug a separate, redirectable field.
- **No extensions or versions in the path.** They describe a representation or revision, not the resource, so they go in `Accept` and `Api-Version` and the URL stays stable ([Versioning](/docs/api-design/versioning)).

## Flat or Nested

Nest a resource under a parent only when it can't exist without that parent:

```http
GET  /orders/{orderId}/line-items     # a line item belongs to exactly one order
POST /orders/{orderId}/line-items
```

Keep it flat when the resource stands on its own, even if it's often viewed through a parent:

```http
GET /users/{userId}                   # not /teams/{teamId}/users/{userId}
GET /comment-statuses                 # a global list, not a child of anything
```

- **One level of nesting, at most.** `/orgs/{orgId}/projects/{projectId}/tasks/{taskId}` ties every task URL to two parents, so moving a project to another org changes every task URL. A task with its own ID gets its own top-level URL: `/tasks/{taskId}`.
- **A nested path needs a real parent ID.** `/posts/comments` has no post. Use `/comments` (all of them) or `/posts/{postId}/comments` (one post's).
- **Relationships between independent resources** (a user on a team) are their own topic: [Resource Relationships](/docs/api-design/resource-relationships).

## Lookup Lists

Enum-like values that clients need at runtime (statuses, tiers, categories) are ordinary flat collections:

```http
GET /comment-statuses
GET /subscription-tiers
```

Don't nest them under a resource (`/comments/statuses` collides with `/comments/{commentId}` and implies a nonexistent parent), and don't group them under `/enums/`: that names endpoints by implementation, and once a "tier" gains a price and description, it isn't an enum.

## Actions

Operations like approving, cancelling or refunding aren't field updates. Model them as a sub-resource recording the action, and `POST` to it:

```http
POST /invoices/{invoiceId}/approvals
POST /payments/{paymentId}/refunds
```

The noun is the record the action creates, with its own ID, timestamps and history. A bare verb (`POST /invoices/{id}/approve`) is the exception, for when nothing is worth recording.

## Documentation Placeholders

In docs and OpenAPI, write path parameters as the resource name plus `Id`: `{orderId}`, `{userId}`. The value is always the resource's opaque ID.

## References

**Specifications**

- [RFC 3986: URI Generic Syntax](https://datatracker.ietf.org/doc/html/rfc3986), what a path segment can contain, and case sensitivity
- [RFC 9110: HTTP Semantics](https://datatracker.ietf.org/doc/html/rfc9110), `Accept` for representations instead of extensions

**In practice**

- [Google AIP-122: Resource names](https://google.aip.dev/122), collection identifiers and parent-child naming
- [Google AIP-136: Custom methods](https://google.aip.dev/136), operations that don't map to a standard method
- [Microsoft Azure REST API Guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md), URL structure and casing rules at scale
- [Zalando RESTful API Guidelines](https://opensource.zalando.com/restful-api-guidelines/), kebab-case paths, snake_case parameters and pluralized resource names
