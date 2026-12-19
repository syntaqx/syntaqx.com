+++
title = "Reservations & Holds"
description = "Selling scarce slots and inventory: holds that expire on read, caps per holder, idempotent confirmation, and a database that refuses double-booking."
category = "Building Blocks"
part = "Scheduling & Field Work"
order = 472
tags = ["architecture", "reservations", "booking", "inventory", "concurrency", "postgres"]
aliases = ["architecture/reservations-and-holds", "reservations-and-holds"]
+++

Anything scarce that people pick before they pay works the same way, whether it's an appointment slot, a concert seat or the last unit of a product. Between "I want that one" and "it's mine" come minutes of forms, card entry, a signature or a phone call. During them, nobody else should be able to take the thing, and if the customer walks away, it should go back on sale without anyone noticing.

Getting that gap wrong causes double-bookings, phantom sold-outs and angry customers. This chapter covers what a hold is, where it lives, how it expires, how it becomes a booking exactly once, and how the database (not the application) refuses a second claim.

## Requests, Holds and Bookings

Three things sit between a wish and a commitment, and conflating them causes most booking bugs:

| | Claims capacity? | Committed? | Ends by |
| --- | --- | --- | --- |
| **Request** | No | No | Someone finds a slot, or declines |
| **Hold** | Yes, temporarily | No | Confirmation, release or expiry |
| **Booking** | Yes | Yes | Completion, cancellation or no-show |

A **request** is demand without a slot: "any morning next week," a booking needing review, a marketplace lead. It uses no capacity and is answered later. A **hold** is a slot without a commitment: the seat is grey on everyone else's map while this customer checks out. A **booking** is the commitment.

