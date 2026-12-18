+++
title = "Transactions & Concurrency"
nav_title = "Transactions"
description = "What isolation levels really guarantee, stopping lost updates with optimistic or pessimistic locking, retrying serialization failures, and avoiding deadlocks."
category = "Database"
order = 252
tags = ["database", "postgres", "transactions", "concurrency"]
+++

Concurrency bugs pass every test. Each request is correct alone; the bug exists only when two interleave, which is rare in development and constant in production. A transaction doesn't make code safe: its guarantees depend on the isolation level, and most code runs at a level that allows more than its authors assume.

## What Isolation Levels Allow

The SQL standard defines four isolation levels by the anomalies they permit. Postgres builds them on snapshots, making some stronger than the standard requires ([transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html)):

| Level | Dirty read | Non-repeatable read | Phantom read | Serialization anomaly |
| ----- | ---------- | ------------------- | ------------ | --------------------- |
| Read uncommitted | Not in Postgres | Possible | Possible | Possible |
| Read committed (the default) | No | Possible | Possible | Possible |
| Repeatable read | No | No | Not in Postgres | Possible |
| Serializable | No | No | No | No |

The anomalies:

- **Non-repeatable read:** the same row read twice in one transaction returns different values, because another transaction committed in between.
- **Phantom read:** the same query run twice returns a different set of rows.
- **Serialization anomaly, including write skew:** two transactions each read, decide and write. Individually fine, together wrong: two doctors each check that someone else is on call, both go off call, and nobody is.

At the default level, **every statement sees a fresh snapshot**, so a `SELECT` and an `UPDATE` based on it aren't atomic, even inside `BEGIN ... COMMIT`.

## The Lost Update

The most common concurrency bug in application code:

```text
Request A: SELECT balance FROM accounts WHERE id = 1   -- 100
Request B: SELECT balance FROM accounts WHERE id = 1   -- 100
Request A: UPDATE accounts SET balance = 100 - 30      -- 70
Request B: UPDATE accounts SET balance = 100 - 50      -- 50, A's withdrawal is gone
```

Both requests read, computed in application code, and wrote back. Stop doing read-modify-write in the application. The options, in order of preference:

1. **Make the change atomic in one statement:** `UPDATE accounts SET balance = balance - 30 WHERE id = 1 AND balance >= 30`. The database reads and writes under one row lock, so concurrent updates serialize. The `WHERE` clause makes the business rule a guard; zero rows updated means it failed.
2. **Optimistic concurrency** when the decision can't fit in one statement.
3. **Pessimistic locking** when conflicts are frequent.

## Optimistic Concurrency

Give the row a version (an integer, or `updated_at`), read it with the data, and make the write conditional on it:

```sql
UPDATE documents
SET body = $1, version = version + 1
WHERE id = $2 AND version = $3;   -- the version you read
```

If another writer got there first, the version moved and zero rows update: your code lost the race and can reload, reapply, or tell the user. No lock is held while the user thinks or the code computes, so throughput stays high when conflicts are rare. When they're common, retries waste more work than a lock would.

The same mechanism appears at every layer: guarded status transitions in [Payment States & Ledgers](/docs/money/payment-states), and `If-Match` with `412 Precondition Failed` over HTTP in [Caching & Conditional Requests](/docs/requests/caching).

## Pessimistic Locking

`SELECT ... FOR UPDATE` locks the rows it reads until the transaction ends, so a second transaction waits instead of racing:

```sql
BEGIN;
SELECT * FROM inventory WHERE sku = $1 FOR UPDATE;
-- decide, with the row guaranteed not to change underneath you
UPDATE inventory SET reserved = reserved + 1 WHERE sku = $1;
COMMIT;
```

Use it when conflicts are frequent enough that optimistic retries would thrash, or the read-decide-write must be right the first time. The cost is waiting: every transaction touching that row queues behind you, so keep the locked section short.

### SKIP LOCKED for Work Queues

