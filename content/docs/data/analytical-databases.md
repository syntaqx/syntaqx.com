+++
title = "Real-Time Analytical Databases"
nav_title = "Analytical Databases"
description = "ClickHouse, Druid, Pinot, StarRocks and DuckDB: how columnar storage and vectorized execution work, where real-time OLAP beats a warehouse, and update costs."
category = "Data Platforms"
order = 1274
tags = ["data", "olap", "clickhouse", "analytics", "observability"]
+++

A warehouse answers employees' questions and may take a few seconds and cost a few cents per query. Some questions can't wait that long or run that often: a merchant's dashboard showing today's sales by the minute, a game's live operations team watching concurrency during a launch, an on-call engineer filtering a billion log lines by customer ID, a field service dispatcher tracking every technician against plan, refreshed every few seconds, for every branch.

These workloads need fresh data, sub-second answers and high concurrency, and often serve an end customer. That is the job of a real-time analytical database. This chapter covers the two ideas underneath (columnar storage and vectorized execution), the main systems, and the price of their speed: hard updates and deletes.

## Columnar Storage

A row store keeps each row's values together, ideal for "fetch order 42 and all its fields." A column store keeps each column's values together, ideal for "sum `amount` over a billion orders." A columnar database "stores the data of each column independently," so a query reads only the columns it names; the cost is that "operations that affect whole rows become proportionally more expensive" ([ClickHouse: What is a columnar database?](https://clickhouse.com/docs/faq/general/columnar-database)).

Three effects stack:

- **Read less.** A query over 3 columns of a 60-column event table reads about a twentieth of the bytes.
- **Compress more.** Values of one type and similar distribution sit together and compress far better than mixed rows, and compression "improves query performance as local disks and network I/O are often constrained by low throughput" ([ClickHouse: Why is ClickHouse so fast?](https://clickhouse.com/docs/concepts/why-clickhouse-is-so-fast)).
- **Skip blocks.** Data sorted by a key, with a small index of where each block starts, lets the engine skip everything outside the query's range.

In ClickHouse's MergeTree, rows in each part are sorted by the `ORDER BY` key, and the primary index "does not reference individual rows but blocks of 8192 rows called granules," small enough to stay in memory ([ClickHouse: MergeTree](https://clickhouse.com/docs/engines/table-engines/mergetree-family/mergetree)).

![Plan view of one table part (a ClickHouse MergeTree part) as a grid: six column files as rows (tenant_id, occurred_at, type, match_id, region, payload) and eight granules as columns, each G1 = 8,192 rows, for a part of P1 = 8 x G1 = 65,536 rows. A sparse index row above the grid holds one mark per granule. A query filtering on tenant and time and grouping by type reads only granules 3 and 4, the highlighted R1 = 2 x G1 = 16,384 rows, and only the three columns it names, C1 = 3 of 6. The variable table computes the fraction read F1 = (2 x 3) / (8 x 6) = 12.5 percent.](/diagrams/dp-analytical-granules.svg "Columnar storage and a sparse index multiply: the query opens 3 of 6 columns and 2 of 8 granules, an eighth of the part. G1 is ClickHouse's default; the part and the query are illustrative.")

The sort key is the table's most important decision. Put the columns every query filters on first (usually tenant, then time), and the engine skips most of the data before reading a byte.

## Vectorized Execution

A classic executor pulls one row at a time through a tree of operators, paying a function call and a branch per row per operator. Over billions of rows, that overhead dominates.

Vectorized engines pass batches. In ClickHouse, operators "pass intermediate result rows in batches instead of single rows," which keeps CPU caches warm and "allows operators to apply SIMD instructions to process multiple values at once"; the plan is split into lanes, "typically one per core," so one query uses the whole machine. DuckDB is "a columnar-vectorized query execution engine": queries are still interpreted, but each operation works on a vector of values ([DuckDB: Why DuckDB](https://duckdb.org/why_duckdb)). Every system here works this way, so a report that struggles row-at-a-time runs interactively on the same hardware.

## ClickHouse

ClickHouse is my first choice: open source, fast at ingestion and queries, and operable by a small team (or bought managed).

- **MergeTree tables.** Each insert writes a new sorted part, and "insert operations create table parts which are merged by a background process with other table parts." Partitions (usually by month or day) bound merges and make dropping old data cheap. TTL rules expire rows or move them to cheaper disks, evaluated "during background merges, and not at insert time."
- **Materialized views are insert triggers.** A view "is just a trigger that runs a query on blocks of data as they're inserted into a table" and writes to a target table, often a `SummingMergeTree` or `AggregatingMergeTree` that folds partial results during merges ([ClickHouse: Incremental materialized views](https://clickhouse.com/docs/materialized-view/incremental-materialized-view)). That's how a raw event table feeds a minute-level rollup with no batch job.

```sql dialect="ClickHouse"
CREATE TABLE match_events (
  id           UUID,
  tenant_id    UUID,
  match_id     UUID,
  type         LowCardinality(String),
  region       LowCardinality(String),
  occurred_at  DateTime64(3, 'UTC')
)
ENGINE = MergeTree
PARTITION BY toYYYYMM(occurred_at)
ORDER BY (tenant_id, occurred_at)
TTL toDateTime(occurred_at) + INTERVAL 90 DAY;

CREATE TABLE match_event_minutes (
  tenant_id     UUID,
  type          LowCardinality(String),
  minute_at     DateTime('UTC'),
  event_count   UInt64
)
ENGINE = SummingMergeTree
ORDER BY (tenant_id, type, minute_at);

CREATE MATERIALIZED VIEW match_event_minutes_mv TO match_event_minutes AS
SELECT tenant_id, type, toStartOfMinute(occurred_at) AS minute_at, count() AS event_count
FROM match_events
GROUP BY tenant_id, type, minute_at;
```

The documented caveats each surprise teams in production. The view sees only inserts into the left-most source table: "Right-side tables in JOINs don't trigger updates," so a dimension joined in the view is frozen as of the insert. Creating a view doesn't process existing rows; backfill is a separate `INSERT ... SELECT`. Merges are asynchronous, so a summing table can hold several rows per key; queries re-aggregate with `sum()` and `GROUP BY` instead of trusting one row per key.

## Druid and Pinot

Apache Druid and Apache Pinot do the same job: high-concurrency queries over streams, with data queryable seconds after arrival.

**Druid** combines "ideas from data warehouses, timeseries databases, and logsearch systems." It ingests from Kafka and batch sources, and "ingested data is immediately available for querying." Data is partitioned by time first, so time-bounded queries touch only matching partitions ([Apache Druid: Introduction](https://druid.apache.org/docs/latest/design/)). Segments hold one time interval each, ideally 300 to 700 MB with about 5 million rows as a starting point ([Apache Druid: Segments](https://druid.apache.org/docs/latest/design/segments)), and the durable copy lives in deep storage (object storage or HDFS), so it "bootstraps from deep storage even if every single data server is lost." The price is more moving parts than most databases: Coordinators, Overlords, Brokers, Routers, Historicals and MiddleManagers, each a separate service ([Apache Druid: Architecture](https://druid.apache.org/docs/latest/design/architecture)).

**Pinot** "was originally built at LinkedIn to power rich interactive real-time analytics applications" such as Who Viewed Profile, targeting user-facing workloads at "hundreds of thousands of queries per second"; Uber Eats Restaurant Manager is another public example ([Apache Pinot: Introduction](https://docs.pinot.apache.org/)). Its distinguishing product feature is upserts on real-time tables, with conditions covered below.

I choose Druid or Pinot over ClickHouse when the workload is overwhelmingly time-series slicing at very high concurrency and the team can run or buy a multi-service cluster. For most companies, ClickHouse covers the same ground with less to operate.

## StarRocks

StarRocks, a Linux Foundation project, is a query engine "for sub-second analytics both on and off the data lakehouse," with a native vectorized engine, a cost-based optimizer for complex joins, upserts and deletes by primary key, and direct queries on "Apache Hive, Apache Iceberg, Delta Lake and Apache Hudi without importing" ([StarRocks on GitHub](https://github.com/StarRocks/starrocks)). It runs shared-nothing, with data on local disks for lowest latency, or shared-data, with data in object storage and stateless compute nodes that "can be added or removed within seconds" ([StarRocks: Architecture](https://docs.starrocks.io/docs/introduction/Architecture/)).

Its niche is join-heavy workloads the others handle less gracefully, and fast queries directly over [lakehouse tables](/docs/data/warehouses-and-lakes) without copying them. When dashboards need star-schema joins at interactive speed, I evaluate it alongside ClickHouse.

## DuckDB and Embedded Analytics

DuckDB is the analytical SQLite: "there is no DBMS server software to install, update and maintain," and it runs "completely embedded within a host process" ([DuckDB: Why DuckDB](https://duckdb.org/why_duckdb)). It reads Parquet and lakehouse formats through extensions and runs in the browser through WebAssembly.

Where I use it:

- **Analysts' laptops and notebooks,** querying an export or a slice of the lake without touching shared compute.
- **Tests for data models,** running transformations against fixtures in CI in seconds ([Testing](/docs/quality/testing)).
- **Small embedded analytics,** a per-tenant report computed in a service from a Parquet file, or in-app charts for SaaS customers whose data fits on one machine.
- **Pipelines' glue,** converting, sampling and validating files between stages.

It's a single-process database, not a shared server; many writers or concurrent users need one of the systems above.

## What They're Used For

**User-facing analytics.** Cloudflare serves customers' HTTP analytics dashboards from ClickHouse. Its 2018 write-up describes ingesting an average of 6 million HTTP requests per second, peaking at 8 million, on 36 ClickHouse nodes with threefold replication, replacing a PostgreSQL rollup database and a Citus cluster; the schema used materialized views and `SummingMergeTree` aggregates instead of raw logs, and the API rate limits the old system needed were removed ([Cloudflare: HTTP Analytics for 6M requests per second using ClickHouse](https://blog.cloudflare.com/http-analytics-for-6m-requests-per-second-using-clickhouse/)). The same pattern fits a payments platform's merchant dashboard, a marketplace's seller analytics or a game's player match history.

**Observability.** Logs and traces are the purest real-time OLAP workload: append-only, huge, queried by filters and aggregations. Uber moved log analytics from Elasticsearch to ClickHouse after finding over 80% of queries were aggregations; one ClickHouse node ingested 300K logs per second, about ten times an Elasticsearch node, and hardware cost fell by more than half ([Uber: Fast and Reliable Schema-Agnostic Log Analytics Platform](https://www.uber.com/blog/logging/)). [Logs](/docs/observability/logs) puts per-request detail in logs and traces; a columnar store is a strong place to keep them.

**Operational dashboards.** Live concurrency in a game, today's routes in field service, authorization rates by processor in payments: numbers operations act on within minutes, fed from the [stream](/docs/data/streaming), not a nightly batch.

## Ingestion, Updates and Deletes

These systems are fast because data is immutable, sorted and compressed. Changing a row means rewriting its block, so each system offers a compromise to design around.

- **Insert in batches.** In ClickHouse every insert is a part, and thousands of tiny inserts a second outpace merges. Batch on the client or through a buffer (or a batching Kafka consumer) into inserts of thousands of rows.
- **Model changes as new rows.** `ReplacingMergeTree` keeps the latest row per sort key, but "data deduplication occurs only during a merge," so exact answers need `FINAL` or a re-aggregation ([ClickHouse: ReplacingMergeTree](https://clickhouse.com/docs/engines/table-engines/mergetree-family/replacingmergetree)). Store an order's status as a stream of status events and derive the current state.
- **Deletes are masks, then rewrites.** ClickHouse's lightweight `DELETE` marks rows in a hidden `_row_exists` column and removes them "later, normally during background merges"; the heavyweight `ALTER TABLE ... DELETE` rewrites parts. Large deletes slow queries until merges catch up ([ClickHouse: Lightweight DELETE](https://clickhouse.com/docs/guides/developer/lightweight-delete)).
- **Druid replaces intervals.** Changing data means reindexing a time interval into a new segment version that replaces the old one, atomic per interval, not per row.
- **Pinot upserts have prerequisites.** The input stream must be partitioned by primary key, and each server keeps an in-memory map from primary key to record, about `primaryKeysCount * (sizeOfKeyInBytes + 24)` bytes ([Apache Pinot: Upsert](https://docs.pinot.apache.org/manage-data/data-import/upsert-and-dedup/upsert)).

Two design consequences. First, deduplicate on an event ID at the sort key or before ingestion, because at-least-once delivery ([Events](/docs/architecture/events)) produces duplicates. Second, plan erasure from day one: keep personal data out of hot tables where you can, partition so expiry is a partition drop, and know which delete mechanism you'll run for a [GDPR](/docs/compliance/gdpr) request and how long until the data is physically gone.

## Choosing Against a Warehouse

| | Cloud warehouse | Real-time analytical database |
| --- | --- | --- |
| Freshness | Minutes to hours, batch or micro-batch | Seconds, from the stream |
| Query latency | Seconds | Milliseconds to low seconds |
| Concurrency | Tens of analysts | Thousands of users or dashboards |
| Joins | Large, arbitrary joins are routine | Best with denormalized tables or small dimensions |
| Updates and deletes | Ordinary SQL | Designed around: versions, masks, reindexing |
| Who queries | Employees | Customers, operators, on-call engineers |
| Operating cost | Managed, metered per query or per hour | Managed or self-run, sized for peak |

My rules:

- **Start in the warehouse.** If only employees read and a few seconds is fine, a second database is just a second thing to keep correct.
- **Add a real-time store when a product feature or an operational loop needs it:** customer-facing dashboards, live operations, observability at volume. Not because a dashboard is slow; fix the model first.
- **Feed both from the same stream.** The warehouse stays the analytical system of record; the real-time store serves defined tables with their own retention.
- **Denormalize at ingestion.** Join dimensions in the stream or pipeline, so queries scan one wide sorted table.
- **Scope every query by tenant.** In user-facing analytics, the tenant leads the sort key and every query filters on it: the fastest plan and the isolation boundary ([Multi-Tenancy](/docs/architecture/multi-tenancy)).

## A Checklist

- The workload is named: who queries, how fresh, how fast, how many at once.
- The sort key starts with the columns every query filters on, usually tenant then time.
- Inserts are batched; duplicates are removed by event ID.
- Rollups are materialized views or stream aggregations, with a tested backfill path.
- Mutable state is modeled as versioned rows or events, and queries handle unmerged duplicates.
- Retention is a TTL or partition drop, and erasure has a known mechanism and time to physical deletion.
- The warehouse stays the analytical system of record; the real-time store serves defined tables.

## References

**Reference**

- [ClickHouse: What is a columnar database?](https://clickhouse.com/docs/faq/general/columnar-database), storing each column independently and the cost for whole-row operations
- [ClickHouse: Why is ClickHouse so fast?](https://clickhouse.com/docs/concepts/why-clickhouse-is-so-fast), compression, batched operators, SIMD and per-core lanes
- [ClickHouse: MergeTree](https://clickhouse.com/docs/engines/table-engines/mergetree-family/mergetree), parts and merges, sort keys, 8,192-row granules, partitions and TTL
- [ClickHouse: Incremental materialized views](https://clickhouse.com/docs/materialized-view/incremental-materialized-view), views as insert triggers and their JOIN caveats
- [ClickHouse: ReplacingMergeTree](https://clickhouse.com/docs/engines/table-engines/mergetree-family/replacingmergetree), deduplication during merges and `FINAL`
- [ClickHouse: Lightweight DELETE](https://clickhouse.com/docs/guides/developer/lightweight-delete), the `_row_exists` mask and heavyweight mutations
- [Apache Druid: Introduction](https://druid.apache.org/docs/latest/design/), immediate queryability, time partitioning and deep storage
- [Apache Druid: Architecture](https://druid.apache.org/docs/latest/design/architecture), the services and deep storage recovery
- [Apache Druid: Segments](https://druid.apache.org/docs/latest/design/segments), time-interval segments, sizing and versioned replacement
- [Apache Pinot: Introduction](https://docs.pinot.apache.org/), real-time OLAP for user-facing analytics, from LinkedIn
- [Apache Pinot: Upsert](https://docs.pinot.apache.org/manage-data/data-import/upsert-and-dedup/upsert), primary keys, stream partitioning and memory cost
- [StarRocks on GitHub](https://github.com/StarRocks/starrocks), vectorized engine, cost-based optimizer, primary key upserts and lakehouse queries
- [StarRocks: Architecture](https://docs.starrocks.io/docs/introduction/Architecture/), frontends, backends and shared-data compute nodes
- [DuckDB: Why DuckDB](https://duckdb.org/why_duckdb), in-process analytics and columnar-vectorized execution

**In practice**

- [Cloudflare: HTTP Analytics for 6M requests per second using ClickHouse](https://blog.cloudflare.com/http-analytics-for-6m-requests-per-second-using-clickhouse/), user-facing analytics on ClickHouse aggregates (2018)
- [Uber: Fast and Reliable Schema-Agnostic Log Analytics Platform](https://www.uber.com/blog/logging/), moving log analytics from Elasticsearch to ClickHouse (2021)
