+++
title = "Events & Async Messaging"
nav_title = "Events & Messaging"
description = "Publishing and consuming events reliably: the transactional outbox, idempotent consumers, partition keys for ordering, CloudEvents, and schema evolution."
category = "Architecture"
order = 203
tags = ["architecture", "events", "messaging", "cloudevents"]
aliases = ["events"]
+++

[Service Boundaries](/docs/architecture/service-boundaries) prefers asynchronous communication between services; this is how to do it safely. Events decouple services in time: the producer says what happened and moves on, and consumers react when they can, even if they were down when it happened. That's only resilient if publishing is reliable and consuming is safe to repeat. Get either wrong and the system silently loses facts or applies them twice, which is worse than a synchronous call that at least fails loudly.

## Commands vs Events

| | Command | Event |
| --- | ------- | ----- |
| Says | "Do this" | "This happened" |
| Name | Imperative: `capture_payment` | Past tense: `payment.captured` |
| Receivers | Exactly one handler | Zero or more subscribers |
| Can be rejected | Yes | No, it already happened |

The failure modes differ. A command that can't be executed fails loudly to its sender. An event has no sender waiting; a subscriber that can't handle it retries on its own. Disguising a command as an event ("`invoice.should_be_sent`") hides the failure: the producer believes the work is in hand, and nothing tells it otherwise.

## The Transactional Outbox

The classic bug is the dual write: update the database, then publish to the broker. If the process dies between the two, the payment is captured and no other service ever hears about it. Reverse the order and you announce a capture that was then rolled back. No retry logic fixes this, because the two writes go to two systems that can't commit together.

The [transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html) turns two writes into one:

1. In the **same transaction** as the state change, insert the event into an `outbox_events` table.
2. A relay reads unpublished rows in order and publishes them to the broker.
3. After the broker acknowledges, the relay marks the row published.

```sql
BEGIN;
UPDATE payments SET status = 'captured' WHERE id = $1 AND status = 'authorized';
INSERT INTO outbox_events (id, type, subject, payload, created_at)
VALUES ($2, 'payment.captured', $1, $3, NOW());
COMMIT;
```

Now the event exists if and only if the capture committed. The relay can crash after publishing and before marking the row, so an event is occasionally published twice. That's the trade: "sometimes lost" becomes "sometimes duplicated", and duplicates are a problem consumers can solve.

