+++
title = "Service Boundaries"
description = "Where to draw lines in a system: start with a modular monolith, split only for a reason, give every piece of data one owner, and never share a database."
category = "Architecture"
order = 401
tags = ["architecture", "microservices", "monolith", "design"]
aliases = ["service-boundaries"]
+++

Most architecture pain comes from boundaries drawn in the wrong place, not from the technology on either side. A boundary is a promise: this side owns this data and behavior, and everyone else goes through its interface. Drawn well, teams work independently; drawn badly, every change needs three teams in a meeting, which is worse than no boundary.

## Start With a Modular Monolith

One deployable, many modules. Each module has:

- **Its own directory and public interface.** Other modules call its exported functions, never its internals.
- **Its own tables.** Other modules don't join against them or write to them.
- **No circular dependencies,** enforced in CI with a dependency linter. Boundaries kept by good intentions erode one convenient import at a time.

You get most of what services promise (clear ownership, code you can reason about in isolation) without their costs: failing network calls, distributed transactions you can't have, partial outages, and contracts that need versioning. Because the boundaries are already real, extracting a module later is a deployment change, not a rewrite, and the service stays in the [same repository](/docs/development/repositories#a-monorepo-by-default).

Starting with services gets the order backwards: early on you don't know the domain's seams, and moving a boundary is a refactor inside a monolith but a migration between services. Fowler's [MonolithFirst](https://martinfowler.com/bliki/MonolithFirst.html) agrees: almost every successful microservice system he saw started as a monolith that got too big.

## When to Split

Extract a service for a concrete reason, not because a module got big:

| Reason | Example |
| ------ | ------- |
| Different scaling profile | Webhook delivery bursts 50x at month end; the API shouldn't scale with it |
| Different reliability or compliance needs | The card vault, kept separate so the rest stays out of [PCI scope](/docs/security/sensitive-data) |
| Different deploy cadence | A team blocked weekly by another team's release |
| Different runtime | A model served from Python next to a Go API |
| Team ownership | A team big enough to own it end to end, including [on-call](/docs/operations/on-call) |

"It would be cleaner" isn't on the list. Every split adds a network boundary, a new way to fail. If none of these reasons apply, the module stays in.

### The Distributed Monolith

The worst outcome is services that must deploy together, share a database, or call each other synchronously on every request: a monolith plus network latency and partial failure, without the independence. If two services always change together, they're one service with a misplaced boundary: merge them, or move the line.

## Every Piece of Data Has One Owner

- **One service writes a table.** Others read through its API or consume its [events](/docs/architecture/events).
- **No shared databases.** A table read by two services is an unversioned contract: the owner renames a column and the other service breaks in production. If two services write the same rows, neither can guarantee anything about them.
- **Copies are fine, if labeled.** A service can keep a local, read-only projection of another's data, fed by events: a cache with known staleness, never the source of truth.
- **Reference by ID.** Store the other service's ID (`customer_id`), not a copy of its fields, unless you need the value as of a moment. An invoice keeps the billing address it was issued to, even if the customer moves.

## Synchronous vs Asynchronous

| Use | When |
| --- | ---- |
| Synchronous (HTTP, gRPC) | The caller needs the answer to continue, and a user is waiting |
| Asynchronous ([events](/docs/architecture/events), queues) | Something happened, and others may care now or later |

- **Prefer async between services.** A synchronous call couples availability. A request through five chained services at 99.9% each succeeds about 99.5% of the time, roughly three and a half hours of failure a month instead of 43 minutes. An event in a broker waits for a consumer that's down; a synchronous call just fails.
- **Every sync call has a timeout and a fallback.** Without a timeout, a slow dependency exhausts threads and cascades into an outage. See [Retries & Timeouts](/docs/architecture/retries-and-timeouts).
- **No distributed transactions.** Two-phase commit across services couples their availability and locks. Model a cross-service workflow as local transactions with compensating actions (a saga), and make every step [idempotent](/docs/requests/idempotency) so retries are safe.

## Boundaries Follow Teams

Systems mirror the communication structure of the organization that builds them ([Conway's law](https://www.melconway.com/Home/Committees_Paper.html)), so one team owns each service end to end: code, data, alerts and on-call. Draw boundaries where conversation is rare; if two teams coordinate on every change, they're on the wrong sides of the line. [Team Structure](/docs/leadership/team-structure) covers the organizational side.

## Contracts

Every boundary has an explicit contract, versioned like a public API even when internal; internal consumers break just as hard and are usually less able to pin an old version. HTTP APIs follow [Versioning & Deprecation](/docs/api-design/versioning), events get schemas with the same compatibility rules ([Events & Async Messaging](/docs/architecture/events)), and contract tests run in CI on both sides ([Testing Strategy](/docs/quality/testing)).

Splitting or merging a service is a decision you'll live with for years, so it starts with a [design doc](/docs/technical-decisions/design-docs).

## References

**In practice**

- [Martin Fowler: MonolithFirst](https://martinfowler.com/bliki/MonolithFirst.html), why successful service architectures usually start as monoliths
- [Martin Fowler & James Lewis: Microservices](https://martinfowler.com/articles/microservices.html), the trade-offs of splitting into services
- [Martin Fowler: Bounded Context](https://martinfowler.com/bliki/BoundedContext.html), drawing boundaries around a domain model
- [microservices.io: Database per Service](https://microservices.io/patterns/data/database-per-service.html), one owner per piece of data, no shared databases
- [Melvin Conway: How Do Committees Invent?](https://www.melconway.com/Home/Committees_Paper.html), the original statement of Conway's law
- [Team Topologies: Key Concepts](https://teamtopologies.com/key-concepts), aligning service ownership with teams
