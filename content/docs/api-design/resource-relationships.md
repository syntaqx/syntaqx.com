+++
title = "Relationships & Expansion"
nav_title = "Relationships"
description = "Links between resources as their own sub-resources (PUT to link, DELETE to unlink), and related objects as IDs unless the client asks to expand them."
category = "API Design"
order = 705
tags = ["api", "rest", "relationships", "expand", "design"]
aliases = ["resource-relationships", "requests/expanding-responses", "expanding-responses"]
+++

Resources point at others: a user collaborates on a project, an order has a customer. An API must decide how a client changes a relationship without touching what it connects, and how much of the graph each response carries. Get the first wrong and the API deletes Alice when someone meant to take her off a project; get the second wrong and clients make three extra requests per screen or download data they never read.

My answers: a relationship is a resource of its own, and related objects come back as IDs unless the client asks to expand them.

## Links Are Resources

Each resource has its own top-level URL ([Naming Conventions](/docs/api-design/naming-conventions)). The link between two (a user collaborating on a project) lives under the parent it's scoped to, addressed by both IDs:

```http
GET    /projects/{projectId}/collaborators
PUT    /projects/{projectId}/collaborators/{userId}
PATCH  /projects/{projectId}/collaborators/{userId}
DELETE /projects/{projectId}/collaborators/{userId}
```

The same verb means something different on each kind of URL, by design:

| Verb | On a resource | On a link |
| ---- | ------------- | --------- |
| `PUT` / `POST` | Creates the resource | Links two existing resources |
| `GET` (list) | All resources | Resources linked to this parent |
| `PATCH` | Changes the resource's fields | Changes the link's fields (role, permissions) |
| `DELETE` | Destroys the resource | Unlinks; both resources survive |

`DELETE /projects/{projectId}/collaborators/{userId}` takes Alice off the project. Her account is untouched.

## Link With PUT, Not POST

The two IDs name the link's URL before it exists, which is what `PUT` is for. It's also idempotent, which matters on retries: a retried `PUT` after a dropped connection is a no-op. A retried `POST` makes the server treat the second link as a duplicate or an error, so the client has to handle a `409` for something that succeeded. A sync job ensuring Alice is on the project is exactly a `PUT`.

```http
PUT /projects/01932c6c-7616-7590-a8db-cb4b0e4d1c8a/collaborators/0194a7f3-2b11-7e80-9c3d-4e8f1a2b5c70
Content-Type: application/json

{ "role": "editor" }
```

`201 Created` the first time, `200 OK` when the link already existed. `DELETE` unlinks idempotently the same way.

## Data on the Link

