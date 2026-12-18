+++
title = "Multi-Tenancy"
description = "Serving many customers from one system safely: choosing an isolation model, enforcing tenant scope in the database, and keeping noisy neighbors in check."
category = "Architecture"
order = 207
tags = ["architecture", "multi-tenancy", "postgres", "security"]
aliases = ["multi-tenancy"]
+++

In a multi-tenant system, the worst bug isn't an outage but one customer seeing another's data. An outage is an apology; a cross-tenant leak is a breach notification, a lost customer and possibly a regulator. Every choice here makes that bug impossible, not merely unlikely.

## Isolation Models

| Model | Isolation | Cost per tenant | Operational load | Use when |
| ----- | --------- | --------------- | ---------------- | -------- |
| Shared tables, `tenant_id` column | Logical | Lowest | Lowest | The default, for most SaaS |
| Schema per tenant | Stronger | Medium | Migrations run N times | Moderate tenant counts with custom needs |
| Database per tenant | Strongest | Highest | A fleet to manage | Contractual or regulatory isolation, very large tenants |

Start with shared tables: cheapest to run, one migration updates everyone, and pooled capacity makes small tenants nearly free. Per-tenant models trade that for isolation, and a migration run 5,000 times will fail on some. Keep the option to move a large or regulated tenant to its own database later: easy if every query is tenant-scoped and IDs are globally unique, a rewrite if not.

## `tenant_id` Everywhere

