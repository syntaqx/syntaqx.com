+++
title = "Replacing a System"
description = "Moving off a legacy system or vendor: Strangler Fig, cutover options, crosswalks, suppressed side effects, reconciliation, rollback windows and exit plans."
category = "Architecture"
order = 209
tags = ["architecture", "migration", "cutover", "legacy", "data-portability", "reconciliation"]
+++

Every system is eventually replaced. The hard part isn't the replacement: it's that the old system runs the business meanwhile, holding in-flight state (renewals that bill tonight, signed-in sessions, half-done work), and customers notice mistakes before you do. A store's version is the Commerce volume's [Replatforming & Migration](/books/commerce/replatforming).

My rule: **replace a live system in slices, prove each slice against the old system before it takes over, and never let both systems act on the same customer at once.** Below: choosing a cutover, mapping identities, loading without side effects, running dark, reconciling, keeping a way back, and keeping the next replacement possible.

## Strangle Instead of Rewriting

The tempting plan is a complete rewrite that takes over on one day. [Fowler's Strangler Fig](https://martinfowler.com/bliki/StranglerFigApplication.html) warns against it: "Replacing a serious IT system takes a long time, and the users can't wait for new features," and teams have "seen this simple-sounding plan go down in flames most of the time". Instead, build alongside the old system and move behavior over piece by piece until it can be switched off.

Three things make that work:

- **Seams.** A place where calls or data can be redirected without the caller knowing: a routing layer in front of an API, an event the old system already publishes, a module boundary, a file feed. Finding seams is most of the design work; where none exists, the first slice builds one.
- **Transitional architecture.** Cartwright, Horn and Lewis define it as "software elements installed to ease the displacement of a legacy system that we intend to remove when the displacement is complete" ([Patterns of Legacy Displacement](https://martinfowler.com/articles/patterns-legacy-displacement/)): the router, crosswalk tables, comparison jobs, side-effect switches. Budget for it and give it an owner, or temporary code becomes permanent.
- **Slices that deliver value.** Each slice moves real behavior or customers, so the business sees progress and the team learns how the old system really behaves (rarely what its documentation says) before the riskiest slices.

For a vendor, you can't put a router inside its SaaS, but you can move customers, regions or product lines one group at a time.

## Big Bang, Phased or Parallel

The patterns literature names three ways to move the work ([Patterns of Legacy Displacement](https://martinfowler.com/articles/patterns-legacy-displacement/)):

| Option | What it means | Good for | Costs |
| --- | --- | --- | --- |
| **Big bang** | A **Stop the World cutover**: "suspend normal business activities while cutting over to new system" | Small systems, one team, a vendor contract that ends on a date | Every error surfaces at once, to everyone |
| **Phased** | A **Canary Release** by cohort: "roll out a change to a subset of users", one region, branch, plan or billing day at a time | Most replacements of customer-facing systems | Two live systems for weeks or months, operated side by side |
| **Parallel** | Both systems process the same inputs; outputs are compared | Calculations (billing, pricing, tax, payroll, scheduling) where a mismatch is the bug you're hunting | Double the work, and dangerous if both act |

**Parallel comparison**, where the new system computes and nothing leaves it, is cheap and catches mapping errors early. **Parallel operation**, where people enter work twice or both systems send messages and charges, is expensive, error-prone, and the source of double billing.

My default: phase by cohort, run each cohort through a comparison cycle before it goes live, and let exactly one system act on any customer at any moment. A rehearsed big bang is right when the whole business is one cohort, or when the old system disappears on a date you don't control. The hardest public examples are bank core conversions, in [Core Modernization & Conversions](/books/banking-and-lending/core-modernization#big-bang-or-progressive). Pick the calendar too: never cut over billing the week of a month-end close, or scheduling at the start of a busy season.

## Crosswalks and ID Mapping

Link every migrated record permanently to its source in a crosswalk of external IDs, one row per source key, not a `legacy_id` column on each table; the shape and rules (IDs as text with leading zeros intact, links dated rather than deleted, one open link per source key) are in [Crosswalks of External IDs](/docs/building-blocks/record-linkage#crosswalks-of-external-ids). A migration adds one column: the batch that created each link.

```sql
CREATE TABLE migration_batches (
  id             UUID PRIMARY KEY DEFAULT uuidv7(),
  source         TEXT NOT NULL,          -- 'legacy-billing', 'old-processor'
  cohort         TEXT NOT NULL,          -- 'region-west', 'plan-annual', 'all'
  kind           TEXT NOT NULL CHECK (kind IN ('full', 'delta', 'rerun')),
  input_sha256   TEXT NOT NULL,          -- checksum of the export file as received
  mapping_version TEXT NOT NULL,         -- version of the transform code and mappings
  started_by     TEXT NOT NULL,
  started_at     TIMESTAMPTZ NOT NULL,
  finished_at    TIMESTAMPTZ,
  created_count  INTEGER,
  updated_count  INTEGER,
  rejected_count INTEGER
);

CREATE TABLE account_external_ids (
  tenant_id     UUID NOT NULL,
  source        TEXT NOT NULL,
  source_xid    TEXT NOT NULL,           -- as the source wrote it
  account_id    UUID NOT NULL REFERENCES accounts (id),
  linked_at     TIMESTAMPTZ NOT NULL,
  unlinked_at   TIMESTAMPTZ,
  link_reason   TEXT NOT NULL CHECK (link_reason IN ('migration', 'reviewed', 'merge')),
  batch_id      UUID REFERENCES migration_batches (id),
  PRIMARY KEY (tenant_id, source, source_xid, linked_at)
);

CREATE UNIQUE INDEX account_external_ids_open_idx
  ON account_external_ids (tenant_id, source, source_xid)
  WHERE unlinked_at IS NULL;
```

- **One crosswalk per entity you load:** accounts, addresses or sites, contracts, assets, payment methods, so any value traces to its export line.
- **Re-runs are idempotent.** The loader finds its target by open source key and updates instead of inserting a duplicate, so a failed batch can be fixed and rerun ([Idempotency](/docs/requests/idempotency)).
- **Wrong links are closed, not edited.** When reconciliation finds a record on the wrong account, the bad link gets `unlinked_at` and a corrected one opens with `link_reason = 'reviewed'`, so anything done under the first link still explains itself.
- **Vendor mapping files land here too.** A processor importing stored cards returns a file linking the previous processor's customer and card IDs to new ones ([Stripe: Import payment data](https://docs.stripe.com/get-started/data-migrations/pan-import)); load it into the payment method crosswalk with the old processor as source.
- **Keep your own primary keys.** Yours never change because a source did, so the next migration doesn't rewrite every foreign key.

Deduplicate before loading, with rules the business agrees to, not inside the loader. Migrations surface every duplicate the old system tolerated; route candidates to a review queue with thresholds as in [Review Bands](/docs/building-blocks/record-linkage#review-bands), and keep every source ID on a merge's survivor so both histories land in one place. Never auto-merge two records that both have active contracts or stored payment methods.

## Load With Side Effects Off

A bulk load looks like real activity. Ten thousand new accounts trigger ten thousand welcome emails; a contract with a past start date triggers an overdue invoice; an attached payment method triggers a verification charge; a state change fires the webhook every integration listens to.

**Every outbound side effect is suppressed for migrated records until their cohort goes live:** messages, charges, receipts, outbound webhooks, partner notifications, scheduled jobs. I build it two ways, and use both:

- **A cohort flag checked at the gate.** If outbound messages pass through one gate ([One Outbound Gate](/docs/building-blocks/notifications#one-outbound-gate)) and charges through one payment service, the check is one line in each: is this record's cohort live? Blocked sends are logged with a reason, so you can prove nothing went out.
- **A migration actor on every write.** The loader writes as a typed actor (`migration:<batch_id>`), and consumers that would trigger side effects ignore its events ([Typed Actors](/docs/building-blocks/audit-trails#typed-actors)).

Imported state keeps its history. A contract keeps its original sale date, paid-through date, next bill and service dates, and remaining entitlements; an open invoice keeps its date, due date and lines so aging continues across the switch. [Stripe's subscription import guidance](https://docs.stripe.com/billing/subscriptions/import-subscriptions) states the rule: with six months left on a yearly subscription, the imported `billing_cycle_anchor` and `start_date` must reflect that mid-cycle term, and scheduling imports to start in the future lets you "review the import before you start to bill your customers in production". Anything imported "starting today" double-bills prepaid customers and resets every renewal notice. Dates follow [Time](/docs/fundamentals/time): a one-day shift across thousands of contracts is a time zone or end-of-month bug, not noise.

## Dark Launch and Shadow Reads

Before a cohort moves, the new system does its work in the dark. **Dark Launching** is calling "a new back end feature without using results in order to assess its performance impact" ([Patterns of Legacy Displacement](https://martinfowler.com/articles/patterns-legacy-displacement/)); for a replacement, correctness matters as much as performance. [Shadow and Dark Launches](/docs/delivery/deployment-strategies#shadow-and-dark-launches) covers the deployment mechanics.

- **Shadow reads.** The router calls both systems, returns the old answer, and records any difference. [GitHub's Scientist](https://github.com/github/scientist) is the reference: the existing path is the **control**, the new one the **candidate**, `run` "will always return whatever the `use` block returns" (the control), candidate exceptions are caught and recorded, and mismatches are published for debugging. Normalize before comparing (ordering, rounding, time zones), or the mismatch log fills with noise nobody reads.
- **Shadow computations.** For batch work, the new system computes the cohort's next cycle (invoices, schedules, renewals, payouts) and a comparison job diffs it line by line against the old system's.
- **Shadow writes are the dangerous kind.** If the new system must process writes to stay current, it does so with side effects off and writes only to its own store. A shadow that can send an email or charge a card isn't a shadow.

A dark launch ends when a cohort's mismatch rate is zero or every difference is explained and accepted in writing. Where the old system was wrong, decide whether the new one matches the bug at cutover or the customer sees a change, and if they do, tell them first.

## Reconciliation

Prove each cohort correct before go-live. Reconciliation reads the legacy export and the new system's tables independently, never through the loader's code, so a loader bug can't hide itself ([Reconciliation](/docs/money/payment-states#reconciliation)).

- **Counts by type and status.** Active accounts, open contracts by plan, assets, open invoices, payment methods, users by role: legacy versus new, every difference explained.
- **Sums to the cent.** Open receivables, receivables by aging bucket, prepaid and credit balances, deferred revenue, recurring value by plan ([Money & Amounts](/docs/money/amounts)).
- **Next dates.** Next bill date, next renewal, next scheduled action, for every contract, in both systems.
- **Credentials.** Every customer on automatic payment has a default payment method in the new system, and the mapping file's last four digits and expiry match the legacy record.
- **The shadow cycle.** The new system's computed cycle matches the old one's, line by line.
- **Samples read by a person.** A couple of dozen records end to end, including the oddest plans, the largest customers, accounts in collections and anything flagged in deduplication. Automated checks find what you thought of; a person finds the rest.

Reconciliation is a gate, not a report. A cohort goes live only when it passes and someone with authority approves; record the approval, the report and its batch IDs. Processors work the same way: Stripe sends a validation summary and imports card data only "after your explicit approval" ([Stripe: Import payment data](https://docs.stripe.com/get-started/data-migrations/pan-import)).

After go-live, watch for what reconciliation missed: approval rates on the first recurring charge run, declines by code, refunds for double charges, and contacts that start with "why was I charged". A new merchant account is a predictable source of declines: Stripe warns that issuers "might not recognize the new MID", lists the decline codes that tend to appear, and recommends ramping volume with one-time and customer-initiated payments before recurring ones.

## Cutover and the Rollback Window

Each cohort moves through these phases, each with an owner and an exit criterion:

1. **Transitional load.** A full export is archived unchanged with a checksum, then loaded with crosswalk rows and side effects suppressed.
2. **Dark launch.** The new system computes the cohort's work; comparisons run; breaks loop back to the mapping and a rerun.
3. **Cutover.** The old system stops acting for the cohort (recurring billing paused or cancelled, scheduled jobs disabled for those records), a final delta export catches changes since the load, and the new system starts acting. Stop the old system first. Stripe's warning applies to any two billing systems: cancel the old subscriptions as soon as the new ones are active "or you'll bill your customers twice".
4. **Rollback window.** For a defined period after cutover, the cohort can go back. That requires the old system's records to stay untouched (paused, not deleted), and the new system to record everything it did (charges taken, messages sent, customer changes) so it can be replayed or reversed. A rollback after the new system has billed is a reconciliation in reverse, not a switch; decide before cutover who can order one and what they check first.
5. **Retire.** When the last cohort's rollback window closes, the old system stops running. What's left is an archive.

Write the rollback window down as a number before cutover: long enough to cover one full cycle (a billing period, a payroll run, a month-end close), short enough that the two systems' data doesn't drift apart. Customer changes during the window are the hard part: a rollback must carry them back, or they're lost.

## Keep the Old System as a Read-Only Archive

Some of what doesn't migrate you must keep: regulated records, signed documents, history a court or auditor may request. Exports also lose detail: a service history may arrive as job rows with dates and totals while the regulated detail stays behind.

- **Keep every original export unchanged,** with checksums, encrypted at rest, for the longest retention period of anything in it ([Retention Schedules by Record Type](/docs/building-blocks/data-retention#retention-schedules-by-record-type)). Card numbers never land here; they move processor to processor.
- **Make the archive retrievable** by the keys people ask with (customer, address, document number, date), not a bucket only one engineer can search. A crosswalk row from the new record to the archived source is the cheapest index there is.
- **Export the old audit trail before you leave.** Activity logs rarely migrate and are often requested later; some vendors keep them for a limited period and don't export them. Pull every change log while you have access.
- **Read-only means read-only.** If the old system stays up for lookups, revoke write access for everyone, administrators included, and turn off its scheduled jobs and integrations. An old system that can still send a reminder eventually will.

## Vendor Exports and Lock-In

Switching cost is set by what the old system lets you take; find out before you sign. Three layers decide it:

- **Self-serve exports.** CSV and spreadsheet exports carry current values, rarely history, relationships, documents or audit logs.
- **APIs.** A bulk export endpoint or warehouse connector is portability in principle; rate limits, paid tiers and missing objects decide it in practice.
- **Credentials.** Card numbers, password hashes and signing keys can't leave through an ordinary API, by design. They move through a special process or not at all.

### Payment Credentials

Stored cards live in a processor's vault, so the old processor exports card numbers directly to the new one. [Stripe's process](https://docs.stripe.com/get-started/data-migrations/pan-import) is the clearest public description: the previous processor encrypts the data with Stripe's PGP key and uploads it to a dedicated SFTP server; Stripe validates it, imports after approval and returns the mapping file. What doesn't move: card security codes (PCI DSS prohibits storing them after authorization), data the old processor never stored, and subscriptions and invoices, which move separately. Processors "can take anywhere from a few days to several months to produce a final export", and some charge a fee, so request the export first.

The reverse has its own conditions. Stripe exports card data only to a PCI DSS Level 1 processor that provides its Attestation of Compliance or a listing on Visa's registry of service providers, with a PGP key of 4,096 bits or more hosted on one of its domains, and doesn't export payment history or subscriptions ([Stripe: Request a payment data export](https://docs.stripe.com/get-started/data-migrations/pan-export)). Read your processor contract's export clause before signing: Stripe notes that a previous processor "might be contractually obligated to release your data on request". Who provisions network tokens, and whether card data sits in a processor-agnostic vault, decides how hard this is; [Processor Routing](/books/payments/processor-routing#tokens-decide-how-free-you-are) covers that choice.

### Identities and Passwords

Identity providers are the other credential lock-in. Whether password hashes can leave, and in what algorithm, varies: Auth0 exports them only by support ticket, not on its free tier, with no committed date ([Auth0: Export Data](https://auth0.com/docs/troubleshoot/customer-support/manage-subscriptions/export-data)). The alternative is migrating users as they sign in: Amazon Cognito's user migration trigger verifies a user against the old directory on first sign-in so they "can continue using their existing passwords and do not have to reset them" ([Amazon Cognito: Importing users](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pools-import-users.html)). Users who never return get a reset email at the end. [Plan the Exit](/docs/security/identity-providers#plan-the-exit) has the rest.

## Plan the Exit Before You Enter

Every system you adopt (or [buy](/docs/development/build-vs-buy)) is a future replacement. Early decisions make that ordinary instead of heroic:

- **Your own primary keys everywhere.** Vendor IDs live in crosswalks or source-keyed mapped columns, never as the key other tables reference.
- **One boundary per vendor.** If your code reaches the payment processor, identity provider or tax engine through one module, swapping what's behind it is a project, not a rewrite.
- **Know the export path for every credential** (cards, password hashes, keys) before data goes in, and get the export commitment in the contract.
- **A tested export.** Run a full export yearly and load it somewhere, as you test backups ([Restores Are What Matter](/docs/operations/disaster-recovery#restores-are-what-matter)). An export nobody has loaded is a hope.
- **Your own copy of what matters.** Events, ledger entries and audit records the business depends on live in your systems, not only the vendor's dashboard.

If you build a platform others adopt, you owe them the same: a full tenant export of every entity, version and history in documented formats, a bulk API, a written commitment to cooperate with credential exports through your processor, and a retention policy for a departed tenant's data that covers their record-keeping obligations. Customers need these anyway, and the onboarding importer (templates, validation with a failure file per rejected row, dry runs, idempotent reruns, dependency order) is the same code run in reverse.

## Checklist

- **Slices, not a rewrite:** seams identified, transitional architecture budgeted and owned, each slice moving real behavior or customers.
- **Phased by cohort by default,** with a comparison cycle before each cohort goes live, and one system acting on any customer at a time.
- **A crosswalk per migrated entity,** source IDs as text, dated links, the batch on every link, your own primary keys untouched.
- **A run log per batch:** who ran it, input checksum, mapping version, counts, and a failure file per rejected row.
- **Side effects suppressed** for migrated records until their cohort is live, enforced at the outbound gates and logged.
- **History imported, not reset:** original dates, paid-through dates, next dates and open items with their lines.
- **Dark launch with shadow reads or computations,** returning the old answer and recording every mismatch.
- **Reconciliation as a recorded gate:** counts, sums to the cent, next dates, credentials, a shadow cycle and human samples.
- **Cutover stops the old system first,** then a delta load, then the new system, with a written rollback window covering one full cycle.
- **A read-only archive** of original exports and audit logs, retrievable by customer for the full retention period.
- **The exit path known before adoption:** credential exports, contract terms, a tested annual export.

## References

**Reference**

- [Martin Fowler: Strangler Fig](https://martinfowler.com/bliki/StranglerFigApplication.html), gradual replacement over a rewrite, seams and transitional architecture
- [Cartwright, Horn and Lewis: Patterns of Legacy Displacement](https://martinfowler.com/articles/patterns-legacy-displacement/), Transitional Architecture, Dark Launching, Canary Release, Stop the World cutover and parallel running
- [GitHub: Scientist](https://github.com/github/scientist), control and candidate code paths, returning the control's result, catching candidate exceptions and publishing mismatches

**In practice**

- [Stripe: Import payment data](https://docs.stripe.com/get-started/data-migrations/pan-import), processor-to-processor PGP and SFTP transfer, validation and explicit approval, the mapping file, what can't be imported, export timelines, new-MID declines and contractual release of data
- [Stripe: Request a payment data export](https://docs.stripe.com/get-started/data-migrations/pan-export), exports only to PCI DSS Level 1 processors with an AOC and a 4,096-bit PGP key; no history or subscriptions
- [Stripe: Migrate subscriptions using the APIs](https://docs.stripe.com/billing/subscriptions/import-subscriptions), billing cycle continuity and future start dates for review before billing
- [Auth0: Export Data](https://auth0.com/docs/troubleshoot/customer-support/manage-subscriptions/export-data), password hash exports by support ticket, not on the free tier and not at a guaranteed time
- [Amazon Cognito: Importing users into a user pool](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pools-import-users.html), migration on first sign-in without password resets, and bulk CSV import