Model each explicitly. A request is a row awaiting a slot (or an [operation](/docs/requests/long-running-operations#accepting-the-work) answered with `202 Accepted` and a later event), never a booking with a fake time. A hold is a reservation in `held` with an expiry, not a browser flag. A booking that started as a hold is the same record moved to `confirmed`, so nothing is lost between them.

## Where a Hold Lives

The choice of where to keep a hold decides what the database can enforce:

| Option | How it works | Tradeoff |
| --- | --- | --- |
| **A reservation row in `held`, with an expiry** | Holds and bookings share one table and one conflict constraint; confirming is a state change on the row | One constraint prevents every conflict; expired rows must be ignored on read and swept |
| **A separate hold table** | Holds are their own rows, checked alongside bookings | Keeps the bookings table clean; every availability query and conflict check must read both tables, and the constraint can't span them |
| **A cache key with a TTL** | One key per resource and slot, set with `SET key value NX EX seconds` in Redis, so it's created only if absent and expires on its own | Fast and self-cleaning; the database can't enforce it against bookings, and a cache outage or eviction drops every hold |

My default is the first: one table, one constraint, hold and booking the same row. The cache is tempting because expiry is free, but Redis's documentation discourages the simple `SET NX EX` lock pattern for correctness in favor of Redlock, and even a correct Redis lock only protects what passes through Redis. A booking from the office, an import or a vendor sync never touches the key. Use the cache as a fast "someone is looking at this" hint in front of the database, not as the double-booking guard.

## Expiry Is Enforced on Read

An expired hold must stop blocking availability the instant it expires, whether or not cleanup has run. Put expiry in every read that asks "is this taken?":

```sql fragment
-- what blocks a slot right now
WHERE status = 'confirmed'
   OR (status = 'held' AND hold_expires_at > now())
```

A sweeper still marks expired holds `expired`, to declutter queries and record the release, but it's housekeeping. If it stalls for an hour, nothing is stuck: reads already show the slots free.

A stale `held` row still matters to the conflict constraint, which doesn't know about `now()`. So expire conflicting holds in the same transaction as the new claim (below), and a dead hold can never block a live customer.

## Hold Lifetimes Are Policy

Hold length is a business rule that differs by channel. A web checkout needs minutes; a rep finishing a contract on a doorstep, a buyer waiting on a purchase order, or a group booking needing a deposit needs much longer. Payment providers bound this when the hold rides on their checkout: Stripe Checkout sessions expire between 30 minutes and 24 hours after creation (24 hours by default), and Stripe's limited-inventory guide expires the session early and returns the items on the `checkout.session.expired` event.

- **Store the expiry per hold,** computed from a per-channel policy kept as configuration ([Rules as Data](/docs/building-blocks/rules-as-data#effective-dates-and-versions)), never a constant in code.
- **Show the countdown.** The customer sees the seat is held 10 more minutes, and the client warns before it lapses.
- **Extend only on progress.** Starting payment can extend a hold once, for a slow 3-D Secure challenge; idling doesn't.
- **Never let a hold outlive the payment window.** With a 15-minute hold and a 30-minute payment session, a customer can pay for something already released. Make the session expire no later than the hold, or extend the hold when payment begins.

## Caps and Abuse

Holds are free and block everyone else, so they're an abuse surface: a script, scalper, competitor or buggy client can hold every slot in a territory or every seat in a section without paying.

- **Cap active holds per holder:** per session, account, device and payment instrument where you have one. A customer needs one or two concurrent holds, not forty.
- **Cap quantity per hold,** the familiar "maximum eight tickets per order."
- **Rate-limit hold creation** separately from browsing, keyed on the same identities ([Rate Limiting](/docs/requests/rate-limiting#what-to-key-on)).
- **Watch the hold-to-confirm ratio** per holder. A holder with hundreds of holds and no confirmations is broken or hostile; block either.

A cap checked with `SELECT count(*)` then an insert races under the default isolation level: two requests both see one hold and both insert a second. Enforce it with a per-holder counter row updated conditionally in the same transaction, a lock on the holder's row, or serializable isolation with retries ([Transactions & Concurrency](/docs/database/transactions-and-concurrency#serializable-with-retries)).

## Preventing Double-Booking

Checking availability then inserting is a race: two customers see Thursday at 9 free, and both insert. The application can't reliably close that gap; the database can. The right tool depends on what you sell.

### Exclusion Constraints for Time

For a resource over an interval (a room, a technician, a vehicle, a court), PostgreSQL range types and exclusion constraints refuse overlapping claims. The PostgreSQL documentation's example is a room reservation table with `EXCLUDE USING GIST (room WITH =, during WITH &&)`, which "will reject overlapping ranges only if the meeting room numbers are equal," using `btree_gist` for the equality part:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE reservations (
  id              UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id       UUID NOT NULL,
  resource_id     UUID NOT NULL REFERENCES resources (id),
  during          TSTZRANGE NOT NULL,          -- closed-open, UTC instants
  status          TEXT NOT NULL CHECK (status IN
                    ('held', 'confirmed', 'cancelled', 'expired', 'completed')),
  hold_expires_at TIMESTAMPTZ,                 -- set only while held
  holder_ref      TEXT NOT NULL,               -- session, account or agent holding it
  channel         TEXT NOT NULL,               -- web, phone, partner, staff, system
  idempotency_key TEXT NOT NULL,
  version         INTEGER NOT NULL DEFAULT 1,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT reservations_tenant_id_idempotency_key_key UNIQUE (tenant_id, idempotency_key),
  CONSTRAINT reservations_hold_expiry_ck CHECK ((status = 'held') = (hold_expires_at IS NOT NULL)),
  CONSTRAINT reservations_during_excl EXCLUDE USING GIST (
    resource_id WITH =,
    during      WITH &&
  ) WHERE (status IN ('held', 'confirmed'))
);
```

The partial `WHERE` stops cancelled, expired and completed rows from blocking. Ranges are closed-open (`[09:00, 10:00)`), so back-to-back bookings don't collide; store UTC instants and keep the customer's local promise separately ([Temporal Data](/docs/database/temporal-data#one-naming-standard-range-columns)). Buffers (travel, cleaning, turnover) belong inside the range, not in application code the constraint can't see.

Creating a hold expires dead holds in its way, then inserts, in one transaction:

```sql
BEGIN;

UPDATE reservations
   SET status = 'expired', hold_expires_at = NULL, version = version + 1
 WHERE resource_id = $1
   AND status = 'held'
   AND hold_expires_at <= now()
   AND during && $2;

INSERT INTO reservations (tenant_id, resource_id, during, status, hold_expires_at,
                          holder_ref, channel, idempotency_key)
VALUES ($3, $1, $2, 'held', now() + $4::interval, $5, $6, $7);

COMMIT;
```

If two transactions race, both may expire the same dead hold, but only one insert survives; the other fails with an exclusion violation (SQLSTATE `23P01`), which the API maps to `409 Conflict` and a fresh availability search, not a `500`.

### Counters for Pooled Inventory

Interchangeable units (200 general admission tickets, 3 visits per crew per morning window, 12 rental cars of a class) have no interval, only a count. Keep a capacity row per pool and claim with a conditional update in the hold insert's transaction:

```sql
UPDATE inventory_pools
   SET claimed = claimed + $2
 WHERE id = $1
   AND claimed + $2 <= capacity;
-- zero rows updated: sold out (or not enough left for this quantity)
```

Releasing a hold (expiry, cancellation) decrements the row in the transaction that changes the hold's status. The counter caches the rows, so a nightly job compares `claimed` to the sum of live holds and bookings and alerts on drift, which means some path changed status without touching the counter.

### Unique Keys for Discrete Units

When each unit has an identity (seat 14C, room 412 on one night, a numbered parking bay), a partial unique index is the simplest constraint:

```sql
CREATE UNIQUE INDEX CONCURRENTLY seat_claims_live_uniq
  ON seat_claims (event_id, seat_id)
  WHERE status IN ('held', 'confirmed');
```

A hotel night is one row per room per night; a multi-night stay inserts several rows in one transaction, holding all nights or none.

### Optimistic Concurrency for Everything Else

Some rules aren't constraints: "a customer may hold at most one slot per day," "a confirmed booking can only move to a slot of equal or greater length," a change that must also reach a vendor. Read the row with its `version`, decide, and write back only if the version hasn't moved (`UPDATE ... WHERE id = $1 AND version = $2`); zero rows means someone else changed it, so reload and decide again ([Transactions & Concurrency](/docs/database/transactions-and-concurrency#optimistic-concurrency)).

When the authoritative calendar is someone else's (a channel manager, a vendor's scheduling API), your constraint only protects your copy: call their booking operation, which locks for itself, and treat their conflict response as a normal outcome.

## Confirming a Hold, Idempotently

Retries hurt most at confirmation: the customer has paid, the network blips, and the app sends "confirm" again. It must produce one booking, one charge and one email.

- **Every claim-creating request carries an idempotency key,** stored on the row under a unique constraint, as above. A retry with the same key returns the stored result instead of claiming again ([Idempotency](/docs/requests/idempotency#what-the-server-stores)). Natural keys work too: a partner's booking ID, or a recurring series' occurrence ID for system-created bookings.
- **Confirmation is a conditional state change** on the existing row, not an insert:

```sql
UPDATE reservations
   SET status = 'confirmed', hold_expires_at = NULL, version = version + 1
 WHERE id = $1
   AND status = 'held'
   AND hold_expires_at > now()
RETURNING *;
```

Zero rows has two meanings, so the handler reads the row to tell them apart. If it's already `confirmed` by this request, return the stored result, which makes the retry harmless. If it's `expired` or taken, try to claim the slot again (it may still be free), and if that fails, tell the customer plainly and offer alternatives.

- **Order payment and confirmation deliberately.** The common sequence is hold, authorize, confirm, capture. If the hold lapsed before authorization succeeded and the slot is gone, void the authorization rather than capture for something you can't deliver. Provider webhooks arrive late and twice, so the handler confirming on `payment succeeded` is idempotent on the provider's event ID ([Webhooks](/docs/api-design/webhooks#consumer-expectations)).
- **Rescheduling keeps the identity.** Claim the new slot and release the old one in one transaction, so the customer never has neither and history, payments and messages stay attached.

## Releasing on Abandonment

Most holds end without a decision: the tab closes, the app is backgrounded, the call drops. A system needs all three release paths:

1. **Explicit release** when the customer removes an item, picks another slot or cancels. Do it immediately, not at expiry.
2. **Expiry,** the safety net: enforced on read, recorded by the sweeper, with `expired` distinct from `cancelled`, because "walked away" and "said no" are different facts for conversion analysis.
3. **Upstream signals,** such as a payment session expiring (Stripe's `checkout.session.expired`) or a partner cancelling its hold, released through the same code path.

A released unit is your most valuable inventory: someone wanted it a minute ago. With a waitlist, release offers it to the next person (as a new hold with its own expiry) instead of dropping it silently into the pool.

## Overbooking Is a Policy, Not a Bug

Airlines, hotels, high-no-show clinics and restaurants sell more than they have on purpose, because a predictable share of bookings never show. That's legitimate, and it must be visible.

- **Model it as capacity, not a hole in the constraint.** The pool's `capacity` is the oversell limit (physical capacity plus an allowance), set per pool from measured no-show rates, with who set it and when. The constraint still holds, at a different number.
- **Decide in advance what happens when everyone shows up.** US airline regulation is the clearest public model: a carrier "shall request volunteers for denied boarding before using any other boarding priority," and involuntary denied boarding compensation on domestic flights scales with the delay: nothing when alternate transport arrives within an hour, 200% of the fare (capped) at one to two hours, 400% (capped) beyond that (14 CFR Part 250). Write your equivalent down: who gets moved, in what order, and what they're offered.
- **Never oversell what can't be substituted.** A specific seat, a named room, a technician's only slot or a medical procedure isn't a pool; overbooking it is double-booking with a spreadsheet.

## Auditing

Bookings are promises that end up in disputes and chargebacks. Record:

- **Every state change** (held, confirmed, released, expired, moved, cancelled) with actor, channel and reason, so "I booked that and you gave it away" can be answered.
- **The expiry policy and version** applied to each hold, and any extension.
- **Conflicts refused,** at least as counts per resource and channel. A rising conflict rate means customers see stale availability, a bug even when the constraint saves you.
- **Overbooking decisions:** the capacity, who set it, and every customer moved or denied with what they were offered.

Record structure and typed actors are in [Audit Trails](/docs/building-blocks/audit-trails#what-a-record-holds).

## Checklist

- Requests, holds and bookings are distinct states; requests never claim capacity.
- A hold is a database row with an expiry, ideally the same row that becomes the booking.
- Expiry is enforced on every read; the sweeper is housekeeping, not correctness.
- Hold lifetimes are per-channel configuration, and never outlive the payment session they depend on.
- Active holds are capped per holder, quantity is capped per hold, and hold creation is rate limited.
- The database refuses double-booking: exclusion constraints for time, conditional counters for pools, unique indexes for numbered units.
- Conflict errors map to `409` and a fresh search, not a `500`.
- Every claim-creating request has an idempotency key; confirmation is a conditional update.
- Release happens explicitly, by expiry and from upstream signals, through one code path, and offers the unit to a waitlist when there is one.
- Overbooking, if any, is an explicit capacity number with a written policy for when everyone shows up.

## References

**Specifications**

- [14 CFR 250.2b: Carriers to request volunteers for denied boarding](https://www.law.cornell.edu/cfr/text/14/250.2b), volunteers first, involuntary denial only when too few come forward
- [14 CFR 250.5: Amount of denied boarding compensation](https://www.law.cornell.edu/cfr/text/14/250.5), the one-hour, two-hour, 200% and 400% tiers for domestic flights, with dollar caps subject to inflation adjustment

**Reference**

- [PostgreSQL: Range Types, Constraints on Ranges](https://www.postgresql.org/docs/current/rangetypes.html), exclusion constraints that reject overlapping reservations, combined with equality through `btree_gist`
- [Redis: SET](https://redis.io/docs/latest/commands/set/), `NX` and `EX` options and the note discouraging the simple lock pattern in favor of Redlock
- [Stripe: Idempotent requests](https://docs.stripe.com/api/idempotent_requests), saved responses replayed for a retried key

**In practice**

- [Stripe: Create a Checkout Session](https://docs.stripe.com/api/checkout/sessions/create), `expires_at` between 30 minutes and 24 hours, defaulting to 24 hours
- [Stripe: Manage limited inventory](https://docs.stripe.com/payments/checkout/managing-limited-inventory), expiring sessions to stop customers holding inventory, and returning items on `checkout.session.expired`
