+++
title = "Background Jobs"
description = "Moving work out of the request: small idempotent jobs, retries with backoff and dead letters, scheduling without overlap, visibility, and shutting down cleanly."
category = "Architecture"
order = 403
tags = ["architecture", "jobs", "queues", "reliability"]
+++

A request should do what the user is waiting for and nothing else. The receipt email, upload resize, CRM sync and report recalculation can happen a moment later, in a background job. The contract is easy to get wrong: jobs will run late, fail, and run more than once.

## When Work Leaves the Request

Move work to a job when:

- **The user doesn't need to wait for it.** An 800 ms receipt email is 800 ms added to checkout for nothing.
- **It can fail and be retried.** A third-party API being down shouldn't fail the user's request.
- **It's slow or bursty.** Exports, imports and fan-out belong behind a queue that smooths them out.
- **Something rate-limits you.** A queue can pace calls to a provider; a burst of requests can't.

Keep work in the request when the user needs the result to continue, or when deferring it would show inconsistent state. Work the user waits on that's too long for one request becomes a [long-running operation](/docs/requests/long-running-operations) backed by a job.

## Job Design

**Small inputs.** Enqueue identifiers, not objects: `{ "invoice_id": "..." }`, then load the invoice in the job. A job carrying a copy of the data acts on that copy even if the record changed while it waited ([Sidekiq: Best Practices](https://github.com/sidekiq/sidekiq/wiki/Best-Practices)).

**Idempotent, always.** Every real queue delivers at least once: a worker can finish and crash before acknowledging. Running twice must be harmless: check whether the work is done, let a unique constraint reject a duplicate insert, and pass an [idempotency key](/docs/requests/idempotency) derived from the job to external APIs so a retried charge or email isn't repeated downstream.

**One unit of work per job.** "Email all 40,000 users" as one job means a failure at user 23,000 retries the first 23,000. Fan out into 40,000 small jobs, or process resumable batches. Dependent steps running for hours or days are a [workflow](/docs/building-blocks/workflows), not one job.

## Enqueue Transactionally

Enqueueing has the dual-write bug of [events](/docs/architecture/events). Before commit, a fast worker may run before the order is visible, or confirm one that rolled back. After commit, a crash in between silently loses the job. The fix is the same outbox: write the job to a table in the data's transaction, and let a separate process move it to the real queue ([Brandur Leach: Transactionally Staged Job Drains](https://brandur.org/job-drain)). A queue in Postgres is already transactional, so the problem disappears.

## Retries and Dead Letters

Retry only transient failures, with backoff and jitter: a provider's 503 is worth retrying; a validation error fails the same way every time ([Retries & Timeouts](/docs/architecture/retries-and-timeouts)). Cap the attempts, then move the job to a **dead-letter queue** with its error ([SQS dead-letter queues](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html) are one implementation). The cap keeps a **poison job**, one that always fails, from blocking the queue: it's parked, alerted on and inspected by a person while everything else moves. Dead letters are a to-do list with an owner, not a trash can.

## Queues in Postgres, or a Broker

You don't need a separate system to start. Postgres with `FOR UPDATE SKIP LOCKED` is a solid work queue: each worker claims the next unlocked row without blocking others, and enqueueing joins your normal transaction ([Transactions & Concurrency](/docs/database/transactions-and-concurrency)):

```sql
UPDATE jobs SET status = 'running', locked_at = now(), attempts = attempts + 1
WHERE id = (
  SELECT id FROM jobs
  WHERE status = 'pending' AND run_at <= now()
  ORDER BY run_at
  LIMIT 1
  FOR UPDATE SKIP LOCKED
)
RETURNING *;
```

| | Postgres queue | Broker (SQS, RabbitMQ, Redis-based) |
| --- | --- | --- |
| Transactional enqueue | Free: same database | Needs an outbox |
| Throughput | Plenty for most products; every job is rows, writes and vacuum | Built for very high volume |
| Operations | Nothing new to run | Another system to run, monitor and secure |
| Features | You build scheduling, visibility, dead letters | Often built in |

Start in Postgres unless you already know you need the volume. Move to a broker when job traffic measurably competes with application queries, not before.

## Visibility and Stuck Jobs

A worker that crashes mid-job leaves it claimed forever unless something notices. Give every claim a deadline: a `locked_at` older than the job's timeout means the worker died, and a sweeper returns it to pending (SQS calls this the [visibility timeout](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html)). Set the timeout above the longest expected run, or a slow job gets picked up again mid-run: another reason jobs must be idempotent.

Make the queue observable: depth, oldest pending job's age, failure rate and dead-letter count, alerting on those that mean users are affected ([SLOs & Error Budgets](/docs/operations/slos)). "The oldest job is three hours old" is the earliest signal of trouble.

## Scheduling

Recurring jobs ("every night at 02:00") have their own failure modes:

- **Overlap.** A run longer than the interval starts again before the last one ends. Take a lock on the job's name (a [transaction-level advisory lock](/docs/database/transactions-and-concurrency) works) and skip the run if it's held.
- **Missed runs.** A deploy or outage at 02:00 means no run. Decide per job whether to catch up or skip, and record the last successful run so you can tell.
- **Time zones.** Under daylight saving, 02:00 happens twice one night a year and not at all on another. A truly global job (rotate keys, vacuum a table) can run in UTC. A job tied to a customer's day can't, because "close the books at 02:00" means 02:00 where the business is. Define it in local business time with the IANA zone, compute the UTC instant for each business date, and handle a missing or repeated hour with a fixed rule (or pick an hour that exists every day). Then make the job idempotent per business date, keyed on `(job_name, tenant_id, business_on)`, so the second 02:00 on the fall-back night finds the work already done ([Time & Date Formats](/docs/data-types/time#business-dates-business-days-and-holidays)).
- **Everyone's night is the same night.** Thousands of tenants in one zone scheduling the same local hour hit the queue at once. Queue runs with per-tenant fairness so one large tenant can't delay everyone ([Multi-Tenancy](/docs/architecture/multi-tenancy#noisy-neighbors)), and size workers for that peak, not the daily average. Games see the same shape with a daily reset per region: each reset is its own local-time job, with peaks hours apart.
- **Make the scheduler enqueue, not execute.** The cron fires a job into the normal queue, so scheduled work gets the same retries, idempotency and visibility as everything else.

## Graceful Shutdown

Workers restart on every deploy. Asked to stop, a worker stops claiming, finishes the current job within a deadline, and exits. Platforms enforce the deadline: Kubernetes sends `SIGTERM`, waits a grace period (30 seconds by default), then `SIGKILL` ([Pod lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)). Keep jobs shorter than it or resumable from checkpoints. With idempotent jobs and reclaimed stuck jobs, a kill is a delay, not data loss.

## References

**Reference**

- [PostgreSQL: SELECT, The Locking Clause](https://www.postgresql.org/docs/current/sql-select.html), SKIP LOCKED for queue-like tables
- [AWS: Amazon SQS dead-letter queues](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html), parking jobs that keep failing
- [AWS: Amazon SQS visibility timeout](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html), reclaiming work from workers that die
- [Kubernetes: Pod Lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/), SIGTERM, the 30-second default grace period, then SIGKILL

**In practice**

- [Sidekiq: Best Practices](https://github.com/sidekiq/sidekiq/wiki/Best-Practices), small parameters and idempotent, at-least-once jobs
- [Brandur Leach: Transactionally Staged Job Drains in Postgres](https://brandur.org/job-drain), enqueueing jobs in the same transaction as the data
- [Michael Paquier: Postgres 9.5 feature highlight, SKIP LOCKED](https://paquier.xyz/postgresql-2/postgres-9-5-feature-highlight-skip-locked-row-level/), skipping locked rows on queue tables
