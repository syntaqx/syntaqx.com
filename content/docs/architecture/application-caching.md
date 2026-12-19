+++
title = "Application Caching"
description = "When a cache earns its place, the patterns for filling and invalidating one, surviving stampedes and cold starts, and what a cache must never be trusted with."
category = "Architecture"
order = 405
tags = ["architecture", "caching", "performance", "redis"]
+++

A cache trades correctness for speed: it answers from a copy that may be out of date. The trade is good often enough that every system has caches, and bad often enough that "cache invalidation" is half of the industry's oldest joke ([Two Hard Things](https://martinfowler.com/bliki/TwoHardThings.html)). The discipline is deciding how stale each piece of data may be, and keeping the system working when the cache is empty. This page covers in-application caches (in-process memory, Redis); browsers and CDNs are in [Caching & Conditional Requests](/docs/requests/caching).

## Measure Before You Cache

A cache is a second copy of your data with its own consistency rules, failure modes and memory bill. Add one when a measurement says a specific read is too slow or expensive, and fix the source first: a missing index, an N+1 query or a chatty API call ([Database Performance](/docs/database/performance)) is usually the real problem, and caching hides it. The best candidates are hot, expensive and staleness-tolerant: a pricing table read on every request, a permissions lookup, a slow third-party call.

## Patterns

| Pattern | How it works | Good for |
| ------- | ------------ | -------- |
| **Cache-aside** | Read the cache; on a miss, read the source and fill the cache | The default. Simple, and holds only what's read |
| **Read-through** | The cache library loads from the source on a miss | Cache-aside with the loading logic in one place |
| **Write-through** | Writes go to the cache and the source together | Data read right after it's written |
| **Write-behind** | Writes go to the cache and reach the source later | Rarely worth it: a cache failure loses writes the source never saw |

Start with cache-aside. Write-behind makes the cache a database without a database's durability; almost nobody should make that trade for data they care about.

## Invalidation

Every cached value needs an answer to "how does this stop being wrong?"

- **TTL.** The entry expires after a fixed time. Self-healing: whatever other invalidation bugs exist, data is wrong for at most one TTL. Pick it from the business answer to "how stale is acceptable?", and always set one, even alongside other strategies.
- **Explicit invalidation.** The write path deletes the key after updating the source. Fresher, but every write path must remember, and the one that forgets serves stale data until the TTL saves you.
- **Versioned keys.** Put a version in the key (`pricing:v42`) and bump it on change; old entries are never read again and age out. No race between a delete and a concurrent refill, and a whole family of keys invalidates at once.

Delete on write; don't update. Writing the new value races with a concurrent reader refilling from an older read, and the older value can win. Delete and let the next read refill.

## Stampedes

A popular key expires and a thousand requests miss at once, hitting the source with exactly the load the cache was absorbing. Three defenses, usually combined:

- **Request coalescing.** One request per key recomputes; the rest wait for its result. In-process, a map of in-flight promises; across instances, a short lock on the key.
- **Jittered TTLs.** Keys filled together (after a deploy, a flush) expire together; random jitter on each TTL spreads them out.
- **Probabilistic early expiration.** Each reader refreshes before expiry with a probability that rises as expiry nears, so one request refreshes early instead of all at the deadline. Vattani, Chierichetti and Lowenstein's XFetch algorithm does this optimally ([Optimal Probabilistic Cache Stampede Prevention](https://www.vldb.org/pvldb/vol8/p886-vattani.pdf)).

### The Cold Cache

Worse is an empty cache: a new cluster, a flush, a failover. A system quietly dependent on a 95% hit rate can't serve normal traffic from the source alone, and falls over exactly while recovering. Amazon's Builders' Library calls this a cache becoming a critical dependency, and recommends treating it as one ([Caching challenges and strategies](https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies)):

- **Load test with the cache empty,** not just warm ([Load & Performance Testing](/docs/quality/load-testing)).
- **Serve stale data when the source is down** (a soft TTL triggers a refresh; a hard TTL finally drops the entry).
- **Warm caches gradually** after a deploy, or roll out new instances slowly.

## Negative Caching

"No such user" is a result too. Uncached, every request for a missing thing hits the source, and one client hammering a nonexistent ID can do more damage than all your real traffic. Cache misses with a shorter TTL than hits. Briefly caching a failing dependency's error does the same job and keeps your retries from deepening its outage.

## Keys

- **Include everything the value depends on.** Multi-tenant means the tenant: `invoice:123` instead of `tenant:abc:invoice:123` is a cross-tenant leak waiting for two tenants with the same ID ([Multi-Tenancy](/docs/architecture/multi-tenancy)). Likewise locale, API version and permissions when they change the value.
- **Namespace and version keys** (`app:pricing:v3:...`) so features can't collide and a format change doesn't read old entries.
- **Never put secrets or personal data in keys.** Keys show up in monitoring and logs.

## What the User Sees

Staleness is a product decision. A minute-old product description is invisible; a balance missing the payment the user just made is a support ticket. Read your own writes from the source, and cache aggressively only what isn't personal or time-sensitive.

## Never Cache

- **Authorization decisions** without a short TTL and invalidation on role changes: a lingering revoked permission is a security hole.
- **Anything you can't rebuild from the source.** If losing it loses data, it isn't a cache.
- **Secrets and credentials,** except in the process that needs them.

## Layers

| Layer | Speed | Shared | Watch out for |
| ----- | ----- | ------ | ------------- |
| In-process memory | Fastest | No, per instance | Per-instance copies, so invalidation must reach all; serverless instances start cold |
| Redis or similar | A network hop | Yes | One more dependency, with its own outages |
| CDN and browser | Closest to the user | Yes | Only for HTTP responses, controlled by headers ([Caching & Conditional Requests](/docs/requests/caching)) |

Use the outermost layer that fits. A response a CDN caches never reaches your application.

## References

**Reference**

- [AWS: Caching strategies (ElastiCache)](https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/Strategies.html), lazy loading and write-through compared

**In practice**

- [Amazon Builders' Library: Caching challenges and strategies](https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies), caches as critical dependencies, coalescing, negative caching, soft and hard TTLs
- [Vattani, Chierichetti, Lowenstein: Optimal Probabilistic Cache Stampede Prevention (VLDB 2015)](https://www.vldb.org/pvldb/vol8/p886-vattani.pdf), the XFetch algorithm for early expiration
- [Martin Fowler: Two Hard Things](https://martinfowler.com/bliki/TwoHardThings.html), the origin of the cache invalidation joke