Facts that belong to neither side (Alice's role on this project, when she joined) live on the link:

```json
{
  "project_id": "01932c6c-7616-7590-a8db-cb4b0e4d1c8a",
  "user_id": "0194a7f3-2b11-7e80-9c3d-4e8f1a2b5c70",
  "role": "editor",
  "joined_at": "2026-04-10T09:15:00Z"
}
```

`PATCH` on the link changes the role. A link that accumulates many fields is a first-class resource (a membership) and deserves its own ID.

## One URL Per Resource

A nested list is useful: `GET /teams/{teamId}/members` is a filter that's hard to express otherwise. A nested detail route usually isn't: `GET /teams/{teamId}/members/{userId}` is a second URL for `/users/{userId}`, with two cache keys going stale independently, two places in the docs, and two response shapes drifting apart. Use the nested path for the link's own operations and data, and the resource's own URL for the resource.

Children with no life outside their parent (an order's line items) are plain nested resources, not links, created with `POST` because the server assigns their IDs.

Decide up front what deleting one side does to its links: deleting a project removes its collaborator links, deleting a user removes them from every project. Never leave a link to a user who no longer exists: enforce it with foreign keys (`ON DELETE CASCADE` on the link table), not application code a new path can skip.

## IDs by Default

In responses, related resources appear as `{relation}_id` fields:

```json
{
  "id": "49b2a928-c215-43fc-a022-9ac49143ab07",
  "amount": 3650,
  "currency": "USD",
  "customer_id": "c7e1b9a4-3204-41ed-a1eb-0242ac120002",
  "status": "completed"
}
```

The default response is small, fast and identical for everyone, so it caches well.

## Expanding on Request

When a screen also needs the customer, `expand` inlines it in the same request, under the relationship's name; the `_id` field stays:

```http
GET /orders/49b2a928-c215-43fc-a022-9ac49143ab07?expand[]=customer&expand[]=refunds
```

```json
{
  "id": "49b2a928-c215-43fc-a022-9ac49143ab07",
  "amount": 3650,
  "currency": "USD",
  "customer_id": "c7e1b9a4-3204-41ed-a1eb-0242ac120002",
  "customer": {
    "id": "c7e1b9a4-3204-41ed-a1eb-0242ac120002",
    "email": "jane@example.com",
    "name": "Jane Doe"
  },
  "refunds": [
    { "id": "01932c6c-7616-7590-a8db-cb4b0e4d1c8a", "amount": 1200, "status": "succeeded" }
  ],
  "status": "completed"
}
```

- **`expand[]=` is the canonical form.** `expand=customer` is accepted for one value, but server-generated links (like [Pagination](/docs/requests/pagination)'s `Link` headers) always use `expand[]=`.
- **Expansion only adds.** Code reading `customer_id` works with or without an expansion.
- **Nested expansion uses dots** (`expand[]=refunds.payment`), and on a list, expansions apply to each item.

Expansion lets the client decide how much work the server does, so it gets limits:

- **Only documented relationships expand.** Anything else is a `422` ([Error Responses](/docs/requests/error-responses)); an open-ended `expand` is an open-ended join.
- **Two levels deep at most.** Each level multiplies the work, 100 times on a list of 100 items.
- **Authorization applies to every expanded object.** Expanding `customer` on an order the caller can see must not reveal a customer they can't. Forgetting that check here is classic [broken object-level authorization](/docs/security/api-security); an expansion fails exactly as the direct request would.
- **Expensive relationships stay out.** Anything that calls a slow third party or scans a large table is its own endpoint.

The alternatives are worse. Always embedding makes every response pay for every relationship, and JSON:API-style side-loading needs an envelope, which [JSON Field Conventions](/docs/requests/json-conventions) rules out. Clients that need to choose every field want [GraphQL](/docs/api-design/graphql), not an ever-growing `expand`. Stripe popularized `expand`, and its long use there shows it holds up.

## Selecting Fields

Expansion adds; field selection trims. A `fields` parameter returns only the named fields, for when a client (a mobile list view, a sync job) needs three of a resource's forty:

```http
GET /orders?fields=id,status,amount,currency
```

- **`id` always comes back,** named or not, so the client can address what it got.
- **No `fields` means the full default representation.** Selection is opt-in, so adding it is non-breaking.
- **It composes with `expand`,** using the same dot paths (`fields=id,customer.email` with `expand[]=customer`).
- **Unknown fields are a `422`,** like an unknown expansion, so a typo doesn't silently return less.
- **Caches key on it.** Each distinct `fields` value is a different response, so random ordering fragments the cache; document a canonical order or sort server-side.

My default is neither views nor `fields` until a client measurably needs one. If the need is "list" versus "detail", a few named views are enough: Google's [AIP-157](https://google.aip.dev/157) treats partial responses as optional and prefers views like `BASIC` and `FULL` over arbitrary field masks, with the rule that a field is never removed from a view. `fields` is for when clients truly differ (JSON:API's sparse fieldsets do this per type, `fields[articles]=title,body`). Past that, it's the GraphQL case again.

## References

**Specifications**

- [RFC 9110: HTTP Semantics, PUT](https://datatracker.ietf.org/doc/html/rfc9110#name-put), creating or replacing a resource at a known URI

**Reference**

- [OWASP: API1:2023 Broken Object Level Authorization](https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/), why every expanded object needs its own authorization check

**In practice**

- [Google AIP-124: Resource association](https://google.aip.dev/124), modeling many-to-many relationships
- [Google AIP-157: Partial responses](https://google.aip.dev/157), views and field masks, and never removing a field from a view
- [JSON:API: Sparse fieldsets](https://jsonapi.org/format/#fetching-sparse-fieldsets), `fields[TYPE]` selection per resource type
- [Google AIP-122: Resource names](https://google.aip.dev/122), when a resource has a parent and when it stands alone
- [Stripe: Expanding Responses](https://docs.stripe.com/api/expanding_objects), the `expand[]` parameter, dot paths for nested expansion, and a depth limit
- [JSON:API: Inclusion of Related Resources](https://jsonapi.org/format/#fetching-includes), the side-loading alternative
- [Zalando RESTful API Guidelines](https://opensource.zalando.com/restful-api-guidelines/), limits on nesting depth and sub-resources
