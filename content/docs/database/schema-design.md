+++
title = "Schema Design"
description = "Designing OLTP Postgres tables: normalization, constraints as the last line of defense, enums, JSONB, deletes, nulls, join tables and generated columns."
category = "Database"
order = 257
tags = ["database", "postgres", "schema", "constraints", "jsonb"]
+++

A schema outlives every service that talks to it, so it's the one place a rule holds for all of them: rewritten code, a second service, an analyst's SQL console. Most schema problems are mundane: a fact stored twice, a rule enforced in one code path, a `NULL` that means three things. This page covers tables in a transactional Postgres database. Other pages own names and column types ([Database Naming Conventions](/docs/database/naming-conventions)), keys ([Identifier Conventions](/docs/fundamentals/identifier-conventions)), history ([Effective Dating & History](/docs/database/temporal-data)), money columns ([Money & Amounts](/docs/money/amounts#storage)) and `tenant_id` ([Multi-Tenancy](/docs/architecture/multi-tenancy#enforce-it-in-the-database)).

## Normalize by Default

Each fact lives in one place: a customer's email on `customers`, not copied onto every order. When it changes, one row changes, and no query can read a stale copy. That's roughly third normal form: "a non-key field must provide a fact about the key, the whole key, and nothing but the key" (William Kent, [Third normal form](https://en.wikipedia.org/wiki/Third_normal_form)). In design reviews I ask "if this value changes, how many rows change?" and expect one.

Denormalizing is a decision with a cost, made for a reason I can name:

- **A measured read path needs it.** A counter (`comment_count` on `posts`) or a copied column that saves a join on the hottest query, after [Database Performance](/docs/database/performance) shows the join is the cost. The copy is updated in the source's transaction, or derived and allowed to lag, and the page says which.
- **It's a different fact, not a copy.** The price on an order line is what the customer agreed to at checkout, not the product's current price. Storing it is correct modeling ([Snapshots](/docs/database/temporal-data#snapshots)).
- **It's for analytics.** Wide, denormalized tables belong in the warehouse, built from the normalized source ([Modeling Analytical Data](/docs/data/data-modeling)), not in the database that takes writes.

"Joins are slow" isn't a reason. Postgres is built for joins on indexed keys; measure the query before reshaping the schema around it.

## Constraints Are the Last Line of Defense

Application validation is for good error messages; constraints are for correctness. I write both, because application checks can't see every writer:

- **Concurrent requests.** Two signups check that `alice@example.com` is free, both see no row, both insert. Only a unique constraint fails the second. The same race breaks any check-then-write rule ([Transactions & Concurrency](/docs/database/transactions-and-concurrency)).
- **Other writers.** Backfills, scripts, a second service, an import, someone in a console during an incident. None run the API's validation.
- **Bugs.** A code path added next year that forgets the check. The database doesn't forget.

| Constraint | Enforces | Use it for |
| --- | --- | --- |
| `NOT NULL` | A value is present | Most columns. Postgres's own docs: "In most database designs the majority of columns should be marked not null" |
| `CHECK` | A rule about the row's own values | Ranges (`amount > 0`), allowed values, lengths, one column required when another is set |
| `UNIQUE` | No two rows share a value | Natural keys, emails per tenant, idempotency keys |
| `FOREIGN KEY` | The referenced row exists | Every relationship |
| `EXCLUDE` | No two rows conflict under an operator | Overlapping time ranges, double bookings |

```sql
CREATE TABLE payments (
  id          UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id   UUID NOT NULL REFERENCES tenants (id),
  customer_id UUID NOT NULL REFERENCES customers (id),
  amount      BIGINT NOT NULL CONSTRAINT payments_amount_check CHECK (amount > 0),
  currency    CHAR(3) NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending'
    CONSTRAINT payments_status_check
    CHECK (status IN ('pending', 'authorized', 'captured', 'failed', 'voided')),
  captured_at TIMESTAMPTZ,
  CONSTRAINT payments_captured_at_check
    CHECK ((status = 'captured') = (captured_at IS NOT NULL))
);
```

The last check is the kind application code gets wrong: a captured payment always has a capture time, and nothing else does. One line replaces a rule every writer must remember.

Postgres reports a violation with an SQLSTATE in class 23 (`23505` unique_violation, `23503` foreign_key_violation, `23514` check_violation, `23P01` exclusion_violation) and the constraint's name in its own field, so code can map it without parsing the message ([Error codes](https://www.postgresql.org/docs/current/errcodes-appendix.html)). Another reason to name constraints ([Naming Conventions](/docs/database/naming-conventions#constraints-and-indexes-have-predictable-names)): `payments_amount_check` maps to a clear `422`, a unique violation on a natural key to a `409` ([Error Responses](/docs/requests/error-responses)).

### What Each One Doesn't Do

- **`CHECK` sees only the current row.** "PostgreSQL does not support `CHECK` constraints that reference table data other than the new or updated row being checked." A check that calls your own function isn't rechecked when the function changes: Postgres "will not notice if there are rows in the table that now violate the `CHECK` constraint" ([Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)). Rules across rows need unique or exclusion constraints, or a serializable transaction.
- **`UNIQUE` lets nulls through.** By default "two null values are not considered equal," so any number of rows can have a null in a constrained column. Add `NULLS NOT DISTINCT` when one null should be the limit ([Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)).
- **Foreign keys don't index the child.** The declaration "does not automatically create an index on the referencing columns," and deleting a parent without one scans the child table ([Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)). Index every foreign key column ([Naming Conventions](/docs/database/naming-conventions#keys)).
- **Exclusion constraints need GiST.** GIN can't back one, and B-tree or hash add nothing over a unique constraint, "so in practice the access method will always be GiST or SP-GiST" ([CREATE TABLE](https://www.postgresql.org/docs/current/sql-createtable.html)). Equality on a plain column inside one needs `btree_gist`; worked examples are effective-dated rows ([Effective Dating & History](/docs/database/temporal-data)) and bookings ([Exclusion Constraints for Time](/docs/building-blocks/reservations-and-holds#exclusion-constraints-for-time)).

### What a Delete Does to Children

The foreign key's `ON DELETE` action is a design decision. The default, `NO ACTION`, fails a delete that leaves children dangling, unless the check is deferred and later commands in the transaction fix the references; `RESTRICT` prevents the delete and can't be deferred; `CASCADE` deletes the children; `SET NULL` and `SET DEFAULT` detach them ([Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)).

My default is `NO ACTION`. `CASCADE` is for rows that mean nothing without the parent: a draft cart's line items, a user's notification preferences. It never reaches financial or audited records, which are kept on purpose ([Data Retention & Deletion](/docs/building-blocks/data-retention#erasure-vs-append-only-records)). A cascade three tables deep is a delete nobody reviewed.

## Enums, Lookup Tables and CHECK

For a fixed value set, [Naming Conventions](/docs/database/naming-conventions#enumerations) defaults to `TEXT` with a `CHECK` constraint; the Postgres docs for the alternative show why.

A native `ENUM` can add values (`ALTER TYPE ... ADD VALUE`) and rename them (`RENAME VALUE`), but "Existing values cannot be removed from an enum type, nor can the sort ordering of such values be changed, short of dropping and re-creating the enum type" ([Enumerated types](https://www.postgresql.org/docs/current/datatype-enum.html)). An added value also can't be used in the transaction that added it: "the new value cannot be used until after the transaction has been committed" ([ALTER TYPE](https://www.postgresql.org/docs/current/sql-altertype.html)), which trips migration tools that run a migration and its data change in one transaction. Status sets shrink as often as they grow, and a `CHECK` is replaced like any constraint, with `NOT VALID` on a live table ([Lock-Aware DDL](/docs/database/zero-downtime-migrations#lock-aware-ddl)).

| Choose | When |
| --- | --- |
| `TEXT` + `CHECK` | The values are code: the application branches on them, and a new value ships with a deploy |
| Lookup table + foreign key | The values are data: a label, ordering, active flag or per-tenant variants, changed without a deploy |
| Native `ENUM` | Rarely. A value set that never shrinks, where the type's own ordering is useful |

A lookup table keyed by a readable code (`country_code TEXT REFERENCES countries (code)`) keeps rows legible without a join; it doesn't need a UUID.

## JSONB: Where It Fits

Postgres says "most applications should prefer to store JSON data as `jsonb`" over `json`, and that even flexible documents should "have a somewhat fixed structure" ([JSON types](https://www.postgresql.org/docs/current/datatype-json.html)). A `jsonb` column earns its place when the database stores a structure it doesn't need to reason about:

- **Payloads kept as received:** webhook bodies, a vendor's API response, a request snapshot for an [audit trail](/docs/building-blocks/audit-trails).
- **Sparse, per-tenant or per-type attributes,** validated against a definitions table ([Custom Fields](/docs/building-blocks/custom-fields)).
- **Settings or preferences** read and written whole by one part of the code.

It's a schema in disguise when any of these holds:

- **Every row has the key.** Then it's a column, with a type and `NOT NULL`.
- **You join on a value inside it,** or it holds another row's ID. A foreign key can't reach into JSON, so the reference can dangle.
- **Most queries filter, sort or aggregate on it.** Typed columns get statistics, B-tree indexes and constraints; extracted JSON values need a cast in every query and an expression index each.
- **Different code updates different keys concurrently.** "Any update acquires a row-level lock on the whole row," and the docs suggest each document be "an atomic datum" that can't "reasonably be further subdivided into smaller datums that could be modified independently" ([JSON types](https://www.postgresql.org/docs/current/datatype-json.html)).

Constraints still apply: `CHECK (jsonb_typeof(settings) = 'object')` keeps a scalar or array out of a column the code treats as an object.

**Indexing.** A GIN index makes containment queries fast across every key. The default `jsonb_ops` supports containment (`@>`), key-exists (`?`, `?|`, `?&`) and jsonpath operators; `jsonb_path_ops` drops key-exists but is "usually much smaller" and often faster ([JSON types](https://www.postgresql.org/docs/current/datatype-json.html)). A key queried by range or sorted on gets a B-tree expression index on the extracted, cast value. Worked examples: [Indexing and Querying](/docs/building-blocks/custom-fields#indexing-and-querying).

## Deleting: Soft, Hard or Archived

| | Soft delete (`deleted_at`) | Hard delete | Archive table |
| --- | --- | --- | --- |
| Live queries | Must filter every time | Nothing to filter | Nothing to filter |
| Undo | Clear the column | From backups only | Move the row back |
| Unique constraints | Need partial indexes | Work as written | Work as written on the live table |
| Personal data | Still held | Gone | Still held |
| Use for | A short undo window | Past retention, erasure | Rows kept for record but rarely read |

[Data Retention & Deletion](/docs/building-blocks/data-retention#soft-vs-hard-delete) owns the policy: soft delete is a timestamp followed by a scheduled purge, and it isn't deletion for privacy purposes. The schema problems `deleted_at` brings:

- **Uniqueness.** `UNIQUE (tenant_id, email)` blocks a user who deleted their account from signing up again, because the soft-deleted row still holds the email. Enforce uniqueness over live rows with a partial unique index, which "enforces uniqueness among the rows that satisfy the index predicate, without constraining those that do not" ([Partial indexes](https://www.postgresql.org/docs/current/indexes-partial.html)). A foreign key can't point at that index (referenced columns must be a unique or primary key constraint "or be the columns of a non-partial unique index" ([CREATE TABLE](https://www.postgresql.org/docs/current/sql-createtable.html))), so foreign keys reference `id`, never the natural key.

```sql
CREATE UNIQUE INDEX CONCURRENTLY customers_tenant_id_email_key
  ON customers (tenant_id, email)
  WHERE deleted_at IS NULL;
```

- **Foreign keys don't know.** A new order can reference a soft-deleted customer, and `ON DELETE` never fires. The application decides what a soft-deleted parent means for its children and enforces it in the transaction that sets `deleted_at`.
- **Every query carries the filter.** One forgotten `WHERE deleted_at IS NULL` shows deleted data. A view over live rows, or row-level security that hides them, takes the filter out of individual queries.
- **Privacy.** The row holds personal data until the purge runs, so the purge is part of the design ([Erasure Requests](/docs/building-blocks/data-retention#erasure-requests)).

My default is a hard delete, soft delete only where users get an undo, and an archive table for rows that must be kept but leave the hot path: closed tickets after a year, completed jobs. An archive move is one statement in one transaction ([WITH queries](https://www.postgresql.org/docs/current/queries-with.html)):

```sql
WITH moved AS (
  DELETE FROM jobs
  WHERE finished_at < NOW() - INTERVAL '90 days'
  RETURNING *
)
INSERT INTO jobs_archive
SELECT * FROM moved;
```

Run it in batches like any backfill ([Backfills](/docs/database/zero-downtime-migrations#backfills)). For very large, time-ordered tables, dropping or detaching old partitions does the job without row-by-row deletes ([Partitioning](/docs/database/postgres-operations#partitioning)).

## Null or a Default

`NULL` means no value: unknown, or not applicable. A column is nullable only when that state is real and the code handles it; otherwise it's `NOT NULL`, with a default when there's a natural starting value.

- **Counts and flags start somewhere.** `retry_count INTEGER NOT NULL DEFAULT 0`, `is_archived BOOLEAN NOT NULL DEFAULT false`. A nullable count makes every sum handle a third case ([Naming Conventions](/docs/database/naming-conventions#types-follow-from-the-name) on booleans).
- **No sentinel values.** An empty string for "no middle name", `0` for "no limit", `1970-01-01` for "never" look like real values to any query that doesn't know the convention. Use `NULL` for absence, with one meaning.
- **One null, one meaning.** If `NULL` could mean "not asked yet" or "asked and declined", use a status column plus the value.
- **Nullable timestamps are states.** `captured_at` is null until capture; the `CHECK` above ties it to the status.

A comparison with a null yields null, so `WHERE status <> 'failed'` silently skips rows whose status is null; `IS DISTINCT FROM` treats null as a value ([Comparison operators](https://www.postgresql.org/docs/current/functions-comparison.html)).

Adding a `NOT NULL` column with a constant default to a large table is cheap on current Postgres; adding the constraint to an existing column takes steps ([Lock-Aware DDL](/docs/database/zero-downtime-migrations#lock-aware-ddl)).

## Text and Timestamps

**Text is `TEXT`.** The Postgres docs say "There is no performance difference among these three types" (`text`, `varchar(n)` and `char(n)`), apart from padding and a length check, and that `char(n)` "is usually the slowest of the three" ([Character types](https://www.postgresql.org/docs/current/datatype-character.html)). `varchar(n)` is also inconsistent: an over-length insert errors, but an explicit cast to `varchar(n)` truncates "without raising an error." A real limit is a named `CHECK` on `char_length`, replaceable without changing the column type ([Naming Conventions](/docs/database/naming-conventions#types-follow-from-the-name)); whether to count bytes or characters is in [Limits and Truncation](/docs/fundamentals/text-and-unicode#limits-and-truncation). The PostgreSQL wiki's [Don't Do This](https://wiki.postgresql.org/wiki/Don%27t_Do_This) makes the same calls on default `varchar(n)`, `char(n)` and the `money` type.

**Instants are `TIMESTAMPTZ`.** Postgres stores them "internally in UTC" and converts to the session's time zone on output, and "the originally stated or assumed time zone is not retained." A plain `timestamp` column "will silently ignore any time zone indication" in its input ([Date/time types](https://www.postgresql.org/docs/current/datatype-datetime.html)). When the zone matters (a future appointment in local time, a store's business day), store it in its own column; [Time & Date Formats](/docs/fundamentals/time) covers which kind of time each case needs.

## Polymorphic Associations: Avoid Them

A polymorphic association is one pair of columns pointing at different tables depending on a type column: `comments.commentable_type = 'Post'` and `commentable_id`. Frameworks make it a one-liner (Rails stores "the name of the associated model's class" in the type column ([Rails: Polymorphic associations](https://guides.rubyonrails.org/association_basics.html#polymorphic-associations))), and the database can't help with any of it:

- **No foreign key.** A foreign key references one table, so `commentable_id` can point at a deleted post, or at nothing. Orphans accumulate silently.
- **No cascade, no join.** Every query against the parent is a `CASE` or a union over every type, and a type stored as a class name breaks when the class is renamed.

Three shapes keep integrity:

1. **One foreign key per parent, exactly one set.** An "exclusive arc": nullable columns per type and a check that one is filled, using `num_nonnulls`, which "returns the number of non-null arguments" ([Comparison functions](https://www.postgresql.org/docs/current/functions-comparison.html)). Good for two to four parent types.

```sql
CREATE TABLE comments (
  id         UUID PRIMARY KEY DEFAULT uuidv7(),
  post_id    UUID REFERENCES posts (id),
  ticket_id  UUID REFERENCES tickets (id),
  body       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT comments_parent_check CHECK (num_nonnulls(post_id, ticket_id) = 1)
);
```

2. **A table per relationship:** `post_comments` and `ticket_comments`, each with a real foreign key. Best when the relationships carry different columns.
3. **A shared parent table:** posts and tickets each reference a `threads` row, and comments reference `threads`. Best when many types need the same feature (comments, attachments, tags).

My default is the exclusive arc for a few parent types and a shared parent table past that. Each keeps every reference a real foreign key.

## Many-to-Many: Join Tables

A many-to-many relationship is a table with a foreign key to each side. Name it for the relationship ([Tables Are Plural](/docs/database/naming-conventions#tables-are-plural)) and give it a composite primary key unless the link is a resource of its own:

```sql
CREATE TABLE project_members (
  project_id UUID NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users (id),
  role       TEXT NOT NULL DEFAULT 'viewer'
    CONSTRAINT project_members_role_check CHECK (role IN ('viewer', 'editor', 'owner')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT project_members_pkey PRIMARY KEY (project_id, user_id)
);

CREATE INDEX project_members_user_id_idx ON project_members (user_id);
```

- **The primary key prevents duplicate links** and serves lookups from the first column. The reverse ("which projects is this user in?") needs its own index on the second.
- **Links grow columns:** a role, who added it, when. The link is usually a domain concept, which is why it gets a domain name.
- **Give it an `id`** when the API exposes the link as a resource or other rows reference it ([Resource Relationships](/docs/api-design/resource-relationships)), and keep a unique constraint on the pair.
- **Cascade from the owning side only.** Deleting a project removes its memberships; deleting a user is a decision about each of their projects, so it isn't silent.

## Generated Columns

A generated column is computed from other columns of the same row, so it can't disagree with them. Since PostgreSQL 18 there are two kinds: virtual (computed on read, the default) and stored (computed on write) ([PostgreSQL 18 release notes](https://www.postgresql.org/docs/release/18.0/)). The expression "can only use immutable functions and cannot use subqueries or reference anything other than the current row," can't reference another generated column, and the column "cannot be written to directly" ([Generated columns](https://www.postgresql.org/docs/current/ddl-generated-columns.html)).

```sql
ALTER TABLE order_lines
  ADD COLUMN line_amount BIGINT
  GENERATED ALWAYS AS (unit_amount * quantity) STORED;
```

- **Good uses:** derived values queries filter or sort on (a normalized email, a `tsvector` for [search](/docs/building-blocks/search#start-in-postgres)), and totals that must match their parts.
- **Stored or virtual.** `STORED` when the column is indexed or read far more than written; virtual for cheap expressions read occasionally. Virtual columns can only use built-in functions and types ([Generated columns](https://www.postgresql.org/docs/current/ddl-generated-columns.html)).
- **Adding one to a big table.** A stored generated column rewrites the table and its indexes; "Adding a virtual generated column never requires a rewrite" ([ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html)). On a large live table, a stored one goes in through expand and contract.
- **Not for time or other rows.** `NOW()` isn't immutable, and a value derived from another table is a query or a maintained column.

## Designing for Migrations

Every table will change while old and new code run against it ([Zero-Downtime Migrations](/docs/database/zero-downtime-migrations)):

- **Easy later:** a nullable column or one with a constant default, a table, an index added concurrently, a replaced named `CHECK`, a lookup value.
- **Hard later:** a primary key's type, a missing `tenant_id` ([Multi-Tenancy](/docs/architecture/multi-tenancy)), splitting a table, removing a native enum value, a `TIMESTAMP` that should have been `TIMESTAMPTZ`, a column type change on a big table. Get these right on day one.
- **Constraints from the start.** `NOT NULL` or a foreign key on an empty table is instant; later, every violating row must be found and fixed first.
- **Name every constraint and index** so a migration can drop or replace it by name in every environment.
- **Additive by default.** New behavior arrives as new columns and tables; old ones are dropped only after nothing reads them.

## Checklist

- **Normalized by default,** each denormalized copy justified by a measured query and maintained in the same transaction or documented as lagging.
- **`NOT NULL` on most columns,** a default where there's a natural starting value, no sentinel values.
- **Every rule that can be a constraint is one:** `CHECK` for row rules, `UNIQUE` for natural keys, foreign keys for every relationship, exclusion constraints for overlaps. Application validation on top, for messages.
- **Named constraints,** mapped from SQLSTATE class 23 to API errors.
- **An `ON DELETE` action chosen per foreign key,** `CASCADE` only for rows that are part of their parent, and every foreign key column indexed.
- **`TEXT` + `CHECK` for value sets,** lookup tables when the values are data, native enums rarely.
- **`jsonb` for payloads and sparse attributes only,** GIN for containment and expression indexes for ranges; anything every row has is a column.
- **Hard delete by default;** soft deletes with partial unique indexes, a live-rows view or policy, and a purge job; archive tables for kept-but-cold rows.
- **`TEXT` and `TIMESTAMPTZ`,** length limits as `CHECK` constraints, zones in their own column when they matter.
- **No polymorphic associations:** exclusive arcs, a table per relationship, or a shared parent table.
- **Join tables with a composite key** and an index on the reverse direction.
- **Generated columns** for values derived from the same row.

## References

**Reference**

- [PostgreSQL: Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html), not-null, `CHECK` limits, nulls in unique constraints, `NULLS NOT DISTINCT`, `ON DELETE` actions, foreign key indexes and exclusion constraints
- [PostgreSQL: CREATE TABLE](https://www.postgresql.org/docs/current/sql-createtable.html), what a foreign key may reference, exclusion constraint access methods, generated column syntax
- [PostgreSQL: Error codes](https://www.postgresql.org/docs/current/errcodes-appendix.html), class 23 integrity constraint violations and the constraint name field
- [PostgreSQL: Enumerated types](https://www.postgresql.org/docs/current/datatype-enum.html), adding and renaming values, no removal or reordering
- [PostgreSQL: ALTER TYPE](https://www.postgresql.org/docs/current/sql-altertype.html), a value added in a transaction can't be used until commit
- [PostgreSQL: JSON types](https://www.postgresql.org/docs/current/datatype-json.html), `jsonb` over `json`, designing documents, whole-row locks, GIN operator classes
- [PostgreSQL: Partial indexes](https://www.postgresql.org/docs/current/indexes-partial.html), partial unique indexes
- [PostgreSQL: WITH queries](https://www.postgresql.org/docs/current/queries-with.html), moving rows with `DELETE ... RETURNING` in a data-modifying CTE
- [PostgreSQL: Comparison functions and operators](https://www.postgresql.org/docs/current/functions-comparison.html), null comparisons, `IS DISTINCT FROM`, `num_nonnulls`
- [PostgreSQL: Character types](https://www.postgresql.org/docs/current/datatype-character.html), no performance difference among text types, `varchar(n)` errors and cast truncation
- [PostgreSQL: Date/time types](https://www.postgresql.org/docs/current/datatype-datetime.html), `timestamptz` stored in UTC without the input zone, `timestamp` ignoring zones
- [PostgreSQL: Generated columns](https://www.postgresql.org/docs/current/ddl-generated-columns.html), stored and virtual kinds, virtual default, expression restrictions
- [PostgreSQL 18 release notes](https://www.postgresql.org/docs/release/18.0/), virtual generated columns become the default
- [PostgreSQL: ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html), which added columns rewrite the table
- [Third normal form](https://en.wikipedia.org/wiki/Third_normal_form), the normal form behind "one fact, one place"

**In practice**

- [PostgreSQL wiki: Don't Do This](https://wiki.postgresql.org/wiki/Don%27t_Do_This), `timestamp` without zone, `varchar(n)` by default, `char(n)` and `money`
- [Rails Guides: Polymorphic associations](https://guides.rubyonrails.org/association_basics.html#polymorphic-associations), the type-and-ID column pair a polymorphic association stores