- **Every tenant-owned table has a `tenant_id`,** even when a join could derive it. A tenant three joins away is one nobody checks, and a table policy can't enforce it.
- **It leads every index and unique constraint:** `UNIQUE (tenant_id, email)`, not `UNIQUE (email)`, so two tenants can each have an `alice@example.com` and every lookup stays in one tenant's slice of the index.
- **Cache keys, queue partitions, object storage paths, [search indexes](/docs/building-blocks/search#tenants-and-permissions-in-results) and log fields** include it. A cache key without the tenant is a cross-tenant leak with a TTL.
- **IDs are still globally unique** ([UUID v7](/docs/fundamentals/identifier-conventions)), so data moves between shards or databases without renumbering, and an ID never resolves to the wrong tenant's row.

## Enforce It in the Database

Application code will eventually forget a `WHERE tenant_id = ...`, not from carelessness but because there are thousands of queries, written over years by people who weren't there when the rule was explained. One missed filter in a reporting endpoint is enough. So the database refuses, with Postgres [row-level security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html):

```sql
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON payments
  USING (tenant_id = current_setting('app.tenant_id')::uuid);
```

Each request sets the tenant at the start of its transaction:

```sql
SET LOCAL app.tenant_id = '01932c6c-7616-7590-a8db-cb4b0e4d1c8a';
```

- **`FORCE` applies the policy to the table owner too.** Superusers and `BYPASSRLS` roles still skip it, so the application never connects as either. Migrations, which need the owner role, use a separate credential.
- **[`SET LOCAL`](https://www.postgresql.org/docs/current/sql-set.html) scopes the setting to the transaction.** A plain `SET` persists on the pooled connection, and the next request to borrow it inherits someone else's tenant.
- **It fails closed.** With no tenant set, the query errors instead of returning rows: either the setting doesn't exist on that connection, or a previous transaction's value reverted to an empty string that can't cast to `uuid`.

The cost is modest: a predicate on every query (served by the leading `tenant_id` index), and every code path touching tenant data must run in a transaction that sets the tenant. That second part is the point.

## Tenant Context

- **Resolved once, at the edge,** from the credential ([API Authentication](/docs/api-design/authentication)), never from a request body or client-supplied header. If a client can say which tenant it is, an attacker can say which tenant they'd like to be.
- **Propagated explicitly** through the request context, into every database transaction, outbound call, log line and [event](/docs/architecture/events).
- **Background jobs carry it in the message.** A job without a tenant fails instead of running unscoped, which in a background job means "every tenant".
- **Cross-tenant operations are separate code paths,** for internal tooling, with their own permissions and an audit trail. Mixed into tenant code, they leave one flag deciding whether a query is scoped.

A resource in another tenant returns `404`, never `403`, which would confirm the ID exists ([Error Responses](/docs/requests/error-responses)).

## Tenant Hierarchies

Flat tenants are rare once customers grow. The tenant stays the isolation boundary, but inside it is a tree: a game publisher has studios that ship titles, a SaaS customer has an organization with projects ([Google Cloud](https://docs.cloud.google.com/resource-manager/docs/cloud-platform-resource-hierarchy) nests folders between them), a marketplace has sellers running several stores, and a field service company has regions with branches. Three things move through that tree in different directions.

![Exploded axonometric drawing of one tenant's hierarchy as three stacked plates: the tenant on top as the isolation boundary, two regions beneath it where overrides and grants live, and four branches at the bottom whose rows carry tenant_id and branch_id. Arrows show settings inheriting down and reports rolling up, an accented grant on one region covers that region and its two branches, and a table lists the three flows (settings, grants, reports) with their direction and mechanism.](/diagrams/pb-architecture-tenant-hierarchy.svg "Settings and grants flow down the tree, reports roll up from the same leaf rows, and all of it stays inside the tenant.")

**Configuration inherits down, with explicit overrides.** Prices, fee schedules, feature flags, cancellation windows and payout timing are set high in the tree and overridden only where a node differs. Store the override on its node and resolve the effective value by walking up to the nearest ancestor that sets it. Never copy the parent's value into children at creation: copies drift, so change the region's price list and half its branches keep the old one, with no record anyone chose that.

```sql
WITH RECURSIVE ancestors AS (
  SELECT id, parent_id, 0 AS depth FROM tenant_nodes WHERE id = $1
  UNION ALL
  SELECT n.id, n.parent_id, a.depth + 1
  FROM tenant_nodes n JOIN ancestors a ON n.id = a.parent_id
)
SELECT s.value
FROM ancestors a
JOIN node_settings s ON s.node_id = a.id AND s.key = 'cancellation_window'
ORDER BY a.depth
LIMIT 1;
```

Show the resolved value and its source ("inherited from North Region") in the admin UI; "why does this branch charge that?" is the first support question a hierarchy produces.

**Permissions are scoped to a node.** A grant is a role at a node covering its subtree: a studio lead sees every title in the studio, a store manager one store, the publisher's finance team everything. In Google Cloud, roles granted on a folder "are inherited by all project and folder resources in that folder." Enforce the scope where you enforce the tenant, in the database, so a branch manager's report can't include the next branch because one query forgot a filter. A materialized path ([`ltree`](https://www.postgresql.org/docs/current/ltree.html)) or closure table makes "is this row inside the user's subtree" an indexed check instead of a recursive query per row. The authorization model is in [Authorization](/docs/security/authorization).

**Reporting rolls up from the same entries.** Every number a store sees must sum exactly into its seller's report and the marketplace's. That works only when every level reads the same rows, each tagged with its leaf node, and a parent's report is the sum of its subtree. A separate aggregate pipeline per level recomputes fees slightly differently and totals stop matching. Decide what happens when a node moves (a branch changes regions, a title moves studios): history follows the node, or each entry stamps the path it had when written. Finance usually wants the second.

**Put the hierarchy key wherever a rule can differ.** `tenant_id` goes on every row; the node key (`branch_id`, `store_id`, `project_id`) goes on every row whose rules, permissions or reports vary below the tenant. Discovering later that invoice numbering, tax or a cancellation window differs by branch, on a table that only knows its tenant, means a backfill across years of data.

For worked examples, see [Payments for Software Platforms](/books/payments/software-platforms#the-hierarchy) and [The Field Operations Business](/books/field-operations/field-operations-business#branches-regions-and-the-org-chart).

## Noisy Neighbors

On shared infrastructure one tenant's spike can become everyone's outage, so isolation covers performance too.

- **[Rate limits](/docs/requests/rate-limiting) per tenant,** not just per IP. An integration stuck in a retry loop should exhaust its tenant's quota, not the database.
- **Fair queueing.** Partition or weight background work by tenant, so one tenant's 2 million queued jobs don't sit in front of everyone else's 10.
- **Per-tenant metrics.** Latency, error rate and resource use by tenant, to see who's hot before it's a page. Keep the label bounded (top tenants by name, the rest grouped), or the metrics system becomes the noisy neighbor.
- **Statement timeouts** on every query, so one pathological filter can't hold a connection for minutes while the pool drains.

## Testing Isolation

Isolation is a feature, so it has [tests](/docs/quality/testing). Every integration test runs with at least two tenants and asserts tenant A can't read, list, update or delete tenant B's data, and a test fails if any tenant-owned table lacks an RLS policy, so a new table can't ship unprotected.

## References

**Reference**

- [PostgreSQL: Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html), RLS behavior, `FORCE` and `BYPASSRLS`
- [PostgreSQL: CREATE POLICY](https://www.postgresql.org/docs/current/sql-createpolicy.html), policy syntax
- [PostgreSQL: SET](https://www.postgresql.org/docs/current/sql-set.html), transaction-scoped `SET LOCAL`
- [PostgreSQL: WITH Queries](https://www.postgresql.org/docs/current/queries-with.html), recursive CTEs for walking a tree to the nearest override
- [PostgreSQL: ltree](https://www.postgresql.org/docs/current/ltree.html), materialized paths for indexed subtree checks
- [Google Cloud: Resource hierarchy](https://docs.cloud.google.com/resource-manager/docs/cloud-platform-resource-hierarchy), organization, folders and projects, with policies inherited down the tree

**In practice**

- [AWS: SaaS Tenant Isolation Strategies](https://docs.aws.amazon.com/whitepapers/latest/saas-tenant-isolation-strategies/saas-tenant-isolation-strategies.html), silo, pool and bridge isolation models
- [AWS: SaaS Lens](https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/saas-lens.html), tenant context and noisy neighbors
- [Amazon Builders' Library: Fairness in Multi-Tenant Systems](https://aws.amazon.com/builders-library/fairness-in-multi-tenant-systems/), per-tenant limits and quotas
- [Microsoft: Architect Multitenant Solutions](https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/overview), isolation trade-offs across the stack
