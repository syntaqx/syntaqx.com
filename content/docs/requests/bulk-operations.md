+++
title = "Bulk Operations"
description = "Batch endpoints that create, update and delete many resources in one call: per-item results, partial failure, crash-safe retries and limits."
category = "Requests & Responses"
order = 360
tags = ["api", "bulk", "batch", "design"]
aliases = ["bulk-operations"]
+++

A thousand single requests is slow for the client and noisy for the server: a thousand round trips, a thousand auth checks, a thousand log lines. A batch endpoint does the same work in one round trip. The hard part isn't the batching, it's the reporting: when 98 items succeed and 2 fail, the client has to know exactly which 2, and why, without guessing. And when the server dies halfway, a retry has to finish the job without doing the first half twice.

My rule: a batch is many single requests sharing one round trip. Every item gets the same validation, the same status code, the same events and the same rate-limit cost it would get alone. Nothing about an item changes because it arrived in a batch.

## Shape

Each collection that needs bulk writes gets one `batch` resource. A `POST` to it carries up to three arrays, `create`, `update` and `delete`, and the response mirrors them with one result per item, in the same order:

```http
POST /customers/batch
Idempotency-Key: f47ac10b-58cc-4372-a567-0e02b2c3d479
Content-Type: application/json

{
  "create": [
    { "email": "alice@example.com", "name": "Alice" },
    { "email": "not-an-email", "name": "Bob" }
  ],
  "update": [
    { "id": "01932c6c-7616-7590-a8db-cb4b0e4d1c8a", "name": "Carol Smith", "if_match": "\"a3f1c9\"" }
  ],
  "delete": ["0194a7f3-2b11-7e80-9c3d-4e8f1a2b5c70"]
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "create": [
    {
      "status": 201,
      "customer": {
        "id": "0195b2e0-41c7-7d12-8a6e-1f3c9d0b7e24",
        "email": "alice@example.com",
        "name": "Alice"
      }
    },
    {
      "status": 422,
      "error": {
        "message": "The given data was invalid.",
        "errors": { "email": ["The email must be a valid email address."] }
      }
    }
  ],
  "update": [
    {
      "status": 412,
      "error": { "message": "The customer was changed since you read it." }
    }
  ],
  "delete": [{ "status": 204 }]
}
```

