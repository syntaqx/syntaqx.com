+++
title = "Postgres Operations"
description = "Running Postgres in production: what a managed service leaves you, vacuum and bloat, wraparound, online rebuilds, partitioning, major upgrades and alerts."
category = "Database"
order = 256
tags = ["database", "postgres", "operations", "vacuum", "upgrades"]
+++

A managed Postgres takes the machine, the backups and the failover off your hands. It doesn't take the database: the tables that bloat, the transaction someone left open over a weekend, the replication slot nobody dropped, the major version that leaves support on a date printed in a calendar. Those are the failures that page people, and they're all visible weeks ahead in a handful of system views. This page is the operational side; [Database Performance](/docs/database/performance) covers queries, indexes and pooling, and [Zero-Downtime Migrations](/docs/database/zero-downtime-migrations) covers schema changes.

## Managed by Default

My default is a managed open-source Postgres: RDS or Aurora on AWS, Cloud SQL or AlloyDB on Google Cloud, Azure Database for PostgreSQL Flexible Server, or a serverless Postgres such as Neon or Supabase for smaller systems. The provider side (what each sells, how HA is built, what it costs, extended support fees) is the Hosting & Cloud book's [Managed Databases](/books/hosting-and-cloud/managed-databases) and [Serverless Postgres](/books/hosting-and-cloud/serverless-and-edge-databases#serverless-postgres) chapters. Running Postgres on your own VMs is a reasonable choice only for a team with database operators on call.

What the provider runs: the host, storage, minor-version patching in a maintenance window, automated backups and point-in-time recovery, the standby and failover. What stays yours, on every provider:

