+++
title = "Schema Design"
description = "Designing OLTP Postgres tables: normalization, constraints as the last line of defense, enums, JSONB, deletes, nulls, join tables and generated columns."
category = "Database"
order = 257
tags = ["database", "postgres", "schema", "constraints", "jsonb"]
+++

A schema outlives every service that talks to it. Code gets rewritten, frameworks come and go, a second service starts writing to the same tables, and an analyst connects with a SQL console. The schema is the one part that all of them share, so it's the one place a rule holds for all of them. Most schema problems aren't exotic; they're a fact stored in two places, a rule enforced only in one code path, or a column whose `NULL` means three different things. This page is about shaping tables for a transactional Postgres database. The pieces other pages own are linked, not repeated: names and column types in [Database Naming Conventions](/docs/database/naming-conventions), keys in [Identifier Conventions](/docs/fundamentals/identifier-conventions), history in [Effective Dating & History](/docs/database/temporal-data), money columns in [Money & Amounts](/docs/money/amounts#storage), and `tenant_id` in [Multi-Tenancy](/docs/architecture/multi-tenancy#enforce-it-in-the-database).

## Normalize by Default

Each fact lives in one place. A customer's email is a column on `customers`, not copied onto every order; an order's status is a column on `orders`, not derived differently in three reports. When the fact changes, one row changes, and no query can read a stale copy because there isn't one. In normal-form terms, that's roughly third normal form, which William Kent summed up as "a non-key field must provide a fact about the key, the whole key, and nothing but the key" ([Third normal form](https://en.wikipedia.org/wiki/Third_normal_form)). I don't name normal forms in design reviews; I ask "if this value changes, how many rows change?" and expect the answer to be one.

Denormalizing is a decision with a cost, made for a reason I can name:

- **A measured read path needs it.** A counter (`comment_count` on `posts`) or a copied column that saves a join on the hottest query, after [Database Performance](/docs/database/performance) shows the join is the cost. The copy is maintained in the same transaction as the source, or it's derived and allowed to lag, and the page says which.
- **It isn't a copy, it's a different fact.** The price on an order line is what the customer agreed to at checkout, not the product's current price. Storing it is correct modeling, not denormalization ([Snapshots](/docs/database/temporal-data#snapshots)).
- **It's for analytics.** Wide, denormalized tables belong in the warehouse, built from the normalized source ([Modeling Analytical Data](/docs/data/data-modeling)), not in the database that takes writes.

"Joins are slow" isn't a reason. Joins on indexed keys are what Postgres is built for; measure the query before reshaping the schema around it.

## Constraints Are the Last Line of Defense

Application validation is for good error messages. Constraints are for correctness. I write both, and I never let the first stand in for the second, because application checks can't see everything that writes:

- **Concurrent requests.** Two signups check that `alice@example.com` is free, both see no row, both insert. Only a unique constraint makes the second one fail. The same race breaks any check-then-write rule ([Transactions & Concurrency](/docs/database/transactions-and-concurrency)).
- **Other writers.** Backfill jobs, one-off scripts, a second service, an import, someone in a console during an incident. None of them run the validation code in the API handler.
- **Bugs.** A code path added next year that forgets the check. The database doesn't forget.

The constraint types, and what each is for:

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

The last check is the kind application code gets wrong: a captured payment always has a capture time, and nothing else does. One line in the schema replaces a rule every writer would otherwise have to remember.

Postgres reports a constraint violation with an SQLSTATE in class 23 (`23505` unique_violation, `23503` foreign_key_violation, `23514` check_violation, `23P01` exclusion_violation) and the constraint's name in its own field, so code can map it without parsing the message ([Error codes](https://www.postgresql.org/docs/current/errcodes-appendix.html)). That's one more reason to name constraints explicitly ([Naming Conventions](/docs/database/naming-conventions#constraints-and-indexes-have-predictable-names)): `payments_amount_check` maps to a clear `422`, and a unique violation on a natural key maps to a `409` ([Error Responses](/docs/requests/error-responses)).

### What Each One Doesn't Do

- **`CHECK` sees only the current row.** "PostgreSQL does not support `CHECK` constraints that reference table data other than the new or updated row being checked." A check that calls your own function isn't rechecked when the function changes: Postgres "will not notice if there are rows in the table that now violate the `CHECK` constraint" ([Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)). Rules across rows are unique or exclusion constraints, or a serializable transaction.
- **`UNIQUE` lets nulls through.** By default "two null values are not considered equal," so a unique constraint allows any number of rows with a null in a constrained column. Add `NULLS NOT DISTINCT` when one null should be the limit ([Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)).
- **Foreign keys don't index the child.** The declaration "does not automatically create an index on the referencing columns," and deleting a parent scans the child table without one ([Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)). Index every foreign key column ([Naming Conventions](/docs/database/naming-conventions#keys)).
- **Exclusion constraints need GiST.** GIN can't back one, and B-tree or hash add nothing a unique constraint doesn't, "so in practice the access method will always be GiST or SP-GiST" ([CREATE TABLE](https://www.postgresql.org/docs/current/sql-createtable.html)). Equality on a plain column inside one needs the `btree_gist` extension; the worked examples are effective-dated rows ([Effective Dating & History](/docs/database/temporal-data)) and bookings ([Exclusion Constraints for Time](/docs/building-blocks/reservations-and-holds#exclusion-constraints-for-time)).

### What a Delete Does to Children

The foreign key's `ON DELETE` action is a design decision, not a default to leave alone. The default is `NO ACTION`, which fails a delete that leaves children dangling, unless the check is deferred and later commands in the transaction fix the references; `RESTRICT` prevents the delete and can't be deferred; `CASCADE` deletes the children; `SET NULL` and `SET DEFAULT` detach them ([Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)).

My default is `NO ACTION`. `CASCADE` is for rows that are part of the parent and mean nothing without it: the line items of a draft cart, a user's notification preferences. It never reaches financial or audited records, which are kept on purpose ([Data Retention & Deletion](/docs/building-blocks/data-retention#erasure-vs-append-only-records)). A cascade three tables deep is a delete nobody reviewed.

## Enums, Lookup Tables and CHECK

A column with a fixed set of values has three homes, and [Naming Conventions](/docs/database/naming-conventions#enumerations) sets the default: `TEXT` with a `CHECK` constraint. The reasons are in the Postgres docs for the alternative.

A native `ENUM` type can gain values (`ALTER TYPE ... ADD VALUE`) and rename them (`RENAME VALUE`), but "Existing values cannot be removed from an enum type, nor can the sort ordering of such values be changed, short of dropping and re-creating the enum type" ([Enumerated types](https://www.postgresql.org/docs/current/datatype-enum.html)). An added value also can't be used inside the transaction that added it: "the new value cannot be used until after the transaction has been committed" ([ALTER TYPE](https://www.postgresql.org/docs/current/sql-altertype.html)), which trips migration tools that run each migration in one transaction alongside a data change. Status sets shrink as often as they grow (a payment method you stop supporting, a state you merge into another), and a `CHECK` constraint is replaced like any other, with `NOT VALID` on a live table ([Lock-Aware DDL](/docs/database/zero-downtime-migrations#lock-aware-ddl)).

| Choose | When |
| --- | --- |
| `TEXT` + `CHECK` | The values are code: the application branches on them, and a new value ships with a deploy |
| Lookup table + foreign key | The values are data: they carry a label, an ordering, an active flag or per-tenant variants, and change without a deploy |
| Native `ENUM` | Rarely. A value set that genuinely never shrinks, where the ordering of the type itself is useful |

A lookup table keyed by a readable text code (`country_code TEXT REFERENCES countries (code)`) keeps rows legible without a join; it doesn't need a UUID.

## JSONB: Where It Fits

Postgres's guidance is that "most applications should prefer to store JSON data as `jsonb`" over `json`, and that even flexible documents should "have a somewhat fixed structure" ([JSON types](https://www.postgresql.org/docs/current/datatype-json.html)). A `jsonb` column earns its place when the database stores a structure it doesn't need to reason about:

- **Payloads kept as received:** webhook bodies, a vendor's API response, a request snapshot for an [audit trail](/docs/building-blocks/audit-trails).
- **Sparse, per-tenant or per-type attributes,** with a definitions table that validates them ([Custom Fields](/docs/building-blocks/custom-fields)).
- **Settings or preferences** read and written as a whole by one part of the code.

It's a schema in disguise when any of these is true:

- **Every row has the key.** Then it's a column, with a type and `NOT NULL`.
- **You join on a value inside it,** or it holds an ID of another row. A foreign key can't reach into JSON, so the reference can dangle.
- **You filter, sort or aggregate on it in most queries.** Typed columns get statistics, B-tree indexes and constraints; extracted JSON values need a cast in every query and an expression index for each.
- **Different parts of the code update different keys concurrently.** "Any update acquires a row-level lock on the whole row," and the docs suggest each document be "an atomic datum" that can't "reasonably be further subdivided into smaller datums that could be modified independently" ([JSON types](https://www.postgresql.org/docs/current/datatype-json.html)).

Constraints still apply: `CHECK (jsonb_typeof(settings) = 'object')` keeps a scalar or array out of a column the code treats as an object.

**Indexing.** A GIN index makes containment queries fast across every key. The default `jsonb_ops` class supports containment (`@>`), key-exists (`?`, `?|`, `?&`) and jsonpath operators; `jsonb_path_ops` drops key-exists but is "usually much smaller" and often faster ([JSON types](https://www.postgresql.org/docs/current/datatype-json.html)). A key queried by range or sorted on gets a B-tree expression index on the extracted, cast value instead. [Indexing and Querying](/docs/building-blocks/custom-fields#indexing-and-querying) has the worked examples.

## Deleting: Soft, Hard or Archived

| | Soft delete (`deleted_at`) | Hard delete | Archive table |
| --- | --- | --- | --- |
| Live queries | Must filter every time | Nothing to filter | Nothing to filter |
| Undo | Clear the column | From backups only | Move the row back |
| Unique constraints | Need partial indexes | Work as written | Work as written on the live table |
| Personal data | Still held | Gone | Still held |
| Use for | A short undo window | Past retention, erasure | Rows kept for record but rarely read |

[Data Retention & Deletion](/docs/building-blocks/data-retention#soft-vs-hard-delete) owns the policy: soft delete is a timestamp, it's followed by a purge on a schedule, and it isn't deletion for privacy purposes. The schema problems are the ones `deleted_at` brings with it:

- **Uniqueness.** `UNIQUE (tenant_id, email)` blocks a user who deleted their account from signing up again, because the soft-deleted row still holds the email. Enforce uniqueness only over live rows with a partial unique index, which "enforces uniqueness among the rows that satisfy the index predicate, without constraining those that do not" ([Partial indexes](https://www.postgresql.org/docs/current/indexes-partial.html)). A foreign key can't point at that index, since referenced columns must be a unique or primary key constraint "or be the columns of a non-partial unique index" ([CREATE TABLE](https://www.postgresql.org/docs/current/sql-createtable.html)), so foreign keys reference `id`, never the natural key.

```sql
CREATE UNIQUE INDEX CONCURRENTLY customers_tenant_id_email_key
  ON customers (tenant_id, email)
  WHERE deleted_at IS NULL;
```

- **Foreign keys don't know.** A new order can reference a soft-deleted customer, and `ON DELETE` never fires because nothing was deleted. The application decides what a soft-deleted parent means for its children, and enforces it in the same transaction that sets `deleted_at`.
- **Every query carries the filter.** One forgotten `WHERE deleted_at IS NULL` shows deleted data. A view over live rows, or row-level security that hides them, takes the filter out of individual queries.
- **Privacy.** The row still holds personal data until the purge runs, so the purge is part of the design, not a follow-up ([Erasure Requests](/docs/building-blocks/data-retention#erasure-requests)).

My default is a hard delete, with soft delete only where users get an undo, and an archive table where rows have to be kept but leave the hot path: closed tickets after a year, completed jobs. An archive move is one statement in one transaction ([WITH queries](https://www.postgresql.org/docs/current/queries-with.html)):

```sql
WITH moved AS (
  DELETE FROM jobs
  WHERE finished_at < NOW() - INTERVAL '90 days'
  RETURNING *
)
INSERT INTO jobs_archive
SELECT * FROM moved;
```

Run it in batches like any backfill ([Backfills](/docs/database/zero-downtime-migrations#backfills)). For very large, time-ordered tables, dropping or detaching old partitions does the same job without row-by-row deletes ([Partitioning](/docs/database/postgres-operations#partitioning)).

## Null or a Default

`NULL` means "no value": unknown, or not applicable. A column is nullable only when that state is real and the code handles it; otherwise it's `NOT NULL`, with a default when there's a natural starting value.

- **Counts and flags start somewhere.** `retry_count INTEGER NOT NULL DEFAULT 0`, `is_archived BOOLEAN NOT NULL DEFAULT false`. A nullable count makes every sum handle a third case ([Naming Conventions](/docs/database/naming-conventions#types-follow-from-the-name) on booleans).
- **No sentinel values.** An empty string for "no middle name", `0` for "no limit", `1970-01-01` for "never" all look like real values to every query that doesn't know the convention. Use `NULL` for absence and give it one meaning.
- **One null, one meaning.** When a column's `NULL` could mean "not asked yet" or "asked and declined", that's a status column plus the value, not a nullable value.
- **Nullable timestamps are states.** `captured_at` is null until capture; the `CHECK` above ties it to the status so the two can't disagree.

Nulls also behave differently in SQL: an ordinary comparison with a null yields null, not true or false, so `WHERE status <> 'failed'` silently skips rows whose status is null, and `IS DISTINCT FROM` is the comparison that treats null as a value ([Comparison operators](https://www.postgresql.org/docs/current/functions-comparison.html)). Fewer nullable columns means fewer of those surprises.

Adding a `NOT NULL` column with a constant default to a large table is cheap on current Postgres; adding a constraint to an existing column takes steps ([Lock-Aware DDL](/docs/database/zero-downtime-migrations#lock-aware-ddl)).

## Text and Timestamps

**Text is `TEXT`.** The Postgres docs say "There is no performance difference among these three types" (`text`, `varchar(n)` and `char(n)`), apart from padding and a length check, and that `char(n)` "is usually the slowest of the three" ([Character types](https://www.postgresql.org/docs/current/datatype-character.html)). `varchar(n)` also has an inconsistency worth knowing: an over-length insert errors, but an explicit cast to `varchar(n)` truncates "without raising an error." A real limit is a named `CHECK` on `char_length`, which can be replaced without changing the column's type ([Naming Conventions](/docs/database/naming-conventions#types-follow-from-the-name)); what to count, bytes or characters, is in [Limits and Truncation](/docs/fundamentals/text-and-unicode#limits-and-truncation). The PostgreSQL wiki's [Don't Do This](https://wiki.postgresql.org/wiki/Don%27t_Do_This) list makes the same calls on `varchar(n)` by default, `char(n)` and the `money` type.

**Instants are `TIMESTAMPTZ`.** Postgres stores them "internally in UTC" and converts to the session's time zone on output, and "the originally stated or assumed time zone is not retained." A plain `timestamp` column "will silently ignore any time zone indication" in its input ([Date/time types](https://www.postgresql.org/docs/current/datatype-datetime.html)). So when the zone matters (a future appointment in local time, a store's business day), store it in its own column next to the value; [Time & Date Formats](/docs/fundamentals/time) covers which kind of time each case needs.

## Polymorphic Associations: Avoid Them

A polymorphic association is one pair of columns that points at different tables depending on a type column: `comments.commentable_type = 'Post'` and `commentable_id`. Frameworks make it a one-liner (Rails stores "the name of the associated model's class" in the type column ([Rails: Polymorphic associations](https://guides.rubyonrails.org/association_basics.html#polymorphic-associations))), and the database can't help with any of it:

- **No foreign key.** A foreign key references one table, so `commentable_id` can point at a post that was deleted, or at nothing. Orphans accumulate silently.
- **No cascade, no join.** Every query against the parent is a `CASE` or a union over every possible type, and a type name stored as a class name breaks when the class is renamed.

Three shapes keep the integrity:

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
3. **A shared parent table:** posts and tickets each reference a row in a `threads` table, and comments reference `threads`. Best when many types need the same feature (comments, attachments, tags).

My default is the exclusive arc for a few parent types and a shared parent table past that. Each keeps every reference a real foreign key.

## Many-to-Many: Join Tables

A many-to-many relationship is a table with a foreign key to each side. Name it for the relationship ([Tables Are Plural](/docs/database/naming-conventions#tables-are-plural)), and give it a composite primary key unless the link is a resource of its own:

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

- **The primary key prevents duplicate links** and serves lookups from the first column. The reverse direction ("which projects is this user in?") needs its own index on the second.
- **Links grow columns.** A role, who added it, when; the relationship is usually a domain concept, which is why it gets a domain name.
- **Give it an `id`** when the API exposes the link as its own resource or other rows reference it ([Resource Relationships](/docs/api-design/resource-relationships)), and keep a unique constraint on the pair.
- **Cascade from the owning side only.** Deleting a project removes its memberships; deleting a user is a decision about each project they're in, so it isn't silent.

## Generated Columns

A generated column is computed from other columns of the same row, so it can never disagree with them. Since PostgreSQL 18 they come in two kinds, virtual (computed on read, the default) and stored (computed on write) ([PostgreSQL 18 release notes](https://www.postgresql.org/docs/release/18.0/)). The expression "can only use immutable functions and cannot use subqueries or reference anything other than the current row," can't reference another generated column, and the column "cannot be written to directly" ([Generated columns](https://www.postgresql.org/docs/current/ddl-generated-columns.html)).

```sql
ALTER TABLE order_lines
  ADD COLUMN line_amount BIGINT
  GENERATED ALWAYS AS (unit_amount * quantity) STORED;
```

- **Good uses:** derived values queries filter or sort on (a normalized email for lookups, a `tsvector` for [search](/docs/building-blocks/search#start-in-postgres)), and totals that must match their parts.
- **Stored or virtual.** I use `STORED` when the column is indexed or read far more often than it's written, and virtual for cheap expressions read occasionally. Virtual columns can only use built-in functions and types ([Generated columns](https://www.postgresql.org/docs/current/ddl-generated-columns.html)).
- **Adding one to a big table.** Adding a stored generated column rewrites the table and its indexes; "Adding a virtual generated column never requires a rewrite" ([ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html)). On a large live table, a stored one goes in through expand and contract like any other column.
- **Not for anything that involves time or other rows.** `NOW()` isn't immutable, and a value derived from another table is a query or a maintained column, not a generated one.

## Designing for Migrations

Every table will change, with old and new code running against it at once ([Zero-Downtime Migrations](/docs/database/zero-downtime-migrations)). Some choices make that cheap and some make it a project:

- **Easy later:** adding a nullable column or one with a constant default, adding a table, adding an index concurrently, replacing a named `CHECK`, adding a lookup value.
- **Hard later:** a primary key's type, a missing `tenant_id` ([Multi-Tenancy](/docs/architecture/multi-tenancy)), splitting one table into two, removing a native enum value, a `TIMESTAMP` that should have been `TIMESTAMPTZ`, a column type change on a big table. Get these right on day one.
- **Constraints from the start.** Adding `NOT NULL` or a foreign key to an empty table is instant; adding it later means finding and fixing every row that violates it first.
- **Name every constraint and index** so a migration can drop or replace it by name on every environment.
- **Additive by default.** New behavior arrives as new columns and tables; old ones are dropped only after nothing reads them.

## Checklist

- **Normalized by default,** with each denormalized copy justified by a measured query and maintained in the same transaction or documented as lagging.
- **`NOT NULL` on most columns,** a default where there's a natural starting value, and no sentinel values.
- **Every rule that can live in a constraint lives there:** `CHECK` for row rules, `UNIQUE` for natural keys, foreign keys for every relationship, exclusion constraints for overlaps. Application validation on top, for messages.
- **Named constraints,** mapped from SQLSTATE class 23 to API errors.
- **An `ON DELETE` action chosen per foreign key,** `CASCADE` only for rows that are part of their parent, and an index on every foreign key column.
- **`TEXT` + `CHECK` for value sets,** lookup tables when the values are data, native enums rarely.
- **`jsonb` for payloads and sparse attributes only,** with a GIN index for containment and expression indexes for ranges; anything every row has is a column.
- **Hard delete by default;** soft deletes with partial unique indexes, a live-rows view or policy, and a purge job; archive tables for kept-but-cold rows.
- **`TEXT` and `TIMESTAMPTZ`,** with length limits as `CHECK` constraints and zones in their own column when they matter.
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