![Transactional outbox: the service writes the payments row and the outbox_events row in one transaction and one commit. A relay, polling or using CDC, reads unpublished rows in order, publishes them to the broker, and marks them published after the broker acknowledges. The broker delivers at least once to consumers, which dedupe by event ID. A crash after publishing and before marking publishes the event twice. The event's path is accented; the mark-published step is dashed.](/diagrams/outbox.svg "One commit for the state and the event. The event can't be lost, only duplicated, and consumers that dedupe by event ID absorb the duplicates.")

A change-data-capture stream (Debezium reading the write-ahead log) is an equivalent relay, with no polling, at the cost of operating the CDC pipeline; [Data Pipelines](/docs/data/data-pipelines) covers its risks.

The outbox is a delivery queue, not an audit log: its rows are relayed and pruned, and it only holds what's worth announcing. Proof of who did what goes in a separate audit store, often written in the same transaction ([Audit Trails](/docs/building-blocks/audit-trails#not-logs-not-events)).

## Consumers Are Idempotent

Every broker worth using delivers **at least once**, because the only way to guarantee delivery over a network is to resend when unsure. Exactly-once delivery doesn't exist across a network; exactly-once **processing** does, and it's the consumer's job.

- **Dedupe by event ID.** Record processed IDs in the same transaction as the side effect, with a unique constraint. If the side effect commits, so does the record of it.
- **Or make the handler naturally idempotent.** "Set status to captured" is safe to repeat. "Add 100 to the balance" looks fine in testing and double-credits in production.
- **Acknowledge after the work commits,** never before. Acknowledging first turns a crash mid-handler into a lost event.

See [Idempotency](/docs/requests/idempotency) for the same rule at the API boundary, and [Webhooks](/docs/api-design/webhooks) for it across organizations.

## Ordering

Global ordering means a single consumer at a time: no parallelism, and one slow message blocks everything. It's almost never what you need. Order **per entity** instead.

- **Partition by the entity ID.** All events for one payment go to the same partition (Kafka) or message group (SQS FIFO), so they're consumed in order, while different payments are processed in parallel.
- **Don't assume order across entities.** Events for different payments interleave any way they like.
- **Carry a version.** Each event includes the entity's version number, and a consumer ignores anything older than what it already applied. Partitioning makes reordering rare; versions make it harmless, including after a replay.

## Envelope: CloudEvents, Binary Mode

Event metadata follows [CloudEvents 1.0](https://cloudevents.io/), using **binary content mode**: attributes travel as headers, and the body is the event payload itself.

A standard envelope lets brokers and tooling route on `type` or `source` without understanding every payload, and a consumer written against one producer understands the next. Binary mode keeps the body as the resource itself, with no `data` wrapper, the same rule as [JSON Field Conventions](/docs/requests/json-conventions); CloudEvents' structured mode would nest it under `data`.

```http
POST /events HTTP/1.1
ce-specversion: 1.0
ce-id: 0194a7f3-2b11-7e80-9c3d-4e8f1a2b5c70
ce-source: /payments
ce-type: payment.captured
ce-subject: 01932c6c-7616-7590-a8db-cb4b0e4d1c8a
ce-time: 2026-10-22T14:23:45Z
Content-Type: application/json

{
  "id": "01932c6c-7616-7590-a8db-cb4b0e4d1c8a",
  "status": "captured",
  "amount": 1999,
  "currency": "USD",
  "version": 4
}
```

Kafka and AMQP bindings map the same attributes to message headers. Event IDs are [UUID v7](/docs/fundamentals/identifier-conventions), times are [RFC 3339](/docs/fundamentals/time).

## Schema Evolution

Events outlive the code that produced them. They're replayed, archived and read by consumers you've never met, sometimes years later: an API response is consumed once, an event is a record.

- **Every event type has a schema** (JSON Schema, Avro or Protobuf) in a registry or the repository, checked in CI so a breaking change fails a build instead of a consumer.
- **Additive changes only.** New optional fields are fine. Removing, renaming or retyping a field is a new event type (`payment.captured.v2`), published alongside the old one until every consumer has moved.
- **Consumers ignore unknown fields.** That's the other half of the bargain, and what makes additive changes safe.

It's the same breaking-change discipline as [Versioning & Deprecation](/docs/api-design/versioning), applied to messages, with less room for error because you can't see who's listening.

## When Processing Fails

- **Retry with backoff** for transient failures. See [Retries & Timeouts](/docs/architecture/retries-and-timeouts).
- **Dead-letter after a limit.** A message that fails every time (a "poison message") would otherwise block its partition forever, and every event behind it for that entity. Move it to a [dead-letter queue](https://www.enterpriseintegrationpatterns.com/patterns/messaging/DeadLetterChannel.html) with the error attached, and let the rest flow.
- **Alert on dead letters, then replay deliberately** once the bug is fixed. A dead-letter queue nobody watches is just a slower way to lose data.
- **Watch consumer lag.** How far behind a consumer is matters more than how fast it is: a consumer an hour behind means customers see hour-old state. Lag belongs on the dashboard next to the [SLOs](/docs/operations/slos).

## Event Sourcing and CQRS: When Not To

Publishing events is not the same as storing state as events. **Event sourcing** makes the event log the source of truth: Fowler's definition is to "capture all changes to an application state as a sequence of events," and current state is whatever replaying them produces. **CQRS** (Command Query Responsibility Segregation) splits the model that handles writes from the models that serve reads, often read models built from those events.

They earn their cost where the history is the product:

- **Audit-heavy domains,** where every change needs its intent and its actor, and "what happened" matters more than "what is": a [ledger](/docs/money/payment-states#append-only-records), consent, agreements.
- **Temporal queries,** "what did the system believe on March 1," asked often enough that rebuilding past state is a feature, not a forensic exercise ([Temporal Data](/docs/database/temporal-data) covers lighter ways to answer it).
- **Read shapes that genuinely diverge** from the write model, at volumes where one schema can't serve both.

The costs are permanent. Every event schema ever written has to stay readable, because replay reads all of them; replaying events that once triggered emails or charges needs gateways that know a replay from the real thing; and a bug fix changes what a replay produces. Fowler's own verdict on CQRS is that "for most systems CQRS adds risky complexity" and that it belongs on "specific portions of a system," not the whole.

My default is a state table, the [transactional outbox](#the-transactional-outbox) for what other services need to hear, and an [audit trail](/docs/building-blocks/audit-trails#capturing-it) written in the same transaction for proof of who did what. That gets most of the history at a fraction of the commitment, and one bounded part of the system can move to event sourcing later if its history turns out to be the product.

## References

**Specifications**

- [CloudEvents 1.0](https://github.com/cloudevents/spec/blob/v1.0.2/cloudevents/spec.md), event attributes
- [CloudEvents HTTP Protocol Binding](https://github.com/cloudevents/spec/blob/v1.0.2/cloudevents/bindings/http-protocol-binding.md), binary content mode with attributes as headers

**In practice**

- [microservices.io: Transactional Outbox](https://microservices.io/patterns/data/transactional-outbox.html), publishing events atomically with the state change
- [Enterprise Integration Patterns: Idempotent Receiver](https://www.enterpriseintegrationpatterns.com/patterns/messaging/IdempotentReceiver.html), consumers that tolerate duplicates
- [Enterprise Integration Patterns: Dead Letter Channel](https://www.enterpriseintegrationpatterns.com/patterns/messaging/DeadLetterChannel.html), where messages go when processing keeps failing
- [Martin Fowler: What do you mean by "Event-Driven"?](https://martinfowler.com/articles/201701-event-driven.html), commands vs events and event-carried state
- [Apache Kafka Documentation](https://kafka.apache.org/documentation/), partition keys and per-partition ordering
- [Martin Fowler: Event Sourcing](https://martinfowler.com/eaaDev/EventSourcing.html), the event log as source of truth, rebuilds, temporal queries and the replay hazards with external systems
- [Martin Fowler: CQRS](https://martinfowler.com/bliki/CQRS.html), separate read and write models, and why to be cautious about them