- **Each item behaves like its single request.** A create is a `POST /customers` body, an update is a `PATCH /customers/{customerId}` body ([merge patch](/docs/requests/json-conventions)) plus its `id`, a delete is an ID. Each runs through the same code path as the single endpoint, so the rules can't drift apart.
- **Each result has its own `status`,** the code the single request would get, so a client reuses its single-request handling item by item. Successes carry the resource under its own name, never a `data` wrapper; failures carry the standard [error format](/docs/requests/error-responses).
- **Order matches the request,** so `update[n]` in the response is about `update[n]` in the request. No IDs to match, which matters most for creates, whose IDs don't exist until the response.
- **Omitted arrays are omitted in the response.** A batch that only creates sends `{ "create": [...] }` and gets `{ "create": [...] }` back.
- **Updates carry their own precondition.** `if_match` is the per-item form of the [If-Match](/docs/requests/caching#optimistic-concurrency-if-match) header; a stale one fails that item with `412` and leaves the rest alone. There's no batch-level `If-Match`, because there's no single representation for it to match.

The body is an object rather than a bare array, which [JSON Field Conventions](/docs/requests/json-conventions) would otherwise prefer for lists: the keys aren't a wrapper around a payload, they're the operations. They're also why deletes fit at all. A `DELETE` can't carry the list of IDs, because content in a `DELETE` request "has no generally defined semantics" and some intermediaries reject it ([RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3.5)). WooCommerce's REST API has the same shape: `POST /products/batch` with `create`, `update` and `delete` arrays, deletes as IDs, and a response keyed the same way.

### Why `/batch`

`batch` is a reserved word in every collection's URL space, and it's safe there for three reasons. Only `POST` is defined on it, and nothing else in the API is a `POST` to `/customers/{customerId}`, so method and path never mean two things. IDs are opaque UUIDs ([Naming Conventions](/docs/api-design/naming-conventions#documentation-placeholders)), so no customer can be called `batch`. And routers match a fixed segment before a parameter. A `GET /customers/batch` falls through to the single-customer route and gets an ordinary `404`. (This is where it differs from `/comments/statuses`, which [Naming Conventions](/docs/api-design/naming-conventions#lookup-lists) rules out: that one would be a `GET`, and it collides with `GET /comments/{commentId}`.)

Two alternatives look more obviously "not an ID", and both cost more than they buy:

- **`$batch`**, from Microsoft Graph. A `$` in a URL gets expanded by the shell: `curl https://api.example.com/customers/$batch` in bash or PowerShell silently posts to `/customers/`, the plain create endpoint. A copy-pasted command shouldn't change meaning. It's also a different design: Graph's `$batch` sits at the API root and wraps up to 20 arbitrary requests, each with its own method and URL. That's a transport envelope, not a bulk write on one collection.
- **`:batchCreate`**, Google's custom-method syntax (AIP-136). It reads well, but `:` is the path-parameter marker in Express, Gin and httprouter, so the route has to be escaped or special-cased in exactly the frameworks people reach for first.

## Partial Failure

Items are **independent**: each one succeeds or fails on its own, and the batch returns `200` as long as it was processed. The HTTP status describes the batch; the per-item `status` describes each item.

Why `200` when some items failed? Because the batch did what it promised: it processed every item and reported on each. A `4xx` for a partly successful batch tells retry logic and monitoring that nothing happened, and a client that retries the whole batch creates the successes twice. WebDAV's `207 Multi-Status` exists for this, but brings an XML body format most HTTP clients don't implement. Graph makes the same call: its batch returns `200` when the batch parses, and says plainly that this doesn't mean the requests inside succeeded.

| Situation | Response |
| --------- | -------- |
| Batch processed, any mix of item results | `200` with per-item results |
| Batch malformed (not an object, too many items, duplicate targets) | `400` or `422`, nothing processed |
| Batch rejected before processing (auth, rate limit) | `401`, `403` or `429`, nothing processed |

Google's API guidelines go the other way: a synchronous batch create, update or delete must be atomic, all or nothing, and only long-running batches may allow partial success (AIP-233 to AIP-235). That keeps the response simple, but it makes one bad email address reject the 99 good customers next to it, and the client has to find the bad one and resend everything. Bulk writes are mostly syncs and imports of unrelated records, where that's the wrong trade.

Where items genuinely must succeed or fail together, the operation isn't a batch: it's a resource of its own. Moving money between accounts is a [ledger transaction](/docs/money/payment-states) with its entries inside it; an order is created with its lines. One invalid part fails the whole request with `422`, and nothing is written. So `/batch` is always independent, atomicity always has a name in the domain, and no endpoint switches between the two with a flag. A flag like that is the worst of both: the client that forgets it gets partial writes where it expected all-or-nothing, a bug that shows up as an unbalanced ledger, not an error.

## Inside a Batch

- **Items can't refer to each other.** There are no temporary IDs and no "create this, then update it" within one batch. Graph supports dependencies between requests (`dependsOn`, with `424 Failed Dependency` when a prerequisite fails); that turns the batch into a small workflow engine with ordering, partial chains and failure propagation to document. Work with dependencies belongs in a domain resource or in two batches.
- **Each target appears once.** The same ID twice, or in both `update` and `delete`, rejects the whole batch with `422` before anything runs. There's no sensible answer to "update it and delete it" in one request, and guessing one is worse than refusing.
- **Processing order is fixed:** creates, then updates, then deletes, each array in order. That makes conflicts deterministic. Two creates with the same unique email get `201` and `409` in the order sent, every time, instead of depending on which worker won a race.

## Reads

There's no batch read. Fetching many records by ID is a filter on the collection, using the comma-separated values [Filtering & Sorting](/docs/requests/filtering-and-sorting) already defines:

```http
GET /customers?id=01932c6c-7616-7590-a8db-cb4b0e4d1c8a,0194a7f3-2b11-7e80-9c3d-4e8f1a2b5c70
```

It's cacheable, it pages like every other list, and an ID that doesn't exist (or that the caller can't see) is simply absent from the result instead of a per-item `404`. The page size ceiling of 100 caps it the same way the batch limit caps writes.

## Limits

- **At most 100 items per batch,** counted across all three arrays. A ceiling bounds what one request can cost: body size, memory, lock time, and the client's wait. 100 finishes in a normal request's time, cuts round trips by two orders of magnitude, and matches the [page size ceiling](/docs/requests/pagination), so a client can fetch a page, change it, and write it back in one batch. WooCommerce caps its batches at 100 objects by default too. Bigger inputs go to an async import.
- **A batch counts as one request per item** against [rate limits](/docs/requests/rate-limiting). Batching saves round trips, not quota; otherwise it's a way to do 100 times the work under the same limit. A batch that doesn't fit in the remaining quota is rejected whole with `429`, never half-processed.
- **The whole batch is validated for shape before any work starts:** array sizes, duplicate targets, required fields. A malformed batch fails in milliseconds instead of halfway through. Checks that need the database (a unique email, a stale `if_match`) happen per item, as they would for single requests.

## Idempotency

The whole batch takes one [Idempotency-Key](/docs/requests/idempotency). A retry gets the stored per-item results back, so successful items aren't created twice and failed ones aren't silently retried. To retry only the failures, the client sends a new batch, with a new key, containing just those items.

The part that's easy to get wrong is a crash in the middle. If the server stores one result for the whole batch at the end, a crash after item 40 leaves 40 written records and no stored response; the retry runs all 100 again and creates 40 duplicates. So each item commits **together with its own stored result**, keyed by the idempotency key, the operation and the index:

```go tab="Go"
func (s *Server) runItem(ctx context.Context, key string, i int, item CustomerInput) (ItemResult, error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return ItemResult{}, err
	}
	defer tx.Rollback() // no-op once committed

	if done, ok, err := storedResult(ctx, tx, key, "create", i); ok || err != nil {
		return done, err // finished before a crash: replay it
	}
	result, err := s.createCustomer(ctx, tx, item) // the same code as POST /customers
	if err != nil {
		return ItemResult{}, err
	}
	if err := storeResult(ctx, tx, key, "create", i, result); err != nil {
		return ItemResult{}, err
	}
	return result, tx.Commit() // the item and its result land together
}

func (s *Server) runCreates(ctx context.Context, key string, items []CustomerInput) []ItemResult {
	results := make([]ItemResult, len(items))
	for i, item := range items {
		result, err := s.runItem(ctx, key, i, item)
		if err != nil {
			result = internalError(err) // rolled back: nothing happened, a retry runs it again
		}
		results[i] = result
	}
	return results
}
```

```rust tab="Rust"
async fn run_item(db: &PgPool, key: &str, i: usize, item: &CustomerInput) -> Result<ItemResult, Error> {
    let mut tx = db.begin().await?; // rolls back on drop unless committed

    if let Some(done) = stored_result(&mut tx, key, "create", i).await? {
        return Ok(done); // finished before a crash: replay it
    }
    let result = create_customer(&mut tx, item).await?; // the same code as POST /customers
    store_result(&mut tx, key, "create", i, &result).await?;
    tx.commit().await?; // the item and its result land together
    Ok(result)
}

async fn run_creates(db: &PgPool, key: &str, items: &[CustomerInput]) -> Vec<ItemResult> {
    let mut results = Vec::with_capacity(items.len());
    for (i, item) in items.iter().enumerate() {
        // rolled back: nothing happened, a retry runs it again
        results.push(run_item(db, key, i, item).await.unwrap_or_else(internal_error));
    }
    results
}
```

A retry after a crash then replays the items that finished and runs only the rest. The batch-level key still goes `in_progress` first, as on any endpoint; give it a lease, so that once the crashed attempt's lease expires, the next retry takes the key over instead of getting `409` forever.

This is also where a batch can be more forgiving than a single request. The idempotency rules store even a `500`, because a single request's `500` means the outcome is unknown. A batch item that fails inside its transaction rolled back, so its outcome is known: nothing happened. Its `500` isn't stored, and a retry with the same key runs it again. An item with a side effect outside the database (a card charge, an email) doesn't get that shortcut; it follows the `in_progress` pattern of the single endpoint.

## Side Effects

Each item emits exactly what its single request would: one `customer.created` [webhook](/docs/api-design/webhooks) per created customer, one audit entry per change. Never a single `customers.batch_completed` event instead. Consumers already handle the per-resource events, and a second event shape that only appears for bulk writes is one they'll forget to handle, silently missing every record that arrived by batch.

The batch is still worth seeing as a unit in operations: log it once with its size and a count per item status, and alert on the per-item failure rate, not on the batch status. A batch endpoint that answers `200` to every call while half its items fail looks perfectly healthy from the HTTP metrics alone.

## Clients

- **Chunk at the limit.** An SDK takes any number of items and sends batches of 100, one at a time, each with its own idempotency key ([SDK Design](/docs/api-design/sdk-design)).
- **Retry the batch only for batch-level failures:** a network error, a `5xx` on the batch, a `409` while the key is in progress. Same key, so nothing runs twice.
- **Resend items only by status.** Items with a `5xx` can go into a new batch with a new key. Items with a `4xx` need a fix, not a retry; resending a `422` unchanged gets the same `422`.

## When to Go Async

If a batch can't reliably finish in a few seconds, make it a [long-running operation](/docs/requests/long-running-operations): return `202 Accepted` with an operation to poll, and put the per-item results at the operation's `result_url` when it's done, in exactly the shape the synchronous response would have had. [Imports](/docs/building-blocks/imports-and-exports) of thousands of rows always go this way.

## References

**Specifications**

- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html), the status codes each item result reuses, and [section 9.3.5](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3.5) on content in a `DELETE` request
- [RFC 4918: WebDAV, 207 Multi-Status](https://datatracker.ietf.org/doc/html/rfc4918#section-11.1), the multi-status alternative and why it isn't used here

**Reference**

- [MDN: 422 Unprocessable Content](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/422), item-level validation failures

**In practice**

- [WooCommerce REST API: Batch update products](https://woocommerce.github.io/woocommerce-rest-api-docs/#batch-update-products), `POST /products/batch` with `create`, `update` and `delete` arrays, deletes by ID, and a default limit of 100 objects
- [Microsoft Graph: Combine multiple requests in one HTTP call](https://learn.microsoft.com/en-us/graph/json-batching), `$batch` at the API root, 20 requests per batch, `dependsOn` and `424`, and a `200` that doesn't mean the requests succeeded
- [Google AIP-136: Custom methods](https://google.aip.dev/136), the `:verb` URL syntax
- [Google AIP-231: Batch methods: Get](https://google.aip.dev/231), batch reads as a method rather than a filter
- [Google AIP-233: Batch methods: Create](https://google.aip.dev/233), atomic when synchronous, partial success allowed only when asynchronous
- [Google AIP-234: Batch methods: Update](https://google.aip.dev/234), the same atomicity rule for updates
- [Google AIP-235: Batch methods: Delete](https://google.aip.dev/235), `POST` rather than `DELETE`, IDs in the body
- [Stripe: API Reference](https://docs.stripe.com/api), the counterpoint: one object per request, no bulk updates