| You still own | Why the provider can't |
| --- | --- |
| Schema, queries and indexes | It can't know your access patterns ([Database Performance](/docs/database/performance)) |
| Vacuum tuning on hot tables | Default settings are generic; AWS says plainly that its defaults "are somewhat generic" and recommends tuning them for your workload ([RDS: autovacuum](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Appendix.PostgreSQL.CommonDBATasks.Autovacuum.html)) |
| Wraparound alerting | Even with RDS's adaptive autovacuum on, "transaction ID wraparound is still possible," and AWS recommends a CloudWatch alarm for it (same page) |
| Long transactions and replication slots | They're your sessions and your consumers |
| Major-version upgrades | The provider schedules a forced upgrade or bills [extended support](/books/hosting-and-cloud/managed-databases#extended-support-and-forced-upgrades); it doesn't test your application |
| Connection counts | Pool sizing is an application decision ([Connections and Pooling](/docs/database/performance#connections-and-pooling)) |
| Restore drills | A backup you've never restored is a hope ([Restores Are What Matter](/docs/operations/disaster-recovery#restores-are-what-matter)) |

## Vacuum and Bloat

Postgres never updates a row in place. An `UPDATE` or `DELETE` leaves the old version behind, because under MVCC "the row version must not be deleted while it is still potentially visible to other transactions" ([routine vacuuming](https://www.postgresql.org/docs/current/routine-vacuuming.html)). `VACUUM` removes those dead versions once no transaction can see them and marks the space reusable; it doesn't return it to the operating system except for empty pages at the end of the table. Dead versions that pile up faster than vacuum clears them are **bloat**: a table and its indexes that are larger than their live data, slower to scan, and less likely to fit in memory.

### Why Autovacuum Falls Behind

Autovacuum vacuums a table once its dead rows pass a threshold ([routine vacuuming](https://www.postgresql.org/docs/current/routine-vacuuming.html)):

```
vacuum threshold = min(autovacuum_vacuum_max_threshold,
                       autovacuum_vacuum_threshold + autovacuum_vacuum_scale_factor * reltuples)
```

The defaults are 50 rows plus 20% of the table, capped at 100 million ([autovacuum settings](https://www.postgresql.org/docs/current/runtime-config-vacuum.html)). On a 50-million-row table that's about 10 million dead rows before vacuum starts. Then it runs throttled: `autovacuum_vacuum_cost_limit` falls back to `vacuum_cost_limit` (200) with a 2 ms cost delay, and only `autovacuum_max_workers` (3 by default) run at once. A hot queue or counter table that churns its rows all day can outrun that, and so can a database with hundreds of tables competing for three workers.

The fix is per table, not global. Every threshold and cost setting is also a storage parameter:

```sql
-- A 50M-row hot table: vacuum after ~1% churn instead of 20%, and let it work faster.
ALTER TABLE jobs SET (
  autovacuum_vacuum_scale_factor = 0.01,
  autovacuum_vacuum_threshold = 1000,
  autovacuum_vacuum_cost_limit = 2000
);
```

PostgreSQL 19 adds a scoring system that decides which tables autovacuum processes first, parallel index vacuuming in autovacuum (`autovacuum_max_parallel_workers` and the per-table `autovacuum_parallel_workers`), and a `pg_stat_autovacuum_scores` view showing, per table, whether autovacuum would vacuum it and whether for wraparound ([PostgreSQL 19 release notes](https://www.postgresql.org/docs/release/19.0/); [monitoring statistics](https://www.postgresql.org/docs/current/monitoring-stats.html)).

### Measuring Dead Rows and Bloat

`pg_stat_user_tables` holds estimated live and dead rows and the last autovacuum per table, cheap enough to scrape every minute:

```sql
SELECT relname,
       n_live_tup,
       n_dead_tup,
       round(100.0 * n_dead_tup / nullif(n_live_tup + n_dead_tup, 0), 1) AS dead_pct,
       last_autovacuum,
       autovacuum_count
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 20;
```

A table whose `dead_pct` keeps climbing while `last_autovacuum` stays old is falling behind. For exact numbers on a suspect table, the [`pgstattuple`](https://www.postgresql.org/docs/current/pgstattuple.html) extension reports `dead_tuple_percent` and `free_percent`. `pgstattuple()` does a full scan under a read lock, so run it off-peak; `pgstattuple_approx()` skips all-visible pages and is the one to use on large tables. By default only members of `pg_stat_scan_tables` (and superusers) can run them, so grant that role to the monitoring user.

### What Holds Cleanup Back

Vacuum can only remove a row version that no transaction can still see. Three things keep old versions visible, and each turns vacuum into a no-op that still burns I/O:

- **Long-running and idle-in-transaction sessions.** Any open snapshot pins every row version newer than it, across the whole database. The Postgres docs point to `pg_stat_activity` rows where `age(backend_xmin)` is large. `idle_in_transaction_session_timeout` ends the worst offenders ([Timeouts](/docs/database/performance#timeouts)).
- **Replication slots.** A slot's `xmin` and `catalog_xmin` hold back cleanup, and its `restart_lsn` holds WAL on disk, until its consumer catches up. A slot for a replica or CDC pipeline that no longer exists holds both forever.
- **Replicas with `hot_standby_feedback` on.** It's off by default; turned on, it stops query cancellations on the standby but "can cause database bloat on the primary" ([replication settings](https://www.postgresql.org/docs/current/runtime-config-replication.html)).

```sql
-- Oldest snapshots
SELECT pid, usename, state, now() - xact_start AS xact_age,
       age(backend_xmin) AS xmin_age, left(query, 80) AS query
FROM pg_stat_activity
WHERE backend_xmin IS NOT NULL
ORDER BY age(backend_xmin) DESC
LIMIT 10;

-- Slots holding back vacuum or WAL
SELECT slot_name, slot_type, active,
       age(xmin) AS xmin_age, age(catalog_xmin) AS catalog_xmin_age,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS retained_wal
FROM pg_replication_slots;
```

Two settings cap the slot problem. `max_slot_wal_keep_size` (default `-1`, unlimited) lets Postgres drop WAL a lagging slot still needs, which breaks that consumer instead of filling the disk; `idle_replication_slot_timeout` (default `0`, off) invalidates slots inactive for longer than the timeout ([replication settings](https://www.postgresql.org/docs/current/runtime-config-replication.html)). My default is to set the first on every database with logical slots: a broken CDC pipeline is an incident, a full disk on the primary is an outage.

## Transaction ID Wraparound

Transaction IDs are 32 bits, and Postgres compares them modulo 2^32, so every table has to be vacuumed "at least once every two billion transactions." Vacuum does this by **freezing** old rows, marking them as visible to every transaction regardless of ID ([routine vacuuming](https://www.postgresql.org/docs/current/routine-vacuuming.html)). Autovacuum forces an aggressive anti-wraparound vacuum on any table whose oldest unfrozen ID passes `autovacuum_freeze_max_age` (200 million by default), and `vacuum_failsafe_age` (1.6 billion) makes vacuum drop its throttling to finish ([autovacuum settings](https://www.postgresql.org/docs/current/runtime-config-vacuum.html)).

When that fails, usually because something in [What Holds Cleanup Back](#what-holds-cleanup-back) stopped vacuum from freezing anything, Postgres starts warning in the logs, and once fewer than three million transactions remain it "will refuse to assign new XIDs": the database stops accepting writes. PostgreSQL 19 starts the warnings at 100 million transactions left, up from 40 million ([PostgreSQL 19 release notes](https://www.postgresql.org/docs/release/19.0/)). Nobody reads those warnings at 3 a.m., so watch the age directly:

```sql
SELECT datname, age(datfrozenxid) AS xid_age,
       mxid_age(datminmxid) AS multixact_age
FROM pg_database
ORDER BY age(datfrozenxid) DESC;
```

My thresholds: a ticket when any database's age passes 500 million (autovacuum should have frozen it at 200 million, so something is blocking it), and a page at 1 billion. The recovery steps the docs give, in order, are resolve old prepared transactions, end long-running transactions, drop stale replication slots, then run a plain `VACUUM`; not `VACUUM FULL` or `VACUUM FREEZE`, and no need for single-user mode.

## Rebuilding Without Downtime

When a table or index is already bloated, vacuum won't shrink it; the space is reusable but stays allocated. Shrinking means rewriting, and `VACUUM FULL` and `CLUSTER` hold an `ACCESS EXCLUSIVE` lock for the whole rewrite, blocking reads and writes. Three online options:

| Tool | What it rebuilds | Lock profile | Constraints |
| --- | --- | --- | --- |
| [`REINDEX CONCURRENTLY`](https://www.postgresql.org/docs/current/sql-reindex.html) | Indexes | `SHARE UPDATE EXCLUSIVE`; writes continue | Two table scans per index; not in a transaction block; not for exclusion-constraint indexes |
| [`REPACK (CONCURRENTLY)`](https://www.postgresql.org/docs/current/sql-repack.html), PostgreSQL 19 | Table and its indexes | `SHARE UPDATE EXCLUSIVE`, then `ACCESS EXCLUSIVE` only to swap files | Needs a primary key or index-based replica identity; not partitioned or unlogged tables; not in a transaction block |
| [`pg_repack`](https://reorg.github.io/pg_repack/) extension | Table and its indexes, or indexes only | Brief `ACCESS EXCLUSIVE` at start and end | Needs a primary key or a unique index on `NOT NULL` columns; about twice the table and index size in free disk |

- **Indexes first.** Index bloat is the common case, and `REINDEX INDEX CONCURRENTLY` fixes it without touching the table. If it fails, it leaves an invalid index with a `_ccnew` suffix that still costs every write; drop it and retry.
- **`REPACK` is new in PostgreSQL 19,** replacing `VACUUM FULL` and `CLUSTER` (both kept for compatibility), and its `CONCURRENTLY` option captures concurrent changes through logical decoding, so it needs a free slot under `max_repack_replication_slots` ([PostgreSQL 19 release notes](https://www.postgresql.org/docs/release/19.0/)). Read the caveats before using it: it "is not MVCC-safe" (a transaction whose snapshot predates the repack sees the table as empty afterward), it counts as one long-running transaction that holds back vacuum everywhere else, it needs free space for a full copy of the table and its indexes, and it fails if more than about 104 million rows are updated or deleted while it runs.
- **`pg_repack` until you're on 19.** Its published documentation (release 1.5.3) lists support for PostgreSQL 9.5 through 18. The project's development branch added 19 to that list in May 2026, but no release with it has shipped yet, so check before relying on it after an upgrade, and check that your provider offers it as an extension.<!-- source-gap: pg-repack-pg19 | status | a pg_repack release supporting PostgreSQL 19 (master docs list 19 since May 2026; latest release 1.5.3 stops at 18) | closes with: a pg_repack release after 1.5.3 whose docs list PostgreSQL 19 | checked: 2026-12-14 -->

All of them need disk headroom for a second copy, and all of them generate WAL that replicas and slots have to absorb; run them off-peak with replication lag on screen.

## Partitioning

Declarative partitioning splits one logical table into child tables by a key, usually time. It pays in two situations ([table partitioning](https://www.postgresql.org/docs/current/ddl-partitioning.html)):

- **Retention by dropping partitions.** Removing a month with `DROP TABLE` or `DETACH PARTITION` "is far faster than a bulk operation" and avoids the vacuum overhead of a bulk `DELETE`. For events, logs, audit trails and anything with a [retention window](/docs/building-blocks/data-retention#retention-windows), this alone justifies it. `DETACH PARTITION ... CONCURRENTLY` takes only `SHARE UPDATE EXCLUSIVE` on the parent; a plain `DROP` or `DETACH` takes `ACCESS EXCLUSIVE`.
- **Very large tables** whose queries filter on the partition key, so the planner prunes to a few partitions. The docs' rule of thumb is that the table should exceed the database server's physical memory before partitioning is worth it.

It costs:

- **Every primary key and unique constraint must include the partition key.** A `UNIQUE (email)` on a table partitioned by `created_at` isn't possible; uniqueness is per partition.
- **Queries that don't filter on the key scan every partition.** Partition by the column your hot queries already filter on, or don't partition.
- **Planning overhead.** The planner handles "up to a few thousand partitions fairly well," provided queries prune to a few; more partitions mean more planning time and memory.

I don't partition for speed alone: an index usually fixes the query that prompted the idea. I partition when retention is a dropped partition, or when the table is heading past memory and its queries all carry the key.

Someone has to create next month's partition before next month. [`pg_partman`](https://github.com/pgpartman/pg_partman) automates it: it manages time- or number-based partition sets on native declarative partitioning (PostgreSQL 14 and later), pre-creates partitions ahead of the current one (`premake`, 4 by default), and applies retention, which by default detaches old partitions rather than dropping them unless `retention_keep_table` is false ([pg_partman docs](https://pgxn.org/dist/pg_partman/doc/pg_partman.html)). Run its maintenance on a schedule and alert when it fails; a missing partition makes inserts for that range fail.

## Major-Version Upgrades

Postgres ships a major version about once a year and supports each for five years ([versioning policy](https://www.postgresql.org/support/versioning/)). PostgreSQL 19 was released on November 19, 2026, and is supported until November 19, 2031; PostgreSQL 14's support has ended. Managed services follow on their own calendar: RDS commits to a new major "within 30 days of the community release for first minor," the x.1 release, and as of this writing its calendar lists PostgreSQL 18 as its newest ([RDS release calendar](https://docs.aws.amazon.com/AmazonRDS/latest/PostgreSQLReleaseNotes/postgresql-release-calendar.html)). Upgrade on a schedule, well inside standard support, as the [Runtime Policy](/docs/development/dependencies#runtime-policy) says for every runtime.

There are two ways to move the data:

| | `pg_upgrade` (in place) | Logical replication (blue/green) |
| --- | --- | --- |
| **How** | Rewrites the catalog for the new version and reuses or copies the data files | Builds a new cluster on the new version and streams changes from the old one until cutover |
| **Downtime** | The whole upgrade; minutes with `--link`, longer when copying | Only the cutover |
| **Rollback** | Restore the pre-upgrade backup (with `--link`, the old cluster can't be started once the new one has been) | Point back at the old cluster, which is still running |
| **Watch for** | Extensions must have matching builds on the new version | DDL, sequences and large objects aren't replicated; tables need a primary key or replica identity |

**`pg_upgrade`** ([docs](https://www.postgresql.org/docs/current/pgupgrade.html)) has copy, `--link`, `--clone` and `--swap` modes; `--check` validates both clusters without changing anything and runs while the old server is up. Most optimizer statistics now carry over, and the docs recommend `vacuumdb --all --analyze-in-stages --missing-stats-only` afterward to fill in the rest. Install each extension's shared library for the new version before upgrading, and don't run `CREATE EXTENSION` on the new cluster. Cloud SQL's in-place upgrade uses `pg_upgrade`, takes a backup before and after, and deletes logical replication slots, which you recreate afterward ([Cloud SQL: in-place major upgrade](https://docs.cloud.google.com/sql/docs/postgres/upgrade-major-db-version-inplace)).

**Logical replication** keeps the old cluster serving while the new one catches up, which is the low-downtime path, but its gaps are the work ([restrictions](https://www.postgresql.org/docs/current/logical-replication-restrictions.html)): schema changes aren't replicated (freeze migrations for the duration), sequence values don't follow ongoing changes (advance them on the new cluster at cutover; PostgreSQL 19's `REFRESH SEQUENCES` needs a 19 publisher, so it helps the next upgrade, not this one), and large objects aren't replicated at all.

**RDS Blue/Green Deployments** package the second path for RDS for PostgreSQL: a green copy kept in sync, using logical replication when the green side is on a higher major version ([replication methods](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/blue-green-deployments-replication-type.html)), then a switchover that "typically takes under a minute" and keeps the endpoint names ([overview](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/blue-green-deployments-overview.html)). Its limits are the logical replication limits plus a few of its own ([limitations](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/blue-green-deployments-considerations.html)): DDL or `GRANT` on blue degrades replication and means recreating the deployment, `pg_partman` must be disabled while it runs, the green side applies changes single-threaded and can fall behind a write-heavy primary, and point-in-time recovery history doesn't carry over, so keep the old blue instance for your recovery window.

Whichever path: rehearse on a restored copy of production, run the application's test suite and the top statements from `pg_stat_statements` against it, compare plans, and read the release notes' incompatibilities section. PostgreSQL 19's, for example, recommends reindexing full-text search and `pg_trgm` indexes after upgrading ([release notes](https://www.postgresql.org/docs/release/19.0/)).

## Connections, Replicas and Failover

Pooling, transaction-mode pitfalls and pool sizing are in [Connections and Pooling](/docs/database/performance#connections-and-pooling); read-your-writes and routing reads are in [Read Replicas](/docs/database/performance#read-replicas). The operational additions:

- **Measure lag in time.** `pg_stat_replication` on the primary reports `write_lag`, `flush_lag` and `replay_lag` per standby; `replay_lag` is the one that matches what a reader sees ([monitoring statistics](https://www.postgresql.org/docs/current/monitoring-stats.html)). Alert on it against the staleness your replica readers tolerate.
- **Expect replica query cancellations.** A standby waits `max_standby_streaming_delay` (30 seconds by default) for conflicting queries before cancelling them to keep replaying ([replication settings](https://www.postgresql.org/docs/current/runtime-config-replication.html)). Long reports belong on a replica tuned for them or in the [warehouse](/docs/data/separating-production-and-analytics), not on the replica serving the app.
- **Failover is a reconnect.** A managed standby takes over behind the same endpoint, and every open connection drops ([how managed HA works](/books/hosting-and-cloud/managed-databases#how-a-managed-relational-database-works)). Clients need connect timeouts, retries with backoff on new connections, and no assumption that a session survives; [Retries & Timeouts](/docs/architecture/retries-and-timeouts) covers the client side. Trigger a failover in staging, and in production on a game day, before you rely on it.
- **Check what happens to logical slots on failover.** A CDC pipeline reads from a slot on the primary; find out from your provider whether that slot exists on the standby that takes over, and test it, before the pipeline depends on it.

## Observability

[`pg_stat_statements`](https://www.postgresql.org/docs/current/pgstatstatements.html) is the first thing to enable and the first place to look ([Measure First](/docs/database/performance#measure-first)); PostgreSQL 19 adds generic and custom plan counts to it. The rest of what to scrape, and what deserves an alert, following [Dashboards & Alerts](/docs/observability/dashboards-and-alerts#symptoms-not-causes) (page on what users feel or what will soon stop the database, ticket on the rest):

| Signal | Source | Alert |
| --- | --- | --- |
| Statement latency and error rate | Application traces, `pg_stat_statements` | Page on the SLO burn, not on the database |
| `age(datfrozenxid)` | `pg_database` | Ticket at 500M, page at 1B |
| Oldest transaction age | `pg_stat_activity.xact_start` | Ticket past your longest legitimate job |
| Retained WAL per slot, inactive slots | `pg_replication_slots` | Page before the disk fills |
| Replication lag | `pg_stat_replication.replay_lag` | Ticket past the readers' tolerance |
| Dead rows and last autovacuum on hot tables | `pg_stat_user_tables` | Ticket when dead rows keep growing |
| Connections against `max_connections` | `pg_stat_activity` count | Ticket at 80% |
| Free storage | Provider metrics | Page with days of runway left, not percent |
| Locks waiting | `pg_locks` where `NOT granted` | Ticket on sustained waits |

Export these through the provider's metrics or a Postgres exporter into the same pipeline as everything else ([Metrics](/docs/observability/metrics)), and put the queries above into the runbook each alert links to.

## Checklist

- [ ] Managed Postgres, with HA on in production and a restore drill on a schedule
- [ ] `pg_stat_statements` enabled, `pg_stat_scan_tables` granted to the monitoring role
- [ ] Per-role `statement_timeout`, `idle_in_transaction_session_timeout` set
- [ ] Per-table autovacuum settings on every hot table; dead rows charted
- [ ] `age(datfrozenxid)` alerting at 500M and 1B
- [ ] Oldest transaction and every replication slot monitored; `max_slot_wal_keep_size` set where logical slots exist
- [ ] Bloat fixed with `REINDEX CONCURRENTLY`, `REPACK (CONCURRENTLY)` or `pg_repack`, never `VACUUM FULL` on a live table
- [ ] Partitioning only for retention-by-drop or tables past memory, with partition creation automated and alerted
- [ ] Major version on the provider's calendar, upgraded well inside standard support, rehearsed on a production copy
- [ ] Replica lag alerted; failover tested from the client side

## References

**Specifications**

- [PostgreSQL 19 release notes](https://www.postgresql.org/docs/release/19.0/), release date, `REPACK` and `CONCURRENTLY`, autovacuum scoring and parallel workers, the 100-million wraparound warning, `pg_stat_statements` plan counts, sequence replication, reindexing after upgrade
- [PostgreSQL: Versioning policy](https://www.postgresql.org/support/versioning/), yearly majors, five years of support, supported versions and end dates

**Reference**

- [PostgreSQL: Routine vacuuming](https://www.postgresql.org/docs/current/routine-vacuuming.html), MVCC dead rows, the autovacuum threshold formula, freezing, wraparound limits and recovery steps
- [PostgreSQL: Automatic vacuuming settings](https://www.postgresql.org/docs/current/runtime-config-vacuum.html), defaults for thresholds, cost limits, workers, `autovacuum_freeze_max_age` and `vacuum_failsafe_age`
- [PostgreSQL: Cumulative statistics system](https://www.postgresql.org/docs/current/monitoring-stats.html), `pg_stat_user_tables`, `pg_stat_activity`, `pg_stat_replication` lag columns, `pg_stat_autovacuum_scores`
- [PostgreSQL: pgstattuple](https://www.postgresql.org/docs/current/pgstattuple.html), exact and approximate bloat measurement and the `pg_stat_scan_tables` role
- [PostgreSQL: Replication settings](https://www.postgresql.org/docs/current/runtime-config-replication.html), `max_slot_wal_keep_size`, `idle_replication_slot_timeout`, `hot_standby_feedback`, `max_standby_streaming_delay`
- [PostgreSQL: REPACK](https://www.postgresql.org/docs/current/sql-repack.html), `CONCURRENTLY` locking, restrictions and MVCC caveat
- [PostgreSQL: REINDEX](https://www.postgresql.org/docs/current/sql-reindex.html), concurrent rebuilds and recovering from a failed one
- [PostgreSQL: Table partitioning](https://www.postgresql.org/docs/current/ddl-partitioning.html), when it pays, dropping and detaching partitions, unique-key limits, partition counts
- [PostgreSQL: pg_upgrade](https://www.postgresql.org/docs/current/pgupgrade.html), modes, `--check`, statistics and extensions
- [PostgreSQL: Logical replication restrictions](https://www.postgresql.org/docs/current/logical-replication-restrictions.html), DDL, sequences and large objects
- [PostgreSQL: pg_stat_statements](https://www.postgresql.org/docs/current/pgstatstatements.html), per-statement statistics

**In practice**

- [AWS: Working with autovacuum on RDS for PostgreSQL](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Appendix.PostgreSQL.CommonDBATasks.Autovacuum.html), generic defaults, adaptive autovacuum and the wraparound alarm
- [AWS: RDS Blue/Green Deployments overview](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/blue-green-deployments-overview.html), green environments, logical replication for PostgreSQL, switchover time
- [AWS: Blue/Green limitations](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/blue-green-deployments-considerations.html), DDL and DCL, `pg_partman`, single-threaded apply, PITR reset
- [AWS: RDS for PostgreSQL release calendar](https://docs.aws.amazon.com/AmazonRDS/latest/PostgreSQLReleaseNotes/postgresql-release-calendar.html), when new majors arrive and standard support ends
- [Google Cloud: In-place major version upgrade](https://docs.cloud.google.com/sql/docs/postgres/upgrade-major-db-version-inplace), `pg_upgrade` under the hood, backups and slot deletion
- [pg_repack](https://reorg.github.io/pg_repack/), online table and index rebuilds, requirements and supported versions
- [pg_repack: development-branch docs](https://github.com/reorg/pg_repack/blob/master/doc/pg_repack.rst), PostgreSQL 19 in the supported list ahead of a release (added in [commit 2a59839](https://github.com/reorg/pg_repack/commit/2a59839f6da73220057fa64591a9073167a55fea), May 2026)
- [pg_partman](https://github.com/pgpartman/pg_partman) and its [documentation](https://pgxn.org/dist/pg_partman/doc/pg_partman.html), partition creation, `premake` and retention
