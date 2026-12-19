+++
title = "Entitlements & Plan Limits"
nav_title = "Entitlements"
description = "What a customer may use right now, and why: plans, limits and overrides as dated grants, one check in product code, counting, trials, downgrades and support."
category = "Building Blocks"
part = "Records & Rules"
order = 454
tags = ["architecture", "entitlements", "plans", "pricing", "limits", "saas", "postgres"]
+++

A product starts with one line, `if plan == "pro"`. Then comes a second paid plan, an add-on, a trial, a customer still on last year's plan, and a deal where sales promised 250 projects until March. Each adds a condition, in a different file, and soon nobody can say why one customer can export and another can't.

This page is about one question: **what is this customer allowed to use, right now, and why?** Product code should ask exactly that, through one function, and never look at a plan name.

Charging for the plan is [Subscriptions](/docs/money/subscriptions), and measuring and pricing consumption is [Usage-Based Billing](/docs/money/usage-based-billing). What a customer pays, including negotiated deals, is [Price Lists & Quotes](/docs/money/price-lists-and-quotes). Owning a thing outright, such as a game, a skin or a film, uses the same word for something different: a purchase that belongs to an account permanently, can be traded or refunded, and has no limit to count against ([Entitlements Are the Source of Truth](/books/gaming/economies-and-entitlements#entitlements-are-the-source-of-truth)).

## Four Questions That Get Mixed Up

| | Question | Owned by | Changes when |
| --- | --- | --- | --- |
| **Subscription** | What did they agree to pay for, and are they paying? | Finance and billing | They buy, renew, cancel or miss a payment |
| **Entitlement** | What may this customer use, and how much? | Product and sales | The subscription changes, or someone grants an exception |
| **Permission** | May this person do this, to this record? | The customer's own admins | A role or membership changes |
| **Feature flag** | Is this code switched on here? | Engineering | A rollout, an experiment or an incident |

A request has to pass all of them. An intern on an Enterprise plan is entitled to delete projects and not permitted to. An admin on Free is permitted and not entitled. During an incident the export service is switched off for both.

Merging any two goes wrong in a predictable way:

- **Subscription as entitlement.** Product code reads the billing status, so every pricing change is a code change and a billing outage is a product outage.
- **Entitlement as permission.** Buying a plan edits roles, and a downgrade strips permissions the customer's admin set by hand.
- **Entitlement as feature flag.** The targeting rules in the flag tool become the only record of who bought what, editable by anyone who can ramp a rollout, with no end date and no contract behind them. A flag tool can enforce an entitlement; it shouldn't be where the entitlement lives ([Feature Flags](/docs/delivery/feature-flags#flag-types)).

Check in this order: is the feature switched on, is the person [authorized](/docs/security/authorization), is the customer entitled, is there room under the limit. Authorization comes before entitlement so that an upgrade prompt never confirms the existence of a record the caller can't see.

## Plans Are Bundles of Features

A **feature** is something product code can ask about, named by a stable key: `sso`, `projects`, `api_calls`. The key is a contract between product and pricing, so it describes the capability and never the plan (`sso`, not `enterprise_login`). Features come in three types:

| Type | Answers | Example | What it needs |
| --- | --- | --- | --- |
| **Switch** | Yes or no | Single sign-on, audit log export | Nothing more |
| **Limit** | How many may exist at once | Projects, seats, gigabytes stored | A count of what exists now; deleting one frees a place |
| **Allowance** | How much may be used per period | API calls, AI credits, exports a month | A counter per period; deleting the result gives nothing back |

Entitlement vendors draw nearly the same lines: OpenMeter's types are boolean, static and metered ([OpenMeter](https://openmeter.io/docs/billing/entitlements/overview)), and Stigg's are boolean, configuration and metered ([Stigg](https://docs.stigg.io/documentation/managing-customers-and-subscriptions/entitlements/feature-types)). Their middle type is a setting, such as a maximum file size or days of history. I store those as limits and skip the counting.

A **plan** is a bundle of feature values. An **add-on** is a smaller bundle that stacks on a plan. **Free** is a plan too: give every customer a Free grant with no end date, and when a paid plan lapses they land on Free without any code deciding it.

An **entitlement** is what results when every live grant to a customer is resolved. Each grant has three properties that a boolean column loses:

- **A source:** the subscription item, trial, contract line or approved exception it came from.
- **A value:** on, a number, or unlimited. Store unlimited explicitly; a null or 999,999,999 eventually gets multiplied, compared or shown to a customer.
- **An effective period,** as a closed-open range like every other dated value ([Effective-Dated Rows](/docs/database/temporal-data#effective-dated-rows)). Trials, promotions and exceptions then end on time with no job to end them.

### Plan Versions and Grandfathering

"Pro" isn't one thing. It's what Pro contained when each customer bought it. A published plan version is immutable, each customer's grant points at a version, and a change to the contents is a new version ([Versioned Entities](/docs/database/temporal-data#versioned-entities)).

That makes grandfathering a choice you make per change rather than an accident of when the code shipped. My defaults:

- **Improvements go to everyone.** Publish the new version and move existing customers to it. Keeping them on a worse Pro than the pricing page describes earns only support tickets.
- **Reductions go to new customers first.** Existing customers keep the old version until renewal at the earliest, with notice. Where the change alters what they're paying for, the notice rules for price changes may apply ([The Law of Automatic Renewal](/docs/money/subscriptions#the-law-of-automatic-renewal)).
- **Old versions get retired on purpose.** Report customers per version, and migrate the stragglers once a version holds too few to be worth testing.

Check what a billing provider does here before relying on it. In Stripe, features attach to a product, and changing them reaches existing subscriptions "at the start of the next billing period" ([Stripe: Entitlements](https://docs.stripe.com/billing/entitlements)). Grandfathering there means creating a new product, not editing the old one.

## Resolving Several Grants

A customer can hold Pro, two project packs, a promise from sales and a fraud restriction at once. One published order settles what they get:

1. **Base:** the highest value among live plans, trials, contracts and exceptions that raise the base. A Pro trial beats the Free plan under it.
2. **Add:** the sum of add-ons and one-off top-ups.
3. **Cap:** the lowest live restriction, applied last, so nothing can be bought to get around it.

A worked case, for `projects`:

| Grant | Effect | Value | Running result |
| --- | --- | --- | --- |
| Free plan | Base | 3 | 3 |
| Pro plan, version 3 | Base | 100 | 100 |
| Sales exception until March 31 | Base | 250 | 250 |
| Project pack, 2 × 50 | Add | 100 | 350 |
| No restriction | Cap | none | **350** |

Two details matter. An exception raises the base instead of replacing the final number, or the customer who later buys a pack pays for nothing. And because grants combine by taking the most generous, taking something away needs its own effect: a cap, used for fraud, abuse and legal holds, never to implement a cheaper plan. If no grant is live for a feature, the answer is no, so a feature someone forgot to add to the catalog isn't given away.

## A Small Data Model

Five tables and a query cover this. Plans and add-ons are versioned bundles; what a customer holds is dated rows pointing at them; exceptions are separate because people approve them.

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE features (
  key   TEXT PRIMARY KEY,                   -- 'sso', 'projects', 'api_calls'
  kind  TEXT NOT NULL CHECK (kind IN ('switch', 'limit', 'allowance')),
  name  TEXT NOT NULL                       -- what customers and support read
);

CREATE TABLE plan_versions (                -- immutable once published
  id           UUID PRIMARY KEY DEFAULT uuidv7(),
  plan_code    TEXT NOT NULL,               -- 'free', 'pro', 'project-pack'
  version      INTEGER NOT NULL,
  effect       TEXT NOT NULL CHECK (effect IN ('base', 'add')),  -- plan, or add-on
  published_at TIMESTAMPTZ,
  CONSTRAINT plan_versions_plan_code_version_key UNIQUE (plan_code, version)
);

CREATE TABLE plan_features (
  plan_version_id UUID NOT NULL REFERENCES plan_versions (id),
  feature_key     TEXT NOT NULL REFERENCES features (key),
  amount          BIGINT CHECK (amount >= 0),       -- a switch that is on is 1
  unlimited       BOOLEAN NOT NULL DEFAULT false,
  per_unit        BOOLEAN NOT NULL DEFAULT false,   -- multiply by the quantity bought
  PRIMARY KEY (plan_version_id, feature_key),
  CHECK (unlimited = (amount IS NULL))
);

CREATE TABLE tenant_plans (                 -- which bundles a customer holds, and when
  id              UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id       UUID NOT NULL,
  plan_version_id UUID NOT NULL REFERENCES plan_versions (id),
  quantity        INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  source          TEXT NOT NULL CHECK (source IN ('default', 'subscription', 'trial', 'contract')),
  source_ref      TEXT NOT NULL,            -- subscription item, trial or contract line
  valid_during    TSTZRANGE NOT NULL,
  CONSTRAINT tenant_plans_valid_during_excl -- one version per source at a time
    EXCLUDE USING GIST (tenant_id WITH =, source_ref WITH =, valid_during WITH &&)
);

CREATE TABLE entitlement_overrides (        -- exceptions and restrictions
  id           UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id    UUID NOT NULL,
  feature_key  TEXT NOT NULL REFERENCES features (key),
  effect       TEXT NOT NULL CHECK (effect IN ('base', 'add', 'cap')),
  amount       BIGINT CHECK (amount >= 0),
  unlimited    BOOLEAN NOT NULL DEFAULT false,
  valid_during TSTZRANGE NOT NULL,
  reason       TEXT NOT NULL,
  requested_by UUID NOT NULL,
  approved_by  UUID,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (unlimited = (amount IS NULL)),
  CHECK (effect <> 'cap' OR NOT unlimited),
  CHECK (effect = 'cap' OR (                -- giving something away needs an end and a second person
    NOT upper_inf(valid_during) AND approved_by IS NOT NULL AND approved_by <> requested_by))
);

CREATE INDEX entitlement_overrides_tenant_id_idx ON entitlement_overrides (tenant_id);
```

`per_unit` is how a seat count gets in: Pro grants 1 `seats` per unit, the customer buys 12, and the limit is 12. Leave it false for features that don't grow with quantity.

One query resolves everything a customer has at a moment, along with the reasons:

```sql
WITH live AS (
  SELECT pf.feature_key, pv.effect,
         CASE WHEN pf.per_unit THEN pf.amount * tp.quantity ELSE pf.amount END AS amount,
         pf.unlimited, tp.source, tp.source_ref, tp.valid_during
  FROM tenant_plans tp
  JOIN plan_versions pv ON pv.id = tp.plan_version_id
  JOIN plan_features pf ON pf.plan_version_id = pv.id
  WHERE tp.tenant_id = $1 AND tp.valid_during @> $2::timestamptz
  UNION ALL
  SELECT o.feature_key, o.effect, o.amount, o.unlimited,
         'override', o.id::text, o.valid_during
  FROM entitlement_overrides o
  WHERE o.tenant_id = $1 AND o.valid_during @> $2::timestamptz
),
totals AS (
  SELECT feature_key,
         bool_or(unlimited) AS unlimited,
         COALESCE(MAX(amount) FILTER (WHERE effect = 'base'), 0)
           + COALESCE(SUM(amount) FILTER (WHERE effect = 'add'), 0) AS granted,
         MIN(amount) FILTER (WHERE effect = 'cap') AS cap,
         MIN(upper(valid_during)) AS next_change_at,
         jsonb_agg(jsonb_build_object(
           'source', source, 'ref', source_ref, 'effect', effect,
           'amount', amount, 'until', upper(valid_during))) AS because
  FROM live
  GROUP BY feature_key
)
SELECT feature_key,
       unlimited AND cap IS NULL AS unlimited,
       CASE WHEN unlimited THEN cap ELSE LEAST(granted, cap) END::bigint AS allowed,
       next_change_at,
       because
FROM totals;
```

`LEAST` skips nulls in Postgres, so no cap means no effect. A feature missing from the result isn't granted. The moment is a parameter, which lets support ask what a customer had last Tuesday.

## Where to Check

**The server decides.** Every path that creates or consumes something checks: the API, the importer, the background job, the admin tool, the mobile app's endpoint. Put the check inside the operation (`createProject`), not the route, or the bulk importer is a free upgrade.

**The UI hints.** Send the resolved entitlements to the client so it can show "87 of 100 projects", explain a locked feature and offer the upgrade. A hidden button protects nothing.

**One function answers.** It takes the customer, the feature, the amount wanted and the time, and returns the decision with its reason, the limit, the usage and the sources behind them. Boolean helpers (`canUseSso`) can wrap it. A lint rule or code search that fails the build on plan names outside the catalog keeps it that way.

A refusal should tell the caller what stopped them and what to do:

```json
{
  "message": "This workspace has used 100 of its 100 projects. Archive one or add a project pack.",
  "entitlement": {
    "feature": "projects",
    "reason": "limit_reached",
    "limit": 100,
    "used": 100,
    "requested": 1,
    "resets_at": null,
    "raise_url": "https://app.example.com/settings/plan"
  }
}
```

That's the usual [error shape](/docs/requests/error-responses) plus one member. Keep the reasons to a short closed list: `not_in_plan`, `limit_reached`, `allowance_used`, `no_seat`, `restricted`. Offer the upgrade only to people who can buy it, and tell everyone else which admin to ask. For `restricted`, say whom to contact, not which fraud rule fired.

My default status is `403` for all of them, including a spent monthly allowance. `429` tells a well-written client to wait and try again, which is right for a [rate limit](/docs/requests/rate-limiting) that resets in seconds and useless for a quota that resets in three weeks. `402` looks tempting, but "No standard use convention exists and different systems use it in different contexts" ([MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/402)).

## Counting Against a Limit

Reading the count, comparing it and then inserting lets two simultaneous requests both take the last place ([The Lost Update](/docs/database/transactions-and-concurrency#the-lost-update)). Check and claim have to be one step, and there are two good ways.

**Count the real rows under a lock** when creation is infrequent: projects, seats, domains. Lock the customer's row with `SELECT ... FOR UPDATE`, count in the next statement, insert, commit. The count can't drift, because it isn't stored.

**Keep a counter** when volume makes counting or locking too slow, and for every allowance:

```sql
CREATE TABLE usage_counters (
  tenant_id    UUID NOT NULL,
  feature_key  TEXT NOT NULL,
  period_start TIMESTAMPTZ NOT NULL,        -- '-infinity' for a limit that never resets
  used         BIGINT NOT NULL CHECK (used >= 0),
  PRIMARY KEY (tenant_id, feature_key, period_start)
);

-- $4 is the amount wanted, $5 the resolved limit, null when unlimited
INSERT INTO usage_counters AS c (tenant_id, feature_key, period_start, used)
SELECT $1, $2, $3, $4::bigint
WHERE $5::bigint IS NULL OR $4::bigint <= $5::bigint
ON CONFLICT (tenant_id, feature_key, period_start)
DO UPDATE SET used = c.used + EXCLUDED.used
WHERE $5::bigint IS NULL OR c.used + EXCLUDED.used <= $5::bigint
RETURNING used;
-- no row returned: refuse, nothing was counted
```

Postgres locks the conflicting row before testing the condition ([PostgreSQL: INSERT](https://www.postgresql.org/docs/current/sql-insert.html)), so the second request sees the first one's count. Run it in the transaction that creates the thing, and a rollback returns the place.

- **Count what's unlimited too.** You'll want the number for support, for pricing and for the day the customer downgrades.
- **Release on delete for limits, never for allowances.** Deleting an export doesn't return the month's export.
- **Claim before slow work, settle after.** For a job whose cost isn't known up front, claim an estimate and correct it at the end. If it can crash in between, the claim needs an expiry, like any [hold](/docs/building-blocks/reservations-and-holds#expiry-is-enforced-on-read).
- **Recount nightly** and alert on drift, which means some path creates or deletes without the counter.
- **Keep enforcement and invoicing separate.** The counter is fast and refuses work; invoices come from metered events. Compare the two each period.
- **Align the period to the subscription's,** or say plainly that allowances reset on the calendar month. Customers check.

## What Happens at the Limit

| Behavior | Use it when | Watch for |
| --- | --- | --- |
| **Block** (hard) | Each unit costs you real money, the customer asked for a cap, or the plan is free | Blocking in the middle of something |
| **Charge** (overage) | The customer agreed to overage prices | Surprise bills; pair it with alerts and a cap the customer sets |
| **Allow and tell** (soft) | The overrun is small, cheap and probably honest | Soft limits nobody follows up become the real limit |
| **Slow down** | Throughput is what the plan sells | Looking like an outage; say it's the plan |

My default is hard limits on Free and soft ones on paid plans: let a paying customer run a stated margin over for a stated time, tell their admins on the first day, then block. A business in its busiest week shouldn't find out about a limit from an error page.

Whatever the behavior:

- **Block creation, not access.** At the limit, customers can still read, edit, export and delete what they have. Never block the actions that get them back under.
- **Warn before.** Notify the people who can act at 80% and at 100%, once each per period.
- **Write it on the pricing page:** what counts, whether the limit is hard, and when it resets.

## Seats

A seat limit counts people, and needs a few more decisions:

- **Define who takes a seat.** Deactivated people, service accounts and view-only guests usually shouldn't. Vendors differ widely on this, and it's part of the price ([What Counts as a Seat](/books/workplace-and-collaboration/plans-pricing-and-seats#what-counts-as-a-seat)).
- **A pending invitation holds a seat,** and expires. Otherwise five people accept invitations to the last one.
- **Two checks, two messages.** "Your company has no seats left" goes to an admin; "you haven't been assigned a seat" goes to the person.
- **Don't fail a directory sync over a seat.** Create the account without a seat and tell the admin. Rejecting the record leaves the two systems disagreeing about who works there.
- **Count from dated assignments,** so the bill and the limit come from the same rows ([Counting Seats](/books/workplace-and-collaboration/billing-and-seat-management#counting-seats)).

## Trials

A trial is a grant of a real plan version with an end date, sitting on top of Free. When the range ends, the customer is back on Free with nothing to run. Trial the plan you sell, so nobody builds on a combination they can't buy, and cap the few features that cost you real money or attract fraud.

- **Once per customer, as a rule.** An extension is a new dated grant with a reason, not an edited date.
- **The end is a downgrade,** with the same warnings and the same care for what they made.
- **No payment, no grace.** Dunning grace is for customers who have paid before. The two blur easily: when a Stripe trial ends with no payment method, the default is to create an invoice, and an unpaid one moves the subscription to `past_due`, the same status as a loyal customer with an expired card ([Stripe: Trials](https://docs.stripe.com/billing/subscriptions/trials)). Choose `cancel` or `pause`, or have the mapping check whether anything was ever paid.

## Downgrades Over the New Limit

A customer with 140 projects moves to a plan that allows 100. My rule: **a plan change never deletes customer data.** It freezes, hides or disables, and upgrading brings it all back.

1. **Show it before they confirm.** "40 projects will become read-only. Single sign-on will turn off." Compute it by resolving the new plan against current usage.
2. **Let them choose what stays active.** Default to the most recently used; let an admin swap later.
3. **Freeze the rest.** Read-only, exportable, deletable, clearly labeled. Nothing new is created until they're under.
4. **Pause automations; don't delete them.** Scheduled jobs, integrations and webhooks keep their configuration and say why they stopped.
5. **Never let a downgrade weaken security silently.** Private things stay private. If single sign-on goes, make sure owners have another way in before it does.

Products differ here more than customers expect. Airtable says moving to Free "doesn't delete your data", though snapshots past the shorter retention window "are removed and can't be recovered, even if you upgrade later" ([Airtable](https://support.airtable.com/articles/3051898591-upgrading-and-downgrading-your-airtable-workspace-plan)). Notion removes guests beyond the Free plan's 10 when the downgrade takes effect ([Notion](https://www.notion.com/help/plan-downgrade)). Slack's free plan shows 90 days of history and deletes data more than a year old ([Slack](https://slack.com/help/articles/27204752526611-Feature-limitations-on-the-free-version-of-Slack)).

If free storage has to end somewhere, make that a published retention policy with its own notice and its own clock ([Data Retention & Deletion](/docs/building-blocks/data-retention#retention-windows)), never a side effect of the plan change.

## Past Due, Paused and Cancelled

Billing has many states; the product needs a few levels of access. Write the mapping down once:

| Subscription | Access |
| --- | --- |
| Active, or cancelled with time left | Everything they paid for, to the end of the period |
| Past due, within grace | Everything, with a notice to the people who can fix the payment |
| Past due, grace over | The Free plan, with whatever is over its limits frozen |
| Paused by the customer | Read and export |
| Ended | The Free plan, or read and export for a stated time if there's no Free |
| Fraud or a legal hold | Restricted by a cap, immediately |

Step down; don't cut off. A failed card is usually an accident, and locking a customer out of their own data turns a billing problem into a hostage situation. Export works at every level except the last, where counsel or the fraud team decides.

## From Billing Events to Grants

The billing system knows what was bought; the product needs its own copy to answer quickly. Build the copy as a projection you could throw away and rebuild.

1. **Treat an event as a hint.** On any subscription event, fetch the subscription's current state and rewrite that customer's rows from it in one transaction. Applying events as changes breaks, because they repeat and arrive out of order: Stripe "doesn't guarantee the delivery of events in the order that they're generated" and retries for up to three days ([Stripe: Webhooks](https://docs.stripe.com/webhooks)). Its entitlement summary event also lists at most 10 entitlements, so a handler that trusts the payload fails on the customer with 11.
2. **Don't make a buyer wait for a webhook.** When checkout returns, run the same refresh directly. Paying and still seeing the paywall is the worst moment in the product to be eventually consistent.
3. **Set the end to the paid-through date plus grace.** Each renewal extends it. An open-ended grant turns a lost cancellation into free service forever; one that ends exactly at renewal turns a late event into an outage. A confirmed cancellation sets the exact end.
4. **Run a repair job.** Nightly, compare every live subscription with the grants, in both directions. Paying without access is urgent. Access without paying goes to a review queue, because the cause is often a promise someone forgot to record. [Reconciliation](/docs/money/reconciliation) covers the general method.

**When billing is down, the product shouldn't notice.** No request path calls the billing provider. Existing customers keep the grants they have, and the grace in the end date absorbs a missed renewal. Only buying and changing plans stop.

If your own entitlement store is down, serve the last resolved copy. With no copy at all, I'd allow reads and cheap actions, and refuse whatever costs real money or can't be undone.

## Caching

Cache a customer's whole resolved set, not single answers. It's small, it's read on almost every request, and it changes rarely.

- **Expire at the earlier of a short TTL and `next_change_at`,** or a trial outlives its end. A minute is a good TTL; it also bounds how late a grant scheduled for the future shows up.
- **Invalidate on every write** to a plan or override, and read fresh after a purchase ([Invalidation](/docs/architecture/application-caching#invalidation)).
- **Cache the limit, never the usage,** for anything with a hard limit. The claim runs against the real counter.
- **Keep entitlements out of long-lived tokens.** A session token minted this morning still says Pro tonight. Put the customer ID in the token and look the rest up.

## Exceptions and Contracts

Sales will promise things. Make the promise a row with an amount, a reason, an end date, the person who asked and a different person who approved it. The table above refuses one without them. Warn the account owner before it ends, because the customer has usually forgotten it was temporary.

AWS's quotas work this way at scale: every quota has a default, and applied quotas "are overrides, or increases for a specific quota, over the AWS default value", requested and then approved, denied or partly approved ([AWS: Service Quotas](https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html)).

A signed deal outside the catalog deserves better than a stack of exceptions. Give it a private plan version that mirrors the contract, granted with `source = 'contract'` for the contract's term. Renewal, support and finance then read one thing. Keep exceptions for what's temporary.

Review both each quarter. An exception granted to five customers is a hole in the pricing page.

## Self-Hosted Licenses

Software running on the customer's machines can't ask your database, so the grant travels as a signed file: customer, features, limits and effective period, signed with your private key and verified offline with the public key in the product. Load it as one more source into the same resolver, so product code can't tell the difference.

- **Decide what expiry does, and say it early.** GitLab's self-managed instance goes read-only when a license expires, and shows administrators a notice 30 days before ([GitLab: License file](https://docs.gitlab.com/administration/license_file/)). Never stop a customer's running system from reading its own data.
- **Expect counts to drift.** GitLab applies a new license when users exceed it by 10% or less and bills the difference at the next renewal; beyond that, the customer has to buy more users first.
- **Don't fight the administrator.** They control the clock and the binary. A license file keeps honest customers accurate, and the contract handles the rest.

## "Why Can't I Use This?"

That question is the test of the whole design. Support should answer it from one screen, without an engineer:

- **The decision,** from the same function product code calls, for a chosen customer, person, feature and time.
- **Each layer's answer:** flag, permission, entitlement, seat, usage. Half of "my plan is broken" is a missing role.
- **Every grant behind it,** with its source, period and link to the subscription or contract. That's the `because` column above.
- **The history:** what changed and who did it. Plan and override changes go in the [audit trail](/docs/building-blocks/audit-trails#what-a-record-holds) in the same transaction.

Show customers their version too: what they have, how much they've used, and when it ends or resets. Log refusals with their reason, but not every approval. Refusals by feature and plan tell product where customers hit the wall, and a sudden rise on one feature usually means a catalog mistake.

## Build or Buy

My default is to build the model above and buy the billing engine. The resolver is small, it sits in the path of every request, and it encodes rules that are yours.

- **Your billing provider's entitlements** suit a product with only switches. Stripe maps features to products and tells you when to grant and revoke, and recommends you "persist these entitlements internally for faster resolution" ([Stripe: Entitlements](https://docs.stripe.com/billing/entitlements)). Limits, counting and exceptions remain yours.
- **An entitlement service** (OpenMeter, Stigg) earns its cost when metered allowances are central, or when pricing people change plans weekly and shouldn't need a deploy. Ask what happens to your product when theirs is down.
- **A feature flag tool** is fine for enforcement, fed from your grants.

Whichever you choose, own the feature keys, the one function product code calls, and a local copy of what each customer has. Then changing vendors changes one adapter.

## Checklist

- **No plan names in product code;** a build check enforces it.
- **Subscription, entitlement, permission and flag** are separate, with separate owners.
- **Every grant has a source, a value and an effective period,** and unlimited is explicit.
- **Plan versions are immutable,** and grandfathering is decided per change.
- **One resolution order:** highest base, plus add-ons, then the lowest cap. No grant means no.
- **The check lives in the operation,** and refusals name the limit, the usage and the fix.
- **Check and claim are one atomic step,** with a nightly recount.
- **Reading, exporting and deleting work** over the limit and past due.
- **Plan changes never delete data,** and the customer sees the effects before confirming.
- **Grants are rebuilt from billing's current state,** with a two-way repair job and no billing call in a request.
- **Caches expire at the next grant boundary.**
- **Exceptions have an end, a reason and a second person's approval.**
- **Support can see why,** for any customer at any time.

## References

**Reference**

- [Stripe: Entitlements](https://docs.stripe.com/billing/entitlements), features attached to products, when feature changes reach existing subscriptions, the summary event and its 10-entitlement maximum, and persisting entitlements
- [Stripe: Receive events in your webhook endpoint](https://docs.stripe.com/webhooks), retries for up to three days, unordered delivery and duplicates
- [Stripe: Configure trial offers](https://docs.stripe.com/billing/subscriptions/trials), what happens when a trial ends with no payment method
- [AWS: What is Service Quotas?](https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html), default and applied quota values and increase requests
- [OpenMeter: Entitlements](https://openmeter.io/docs/billing/entitlements/overview), metered, static and boolean types
- [Stigg: Feature types](https://docs.stigg.io/documentation/managing-customers-and-subscriptions/entitlements/feature-types), boolean, configuration and metered types
- [PostgreSQL: INSERT](https://www.postgresql.org/docs/current/sql-insert.html), row locking and conditions in `ON CONFLICT DO UPDATE`
- [MDN: 402 Payment Required](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/402), a reserved status with no standard use

**In practice**

- [Airtable: Upgrading and downgrading your workspace plan](https://support.airtable.com/articles/3051898591-upgrading-and-downgrading-your-airtable-workspace-plan), data kept over the limit, creation blocked, and snapshots removed
- [Notion: What happens when I downgrade my plan?](https://www.notion.com/help/plan-downgrade), guests removed beyond the Free limit, files kept
- [Slack: Feature limitations on the free version](https://slack.com/help/articles/27204752526611-Feature-limitations-on-the-free-version-of-Slack), 90 days of visible history and deletion after a year
- [GitLab: License file](https://docs.gitlab.com/administration/license_file/), read-only on expiry, the 30-day notice and users over license
