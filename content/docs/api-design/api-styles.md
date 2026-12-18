+++
title = "Choosing an API Style"
description = "REST, GraphQL, gRPC and events: what each one optimizes for, what it costs, and how to pick by who the consumer is rather than by what's fashionable."
category = "API Design"
order = 306
tags = ["api", "rest", "graphql", "grpc", "architecture"]
+++

Ask who calls the API and what they need from the contract, not which style is best. A public API for thousands of strangers, a frontend your own team ships daily, and a service three hops deep in your backend have different problems, and each style answers one. Pick by consumer, not fashion, or you spend a year building around the style's weak spots.

## What Each One Optimizes For

| Style | Optimizes for | Pays for it with |
| ----- | ------------- | ---------------- |
| REST over HTTP | Strangers: anything that speaks HTTP can call it, cache it, retry it and debug it with `curl` | Several round trips to assemble a view; payload shape fixed by the server |
| GraphQL | One client composing many resources into exactly the shape a screen needs, in one request | HTTP caching, cost control and authorization all move into your server code |
| gRPC | Internal service-to-service calls: a typed contract, generated clients, streaming, deadlines | Browsers can't call it directly; harder to inspect; needs tooling at every layer |
| Events and webhooks | Telling others something happened, without them polling | Eventual consistency, ordering, duplicates and delivery become your problem |

## REST: The Default for Anyone You Don't Control

A public API's consumers are strangers with every language, framework and skill level, and what helps them most is what they already know: HTTP. Methods say whether a call is safe to retry, status codes say what happened, caching works in every proxy and browser, and anything that breaks reproduces with `curl`. The protocol gives you all of that for free ([REST & HTTP Verbs](/docs/fundamentals/rest-http-verbs), [Caching](/docs/requests/caching)).

The weaknesses are over-fetching and round trips: a screen needing a customer, their last five orders and each order's items can take several requests. The playbook stays on HTTP: [expansion](/docs/api-design/resource-relationships) inlines related resources on request, and [HTTP QUERY](/docs/requests/http-query) carries a structured query too big for a URL. That covers most of what people reach for GraphQL to solve, with caching and retries intact.

## GraphQL: When One Client Composes Many Resources

GraphQL suits a client that owns its data needs. A product frontend asks for exactly the fields a screen renders, across many types, in one request, and the schema lists everything that exists. When one team ships both client and API, that's a feature: no endpoint per screen, and the schema is the contract.

The costs land on the server. HTTP caching mostly goes away, because one endpoint no longer identifies a resource. The caller decides how expensive a query is, so depth and cost limits are mandatory. Resolvers make N+1 queries the default, authorization has to hold on every path through the graph, and a response can carry `data` and `errors` side by side, so status codes stop telling monitoring what happened. For a first-party client, an allowlist of the queries your app sends closes most of that, which is also why GraphQL fits strangers badly: you can't know their queries in advance. See [GraphQL in Depth](/docs/api-design/graphql).

## gRPC: Typed Calls Between Your Own Services

Inside a system, the consumer is another service you own, and it needs a contract both sides compile against, efficient calls at high volume, propagating timeouts, and streams. gRPC is built for that. Services are defined in Protocol Buffers, clients and servers are generated per language, calls run over HTTP/2, and every call can carry a deadline: when it passes, the call ends with `DEADLINE_EXCEEDED` on both sides instead of the server working for a client that gave up. It supports unary calls plus server, client and bidirectional streaming, which REST can only approximate.

Two caveats. "Protobuf is faster" holds for encoding size and parsing, but most services spend their time in the database and network, so measure before choosing gRPC for speed. And the contract stays safe only under protobuf's evolution rules: field numbers identify fields on the wire, so never reuse a deleted field's number, or an old client reads new data as the wrong field.

The costs are tooling and reach. Browsers can't speak native gRPC; gRPC-Web goes through a proxy such as Envoy. Every layer that inspects traffic must understand HTTP/2 and gRPC status codes, and `curl` won't help you debug. Fine between services you own and instrument; a barrier for anyone else.

## Events and Webhooks: Push, Not Pull

For "tell me when something happens", polling is wasteful and slow. Inside the system use [events](/docs/architecture/events); toward customers, [webhooks](/docs/api-design/webhooks). Both trade request-and-response simplicity for delivery guarantees you now own: duplicates, ordering, retries and replay. They complement a request API: a webhook says "payment captured", and the client fetches the payment over REST when it needs details.

## My Defaults

- **Public and partner APIs: REST**, with this playbook's conventions, plus expansion and QUERY for the cases that push people toward GraphQL.
- **Internal service-to-service: gRPC where it pays**: high call volume, streaming, many languages, or a fast-changing contract that benefits from generated clients. Otherwise plain internal REST is cheaper to operate.
- **GraphQL for a first-party client that composes many resources**, behind persisted queries, with cost limits and per-field authorization from day one.
- **Events and webhooks for anything that happened**, alongside whichever request style serves reads.

## Mixing Them

Most systems use more than one, which is fine if each boundary has one style: gRPC between services, a GraphQL or REST backend-for-frontend owned by the product team, REST for the public API, webhooks out. What hurts is two styles for the same consumer at the same boundary: two contracts to version, document and secure, drifting apart. To expose a gRPC service over HTTP, transcode it from the same definitions instead of hand-writing a second API.

## References

**Specifications**

- [RFC 9110: HTTP Semantics](https://datatracker.ietf.org/doc/html/rfc9110), the methods, status codes and caching semantics REST builds on
- [GraphQL Specification (September 2026)](https://spec.graphql.org/September2026/), responses with `data` and `errors`
- [Protocol Buffers: Encoding](https://protobuf.dev/programming-guides/encoding/), field numbers on the wire
- [gRPC over HTTP/2](https://github.com/grpc/grpc/blob/master/doc/PROTOCOL-HTTP2.md), how calls, metadata and status map onto HTTP/2

**Reference**

- [gRPC: Core concepts](https://grpc.io/docs/what-is-grpc/core-concepts/), the four method types, deadlines and cancellation
- [gRPC: Status codes](https://grpc.io/docs/guides/status-codes/), errors outside HTTP status codes
- [gRPC-Web: Basics](https://grpc.io/docs/platforms/web/basics/), calling gRPC from a browser through a proxy
- [Protocol Buffers: Dos and Don'ts](https://protobuf.dev/programming-guides/dos-donts/), never reusing field numbers

**In practice**

- [Google AIP-127: HTTP and gRPC transcoding](https://google.aip.dev/127), one definition served as both gRPC and HTTP
