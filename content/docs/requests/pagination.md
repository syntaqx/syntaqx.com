+++
title = "Pagination"
description = "Cursor pagination by default, page numbers only for small stable lists, metadata in the Link header, and why offsets break on data that keeps changing."
category = "Requests & Responses"
order = 354
tags = ["api", "pagination", "standards"]
aliases = ["pagination"]
+++

Any list that can grow is paged. The questions are how a client asks for the next page, where navigation lives, and what happens when rows change mid-walk. Most pagination bugs come from the last.

## Navigation Lives in the Link Header

A list response body is a bare array, with [no envelope](/docs/requests/json-conventions) to hold a cursor. Navigation lives in the `Link` header, which every HTTP library already parses:

```http
HTTP/1.1 200 OK
Link: <https://api.example.com/payments?cursor=eyJpZCI6IjEyMyJ9&limit=25>; rel="next"
```

Clients follow `rel="next"` as-is and never build page URLs, so the server can change the scheme without breaking anyone.

| Rel | Meaning |
| --- | ------- |
| `next` | The next page. Omitted on the last page, which is how a client knows it's done |
| `prev` | The previous page. Omitted on the first |
| `first`, `last` | Only where they're cheap and meaningful (page-based lists) |

Every link carries the request's filters, sort and limit ([Filtering & Sorting](/docs/requests/filtering-and-sorting)), so following `next` never silently changes the result set.

## Cursors by Default

The client passes an opaque `cursor` from the previous response and gets the items after it:

```http
GET /payments?limit=25
GET /payments?cursor=eyJpZCI6IjEyMyJ9&limit=25
```

### Why Not Offsets?

`?page=3&per_page=25` becomes `OFFSET 50 LIMIT 25`, and offsets have two problems that grow with the data:

- **Rows shift under the reader.** A new payment arriving while a client is on page 2 moves everything down one, so page 3 starts with an item already seen; deletes skip one. For an export or sync job, that's a duplicate or a silent gap.
- **Deep pages get slow.** To return rows 100,000 to 100,025, the database reads and discards the first 100,000. Page 1 is fast; page 4,000 times out.

A cursor encodes *where you are* (the sort values and `id` of the last item) instead of *how many to skip*. The next query is `WHERE (created_at, id) < (…) ORDER BY created_at DESC, id DESC LIMIT 25`, which an index answers equally fast on any page, and inserts elsewhere don't move the reader. The `id` tiebreaker matters: without it, items sharing a `created_at` can be skipped or repeated at a page boundary.

![Dimensional drawing of two ways to fetch page 2 of a list sorted newest first, with an illustrative limit of 3. Page 1 returns i9, i8 and i7, and the cursor marks i7. Then i10 arrives at the top. The offset walk skips three rows and returns i7, i6 and i5, repeating i7; the cursor walk returns the three rows after i7, which are i6, i5 and i4, with nothing repeated or skipped.](/diagrams/pb-requests-cursor-walk.svg "An offset counts from the top, so a new row shifts every page; a cursor remembers the last row, so it doesn't.")

The cost: a cursor can't jump to page 40 or count pages. For APIs that's the right trade, because machine clients walk lists front to back, and correctness under change beats random access.

### Cursors Are Opaque

The example cursor is base64-encoded JSON, but clients treat it as opaque: never decode, build, or store it long term. The server can then change what's inside (add a sort key, switch the index) without a breaking change. The server validates every cursor; one that's malformed, expired, or used with different filters than it was issued for returns `422` with the standard [error format](/docs/requests/error-responses).

## Page Numbers for Small, Stable Lists

Page-based pagination still fits a person browsing a small, rarely changing list who wants to jump to page 5 or see "page 2 of 7":

```http
GET /plans?page=2&per_page=25
```

```http
HTTP/1.1 200 OK
Link: <https://api.example.com/plans?page=1&per_page=25>; rel="prev", <https://api.example.com/plans?page=3&per_page=25>; rel="next", <https://api.example.com/plans?page=7&per_page=25>; rel="last"
```

If the list can grow without bound, or a client will walk all of it, use a cursor.

## Limits

| Parameter | Default | Maximum |
| --------- | ------- | ------- |
| `limit` (cursor) | `25` | `100` |
| `per_page` (page-based) | `25` | `100` |

- **A ceiling on every list.** Without one, a single `?limit=1000000` is a denial of service against your own database. 100 keeps responses fast and a full walk at ten requests per thousand items.
- **Over the maximum is a `422`, not a silent clamp.** A client that asked for 500 and quietly got 100 will believe it has everything.
- **No total count by default.** `COUNT(*)` over a large, filtered table can cost more than the page, and it's stale by the time the client reads it. Endpoints where a total is cheap and useful can document one.

## References

**Specifications**

- [RFC 8288: Web Linking](https://datatracker.ietf.org/doc/html/rfc8288), the `Link` header and its `rel` types
- [RFC 9110: HTTP Semantics](https://datatracker.ietf.org/doc/html/rfc9110), the `422` status code

**Reference**

- [MDN: Link](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Link), the header as clients see it
- [MDN: 422 Unprocessable Content](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/422), rejecting bad pagination input

**In practice**

- [GitHub Docs: Using pagination in the REST API](https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api), navigation through the `Link` header, and a 100-item `per_page` maximum on most endpoints
- [Stripe: Pagination](https://docs.stripe.com/api/pagination), cursor pagination anchored on object IDs
- [Google AIP-158: Pagination](https://google.aip.dev/158), opaque page tokens that clients must not parse
- [Use The Index, Luke: Paging Through Results](https://use-the-index-luke.com/sql/partial-results/fetch-next-page), why offsets get slower with depth and how keyset pagination avoids it
