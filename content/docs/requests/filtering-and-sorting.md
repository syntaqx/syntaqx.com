+++
title = "Filtering & Sorting"
description = "Query parameter conventions for filtering and sorting collections: field filters, range operators, sort=-created_at, allowlists, and when to use QUERY."
category = "Requests & Responses"
order = 355
tags = ["api", "filtering", "sorting", "standards"]
aliases = ["filtering-and-sorting"]
+++

Once a list is [paginated](/docs/requests/pagination), clients need to narrow and order it. The syntax is deliberately small: most real filters are a few equality checks and a date range, and plain `key=value` pairs cover those in every HTTP client, cache, log line and address bar. Anything bigger moves to [HTTP QUERY](/docs/requests/http-query) rather than growing a filter language inside the URL.

## Filtering

A filter is a query parameter named after the field it filters:

```http
GET /payments?status=captured&currency=USD
```

- **Multiple parameters are AND.** `status=captured&currency=USD` matches both.
- **Comma-separated values are OR** within one field: `status=captured,settled`, without repeating the parameter. It only works for values that can't contain commas (enums, IDs), which is every filterable field here; free text goes through `q`.
- **Values use the field's JSON format:** [RFC 3339](https://datatracker.ietf.org/doc/html/rfc3339) for times ([Time](/docs/fundamentals/time)), minor units for amounts ([Money](/docs/money/amounts)), lowercase strings for enums ([JSON Field Conventions](/docs/requests/json-conventions)).

### Ranges

Range filters put an operator suffix on the field name, so each stays a plain `key=value`; bracket syntaxes like `created[gt]=` need custom parsing everywhere, and frameworks parse brackets differently. For a field with a type suffix ([JSON Field Conventions](/docs/requests/json-conventions#types)), the operator replaces it: `created_at` becomes `created_after`, `published_on` becomes `published_before`. Other fields just take the operator: `amount_gte`. The same names are the keys of a [QUERY](/docs/requests/http-query) body.

| Suffix | Meaning | Example |
| ------ | ------- | ------- |
| `_after` | Strictly after | `created_after=2026-10-01T00:00:00Z` |
| `_before` | Strictly before | `created_before=2026-11-01T00:00:00Z` |
| `_gte` | Greater than or equal | `amount_gte=1000` |
| `_lte` | Less than or equal | `amount_lte=5000` |

Strict and inclusive forms both exist because they answer different questions:

- **Time windows pair an inclusive start with an exclusive end:** `created_gte=2026-10-01T00:00:00Z&created_before=2026-11-01T00:00:00Z` is exactly October. Consecutive windows line up, so a payment at exactly midnight lands in one month, never both and never neither.
- **`_after` is for "since":** `created_after=` a timestamp fetches only what came later. To walk a whole list without gaps, prefer a [cursor](/docs/requests/pagination): two items can share a timestamp, and a cursor breaks the tie by `id`.
- **Amounts usually use inclusive bounds** (`amount_gte`, `amount_lte`), because "at least $10" is how people state thresholds.

### Allowlisted Fields

Only documented fields can be filtered. Anything else returns `422` with the standard [error format](/docs/requests/error-responses):

```json
{
  "message": "The given data was invalid.",
  "errors": {
    "nickname": ["This field can't be filtered."]
  }
}
```

Allowlisting does two jobs. **Performance:** every filterable field has an index, so no filter combination becomes a full table scan. **Security:** filtering on a field leaks information about it even when the field is never returned. If `?ssn_last4=1234` were allowed, a client could learn a hidden value one guess at a time by watching which filters return results.

## Sorting

One `sort` parameter: a comma-separated list of fields, applied left to right, with a leading `-` for descending. It reads naturally (`-created_at` is "newest first"), avoids a separate direction parameter that can drift out of step, and is the JSON:API convention many developers already know:

```http
GET /payments?sort=-created_at
GET /payments?sort=status,-amount
```

- **The default is `-created_at`,** newest first, unless the resource documents otherwise. Most list views want recent items, and a documented default means two clients that don't pass `sort` see the same order.
- **Sortable fields are allowlisted** and indexed, like filters. Sorting by a name follows the locale's [collation](/docs/fundamentals/text-and-unicode#collation-and-sorting), not byte order.
- **`id` is always the final tiebreaker,** so the order is stable when values repeat. With [UUID v7](/docs/fundamentals/identifier-conventions), sorting by `id` is sorting by creation time.

## Search

Free-text search is its own parameter, `q`, not a filter:

```http
GET /customers?q=alice
```

Search is fuzzy, ranked and often backed by [a separate index](/docs/building-blocks/search). Keeping it separate means a filter always means an exact match; what `q` matches is documented per endpoint.

## With Pagination

Filters and sort are part of the result set's identity. The `Link` header in [Pagination](/docs/requests/pagination) carries them on every `next` and `prev` URL, and a cursor is only valid with the filters and sort that produced it. Changing either starts over at the first page.

## When to Switch to QUERY

Query parameters stop working well when:

- The filter is a tree (`(a AND b) OR c`), not a flat list.
- The values are long enough to approach URL length limits.
- The values are sensitive and shouldn't land in access logs.

Then don't invent a query-string filter language; each one becomes a custom parser with its own escaping bugs. Accept a structured body with [HTTP QUERY](/docs/requests/http-query), which stays safe and cacheable like `GET` and uses the same field names and operators.

## References

**Specifications**

- [RFC 3986: Uniform Resource Identifier (URI): Generic Syntax](https://datatracker.ietf.org/doc/html/rfc3986), the query component filters live in
- [RFC 3339: Date and Time on the Internet: Timestamps](https://datatracker.ietf.org/doc/html/rfc3339), the format for time filters

**Reference**

- [MDN: 422 Unprocessable Content](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/422), rejecting filters on fields that aren't allowlisted

**In practice**

- [JSON:API: Sorting](https://jsonapi.org/format/#fetching-sorting), the `sort=-field` convention
- [Google AIP-132: Standard methods: List](https://google.aip.dev/132), filtering and ordering on list methods
- [Google AIP-160: Filtering](https://google.aip.dev/160), a full filter language, and why it belongs outside the query string
- [Stripe: Search](https://docs.stripe.com/search), a dedicated search syntax kept separate from list filters
- [Zalando: RESTful API Guidelines](https://opensource.zalando.com/restful-api-guidelines/), query parameter and sorting conventions
