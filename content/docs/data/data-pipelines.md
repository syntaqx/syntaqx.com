+++
title = "Data Pipelines & Analytics"
nav_title = "Data Pipelines"
description = "Moving production data into analytics without breaking either: CDC, ELT, tested transformations, replayable pipelines, contracts and one definition per metric."
category = "Data Platforms"
aliases = ["architecture/data-pipelines"]
order = 1276
tags = ["data", "analytics", "pipelines", "cdc", "warehouse"]
+++

Every company eventually asks questions its production database wasn't built to answer: revenue by cohort, conversion by channel, churn by plan. How you answer them decides whether analytics becomes a trusted part of how the company runs or a pile of dashboards nobody believes. The difference is almost never the tools; it's whether the pipeline is treated as software, with contracts, tests, owners and the ability to rebuild from scratch.

This doc covers the pipeline from one to the other. Why analytics never queries production, and where read replicas stop helping, is in [Separating Production from Analytics](/docs/data/separating-production-and-analytics); which store to load into is in [Warehouses, Lakes & Lakehouses](/docs/data/warehouses-and-lakes). Product events sent from clients follow their own rules in [Event Design & Instrumentation](/docs/telemetry/event-design).

## ELT, Not ETL

The old pattern was ETL: extract, transform in a pipeline tool, load the result. The modern default is ELT: load the raw data as-is, then transform it inside the warehouse with SQL. Warehouses made compute cheap, and keeping the raw data changes what's possible: when a transformation has a bug, you fix the SQL and rebuild from the raw layer. With ETL, the raw data was never kept, and the bug is baked into history.

The layers I use:

- **Raw:** exactly what the source sent, append-only, never edited. The audit trail and the rebuild source.
- **Staging:** one model per source table, cleaned up: renamed columns, cast types, deduplicated, nothing joined.
- **Marts:** facts and dimensions (`fct_orders`, `dim_customers`) built from staging, the only layer dashboards and analysts query. Rollups like daily revenue are metrics computed from them ([One Definition per Metric](#one-definition-per-metric)); their shape is in [Modeling Analytical Data](/docs/data/data-modeling).

The exception to "keep raw" is sensitive fields you shouldn't hold at all, which are dropped or tokenized before loading (see Privacy below).

## Change Data Capture

Rows leave an application database one of two ways. Scheduled queries (`WHERE updated_at > last_run`) are simple and fine for small tables, but they miss hard deletes and intermediate states, depend on every write updating `updated_at`, and put scan load on production.

**Change data capture (CDC)** reads the database's own replication log, so it sees every insert, update and delete, in commit order, with almost no load. In PostgreSQL, that's logical decoding through a replication slot; Debezium is the standard open-source connector, and most managed ingestion tools do the same underneath.

The operational catch is the replication slot: PostgreSQL retains every WAL segment the slot hasn't confirmed, so a stalled or abandoned connector makes the primary's disk grow until it fills. Monitor slot lag, alert on it well before disk is at risk, and set `max_slot_wal_keep_size` so a dead consumer costs you a resync instead of an outage.

CDC exports your tables, which means it exports your schema. For data other teams depend on, [domain events](/docs/architecture/events) through an outbox are a deliberate contract instead of your internal columns. CDC for your own analytics, events between teams.

## Transformations Are Code

The transformations between raw and marts are the business logic of analytics: what counts as an active user, how refunds affect revenue, which orders are test orders. They live in a repository as SQL models, reviewed, tested in CI and deployed like any other code. dbt made this standard, and the practices matter more than the tool.

- **Models are `SELECT` statements** that build on other models, so the dependency graph is explicit and the tool can build them in order.
- **Every model is tested.** At minimum, primary keys are `unique` and `not_null`, foreign keys satisfy `relationships`, and status columns hold `accepted_values`. A test is a query that returns failing rows; zero rows passes.
- **Business rules get their own tests.** Revenue is never negative; every order in the mart has a customer; daily totals reconcile with the payments ledger within a tolerance. These catch what schema tests can't.
- **CI builds changed models against a sample** and runs their tests before merge, the same [testing](/docs/quality/testing) discipline as application code.
- **Incremental models for large tables,** processing only new data on each run, with a full rebuild available and exercised regularly so it still works when you need it.

A dashboard querying a raw table with its own joins and filters will drift from every other definition of the same thing.

## Pipelines Must Be Replayable

A pipeline that can only run forward is one bug away from permanently wrong data. Design every step so you can rerun it for any time range and get the same result:

- **Idempotent writes.** A run for a date partition replaces that partition (or merges on a key), never appends. Running it twice produces the same data as running it once, exactly the property [background jobs](/docs/architecture/background-jobs) need, for the same reason: retries happen.
- **Partitioned by event time**, not load time, so late-arriving data lands in the right place and a backfill touches only the affected partitions.
- **Parameterized by interval.** Each run processes "the data for this interval," given as input, not "everything since the last run," which can't be reproduced.
- **Deterministic.** No `now()` inside transformations; the interval is the clock.

With those, a backfill is routine: fix the logic, rerun the range, and the corrected data replaces the wrong data. Without them, every backfill is a bespoke script and a prayer.

## Data Contracts

The most common pipeline failure isn't in the pipeline. It's upstream: an application team renames a column, changes a status value or starts sending a field as a string, and every downstream model breaks, often silently.

A **data contract** is the producing team's explicit promise about what it publishes: the schema, what each field means, the allowed values, the freshness, and how changes are announced. It's an API contract for data, treated the same way:

- **Enforced in the producer's CI.** A schema change that breaks the contract fails the producer's build, not the consumer's dashboard a week later.
- **Versioned with a compatibility policy**, the same rules as [event schema evolution](/docs/architecture/events): additive changes are free; breaking ones need a new version and a migration window.
- **Owned.** Every published dataset has a named owning team, the one that gets paged when it's late or wrong.

For a small company, the lightweight version is enough: the tables analytics reads are documented, owned, and changes to them are reviewed by someone who knows what reads them.

## Quality and Freshness

Data is wrong in quieter ways than services are down. Nobody gets an error page; someone gets a wrong number in a board deck. So the pipeline needs the same reliability practices as a service:

- **Freshness SLOs** per important dataset: "the revenue mart is no more than 2 hours behind." Measure it, alert on it, and report it, as with any [SLO](/docs/operations/slos).
- **Volume checks:** a day with 40% fewer orders than the trailing average is either a real event or a broken ingest, and a human should find out which before a dashboard does.
- **Tests block publication.** When a model's tests fail, consumers keep the last good version rather than getting the broken one. Wrong data published confidently is worse than stale data clearly labeled.
- **Lineage**, so when a source breaks you know every model and dashboard it affects, and when a number looks wrong you can trace where it came from.

## Orchestration and Backfills

An orchestrator runs the steps in order, retries failures, backfills ranges and shows what ran when. Whatever you choose, tasks are idempotent and parameterized by interval, the orchestrator holds no business logic, and retries, alerting and ownership are set per pipeline rather than left to defaults.

**Scheduling and dependencies.** Three shapes cover most teams:

- **Apache Airflow** is the long-established choice, pipelines as DAGs of tasks in Python. Its assets are "a logical grouping of data," and a producer task's asset update can schedule the downstream DAGs that consume it, instead of each DAG guessing when its input is ready from the clock ([Airflow: Assets](https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/assets.html)).
- **Dagster** models pipelines around the data assets they produce, with partitions built in, so which days of a table are built is something the tool tracks ([Dagster: Backfilling data](https://dagster.io/docs/guides/build/partitions-and-backfills/backfilling-data)).
- **Warehouse-native scheduling** covers simpler setups. Snowflake task graphs run tasks "in parallel or in series" from a root task's schedule ([Snowflake: Introduction to tasks](https://docs.snowflake.com/en/user-guide/tasks-intro)); BigQuery scheduled queries "automate recurring GoogleSQL workloads," each on its own schedule ([BigQuery: Scheduling queries](https://docs.cloud.google.com/bigquery/docs/scheduling-queries)). Once one query depends on another, I'd move the order into dbt or an orchestrator rather than chain schedules by time.

My default: dbt owns the order of the models, since it already knows the graph, and the orchestrator owns everything around it: ingestion, the dbt run, exports and alerts.

**Freshness has a threshold, an alert and an owner.** The SLO in [Quality and Freshness](#quality-and-freshness) needs a check that fires. dbt's freshness config sets `warn_after` and `error_after` per source table, reading a `loaded_at_field` or the warehouse's metadata ([dbt: freshness](https://docs.getdbt.com/reference/resource-properties/freshness)). I set the error threshold at the SLO, route it to the owning team, and also alert when a scheduled run didn't happen at all: a scheduler that stopped scheduling fails nothing.

**Backfills run by partition.** A backfill is the same job over a past range, one partition at a time, each run replacing its partition. The tools support it directly. Airflow creates runs for a date range from the CLI, the REST API or the UI, rerunning only missing runs, missing and failed ones, or all of them, and a backfill's `max_active_runs` is "the primary lever" for keeping it from crowding out scheduled work ([Airflow: Backfill](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/backfill.html)). Dagster launches one run per partition by default, or a single run over the whole range when the asset's `backfill_policy` is `single_run`, which suits engines like Snowflake or Spark that parallelize on their own ([Dagster: Backfilling data](https://dagster.io/docs/guides/build/partitions-and-backfills/backfilling-data)). BigQuery scheduled queries can be run manually over a date range of historical data.

**The incremental strategy decides what a rerun does.** dbt supports `append`, `merge`, `delete+insert`, `insert_overwrite` and `microbatch`, with support varying by adapter ([dbt: Incremental strategy](https://docs.getdbt.com/docs/build/incremental-strategy)):

- **`append`** only adds rows, so rerunning a range duplicates it. I keep it away from anything a backfill might touch.
- **`merge`** upserts on a `unique_key`, so a rerun updates rows instead of duplicating them, as long as the key really is unique.
- **`insert_overwrite`** replaces "entire partitions with new data" and overwrites "only the affected partitions, not the whole table," on BigQuery, Spark, Databricks, Snowflake, Athena and ClickHouse: the partition replacement above, as one config.
- **`microbatch`** (dbt 1.9 and later) splits the model into batches by an `event_time` column, with a `batch_size` of hour, day, month or year, and treats each batch as "independent and idempotent." `dbt run --event-time-start ... --event-time-end ...` backfills a range, `dbt retry` reruns only the failed batches, and `lookback` (default 1) reprocesses recent batches for late-arriving rows ([dbt: Microbatch](https://docs.getdbt.com/docs/build/incremental-microbatch)). It's my default for large event-time facts.

**Reprocess or patch.** When the logic was wrong, reprocess: fix the model and backfill the affected partitions, so corrected history comes from the same code as tomorrow's data. When the source sent bad data, correct it at the source or with a correction record in raw, then reprocess downstream. A hand-written `UPDATE` on a mart is undone by the next rebuild, so a correction that has no source goes in a reviewed correction table (a dbt seed, a staging override) that the models read. The exception is closed periods that paid someone: they stay frozen, and corrections post as adjustments ([Versions, Stamps and Frozen Periods](#versions-stamps-and-frozen-periods)).

## Privacy and Retention

Analytics copies data, and every copy is in scope for your [privacy obligations](/docs/compliance/gdpr). The warehouse often ends up holding the most complete, least protected copy of customer data in the company.

- **Minimize at ingestion.** Don't load fields analytics doesn't need. Hash or tokenize identifiers that are only needed for joins. Card data never enters the warehouse in any form; see [Sensitive Data](/docs/security/sensitive-data).
- **Classify columns** ([Data Governance & Access](/docs/data/data-governance#classifying-personal-data) has the classes), and use the warehouse's column-level access controls and masking so most analysts see aggregates or masked values.
- **Erasure has to reach the warehouse,** including raw tables, snapshots and exports ([Data Retention](/docs/building-blocks/data-retention)).
- **Raw data has retention too,** the tension with "keep everything for rebuilds." Keep raw history as long as you can justify, partitioned by time so expiring it is cheap, and document the window.

## One Definition per Metric

The final failure mode is organizational: finance's revenue number doesn't match the product dashboard's, and the meeting is spent arguing which is right. Both are "right" by their own SQL.

Define each important metric once, in code: a semantic or metrics layer, or at minimum one mart model per metric with its definition next to it, and every dashboard reads from that. Changing what "active user" means is then a reviewed pull request, not a silent edit to one dashboard. A short list of company metrics with owners and written definitions does more for trust in data than any tool purchase.

### What a Definition Contains

"Churn rate" is not a definition. Two honest teams computing it will disagree on five points, and a definition settles each one:

- **The unit.** Customers, subscriptions, seats or accounts. Stripe counts "a customer with multiple active subscriptions" as "a single active subscriber" ([Stripe: Billing analytics](https://docs.stripe.com/billing/subscriptions/analytics)); a report that counts subscriptions will show a customer who cancels two plans as two churns.
- **The numerator and the denominator.** Stripe divides churned subscribers by subscribers at the start of the period plus new subscribers in it; dividing by the starting count alone gives a higher number from the same data.
- **Inclusion rules.** Free plans, trials, test accounts, internal users, refunds, discounts. Stripe even lets the account choose whether discounts reduce MRR and whether a subscriber is active at the start of the subscription or at the first payment, which makes those settings part of the definition.
- **The clock.** Which timestamp places an event in a period (created, completed, paid, settled), and which duration a rate is measured over (clocked-in hours, scheduled hours, calendar days).
- **An owner,** who approves changes and answers when the number looks wrong.

### Versions, Stamps and Frozen Periods

Once a metric decides money (a commission, a bonus, a royalty, a revenue share, an SLA credit, a [usage-based invoice](/docs/money/usage-based-billing)), its definition is a contract, and someone will dispute it.

- **Version every definition.** The SQL or YAML lives in version control with an author, a reviewer, an effective date and a reason. Settings that change a metric without touching code (a threshold, a weighting, an attribution window) are logged with who changed them, when, and the before and after values.
- **Stamp outputs with the version.** Every row a payout, scorecard or invoice reads carries the definition version that built it, so a disputed number can be recomputed exactly as it was.
- **Freeze what was paid.** A closed period's figures are snapshotted, not recomputed from live data on each read. A late correction (a refund after payroll, a callback linked after the commission run) posts as an adjustment to the next open period, with a reference to the record it corrects, the same way a [ledger](/docs/money/payment-states) corrects with new entries rather than edits.
- **Log manual overrides.** Excusing a late delivery for weather or reclassifying a cancellation reason changes someone's pay. Each override is an attributed action with a reason, reviewable by someone other than the person it benefits.

### Assign the Business Date Once

Every metric with a period needs a date, and the date is local to the business: a sale at 23:30 in Chicago belongs to that day's report, not tomorrow's UTC one. Assign the business date once, in the location's time zone, at the staging or mart layer ([Time & Date Formats](/docs/fundamentals/time#business-dates-business-days-and-holidays)), and have every metric group by that column. The alternative is the bug Stripe documents in its own product: prebuilt reports "use UTC" while charts use the account's time zone, "so monthly totals may not match exactly."

### Reconcile to the Source

A metric is only as complete as the pipeline under it. Run daily checks that the warehouse's counts (completed orders, payments, active subscriptions) match the source system's own totals for the same business date; a gap means the pipeline dropped or duplicated changes, and it surfaces before a payout uses the number.

The classic hole is deletes. Log-based CDC "can capture deletes" and needs no "Last Updated" column ([Debezium: Features](https://debezium.io/documentation/reference/stable/features.html)); a polling extract or a vendor connector's incremental sync that doesn't capture deletes never learns that a row is gone. A hard-deleted cancelled order then stays in the warehouse as a live one, and the completion rate quietly rises. When you sync from a system you don't control, check per table whether deletes are captured, and for tables where they aren't, schedule periodic full re-imports to find what disappeared.

For a worked set of metric definitions with formulas, see [Operating Metrics](/books/field-operations/operating-metrics).

## References

**Reference**

- [PostgreSQL: Logical replication](https://www.postgresql.org/docs/current/logical-replication.html), publications, subscriptions and replication slots
- [PostgreSQL: Replication settings](https://www.postgresql.org/docs/current/runtime-config-replication.html), `max_slot_wal_keep_size` caps the WAL a slot can retain (unlimited by default)
- [Debezium: Features](https://debezium.io/documentation/reference/stable/features.html), log-based CDC captures deletes and old record state without a "Last Updated" column
- [Stripe: Billing analytics](https://docs.stripe.com/billing/subscriptions/analytics), published metric definitions with units, denominators, configurable inclusion rules and the UTC report caveat
- [Debezium: PostgreSQL connector](https://debezium.io/documentation/reference/stable/connectors/postgresql.html), logical decoding, initial snapshots, and WAL retained by replication slots
- [dbt: Data tests](https://docs.getdbt.com/docs/build/data-tests), the `unique`, `not_null`, `accepted_values` and `relationships` tests, and tests as queries for failing rows
- [dbt: Incremental models](https://docs.getdbt.com/docs/build/incremental-models), processing only new data on each run
- [Apache Airflow: DAGs](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dags.html), pipelines as dependency graphs of tasks
- [Dagster](https://dagster.io/docs), orchestration around data assets
- [Apache Airflow: Assets](https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/assets.html), asset updates scheduling downstream DAGs
- [Apache Airflow: Backfill](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/backfill.html), date-range backfills, reprocess options and `max_active_runs`
- [Dagster: Backfilling data](https://dagster.io/docs/guides/build/partitions-and-backfills/backfilling-data), one run per partition or a single run over a range
- [Snowflake: Introduction to tasks](https://docs.snowflake.com/en/user-guide/tasks-intro), scheduled tasks and task graphs
- [BigQuery: Scheduling queries](https://docs.cloud.google.com/bigquery/docs/scheduling-queries), recurring queries and manual runs over a historical date range
- [dbt: Incremental strategy](https://docs.getdbt.com/docs/build/incremental-strategy), `append`, `merge`, `delete+insert`, `insert_overwrite` and `microbatch`, and adapter support
- [dbt: Microbatch](https://docs.getdbt.com/docs/build/incremental-microbatch), `event_time` batches, targeted backfills, `dbt retry` and `lookback`
- [dbt: freshness](https://docs.getdbt.com/reference/resource-properties/freshness), `warn_after`, `error_after` and `loaded_at_field`

**In practice**

- [Google SRE Workbook: Data processing pipelines](https://sre.google/workbook/data-processing/), freshness SLOs and idempotent mutations for pipelines
- [datacontract.com](https://datacontract.com/), data contracts and the Open Data Contract Standard, a Linux Foundation project