`FOR UPDATE SKIP LOCKED` skips rows another transaction has locked instead of waiting, turning a table into a work queue: each worker claims a different row without blocking. The Postgres docs note this gives an inconsistent view of the data, fine for queue-like tables and wrong for general queries ([SELECT locking clause](https://www.postgresql.org/docs/current/sql-select.html)). See [Background Jobs](/docs/architecture/background-jobs).

## Serializable, With Retries

Serializable isolation removes every anomaly, including write skew, by detecting when concurrent transactions couldn't have run one after another and aborting one. Use it when an invariant spans rows and can't be a constraint or a single guarded statement.

The price: **aborts are normal, not exceptional.** Postgres reports them as SQLSTATE `40001`, and its docs say applications must be prepared to retry the whole transaction (repeatable read raises the same error when a concurrent update hits a row you're changing). So it needs a retry loop:

- Retry the **entire** transaction, including the reads, never just the failed statement.
- Bound the retries and back off between them ([Retries & Timeouts](/docs/architecture/retries-and-timeouts)).
- Keep side effects outside the database out of the transaction, because it may run more than once.

## Deadlocks

Two transactions each hold a lock the other wants. Postgres detects this and aborts one, unpredictably ([explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html)). Ordinary row updates cause it: transfer A→B locks A then B, transfer B→A locks B then A.

- **Lock in a consistent order,** the best defense per the Postgres docs. Sort the IDs and update the lower one first.
- **Treat a deadlock abort as retryable,** like a serialization failure.
- **Keep transactions short,** so the overlap window is small.

## Keep Transactions Short, and Local

A transaction holds its locks and snapshot until it ends. A long one blocks writers and [migrations](/docs/database/zero-downtime-migrations) waiting for locks, and stops vacuum from cleaning up rows that died while it was open.

**Never call an external service inside a transaction.** A processor call, email or queue publish can take seconds or hang, holding locks, and if the transaction rolls back, the external effect has already happened. Call before (and record the result) or after (from an [outbox](/docs/architecture/events)), never in the middle. `idle_in_transaction_session_timeout` is the safety net for code that forgets ([Database Performance](/docs/database/performance)).

## Distributed Locks: Avoid Them

"Only one worker should do this" tempts people toward a lock in Redis. But a process that pauses (GC, a slow network, a clock jump) can lose its lock while believing it holds it, and two processes do the work. Martin Kleppmann [argues](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html) that timing-based locks like Redlock can't guarantee correctness without a **fencing token**: a number that increases with every grant, checked by the protected storage, so a stale holder's writes are rejected.

You rarely need one:

- **If the data lives in Postgres, let Postgres arbitrate:** a unique constraint, a guarded update or `FOR UPDATE` is already a correct lock.
- **Advisory locks** give a named mutex in the database you already trust. Prefer the transaction-level form (`pg_advisory_xact_lock`), released automatically at commit or rollback; the session-level form survives a rollback, must be released explicitly, and doesn't work behind a transaction-pooling connection pooler.
- **A lock that only prevents duplicate work,** not incorrect results, can be best-effort. Make the work idempotent and let the rare duplicate run.

## References

**Reference**

- [PostgreSQL: Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html), what each level allows, and retrying 40001 failures
- [PostgreSQL: Concurrency Control](https://www.postgresql.org/docs/current/mvcc.html), snapshots and MVCC
- [PostgreSQL: Explicit Locking](https://www.postgresql.org/docs/current/explicit-locking.html), row locks, deadlock detection and advisory locks
- [PostgreSQL: SELECT, The Locking Clause](https://www.postgresql.org/docs/current/sql-select.html), FOR UPDATE, NOWAIT and SKIP LOCKED

**In practice**

- [Martin Kleppmann: How to do distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html), why timing-based locks need fencing tokens
- [2ndQuadrant: What is SELECT SKIP LOCKED for in PostgreSQL 9.5?](https://www.2ndquadrant.com/en/blog/what-is-select-skip-locked-for-in-postgresql-9-5/), queue consumers without lock contention
