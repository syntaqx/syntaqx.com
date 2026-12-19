+++
title = "Reconciliation"
description = "Compare two independent records of the same thing, sort timing from real breaks, and fix what's wrong with a correcting entry, so no mistake is hidden."
category = "Money"
order = 803
tags = ["payments", "reconciliation", "ledger", "data-quality", "controls"]
+++

Your ledger says the processor owes you $450.50 for Thursday. The processor's file says $397.99. Both systems are working, both totals are internally consistent, and at least one of them is wrong. Reconciliation is the routine that finds the gap the next morning, itemizes it, decides who is right about each item, and corrects the record without erasing the mistake.

It applies wherever two parties record the same events: a bank statement, a partner's invoice, a blockchain, a carrier's count, a warehouse shelf, a copy of someone else's data. The ledger being checked is covered in [Payment States & Ledgers](/docs/money/payment-states#double-entry-ledger), moving the files in [File & Batch Exchange](/docs/building-blocks/file-exchange), and proving a one-time migration in [Replacing a Running System](/docs/architecture/replacing-systems#reconciliation).

## Compare Against Something Independent

A check is worth only as much as the independence of its two sides. A ledger whose debits equal its credits proves its arithmetic; it says nothing about a transfer that never left the bank.

- **Use a source that learned about the event another way.** The bank's statement qualifies. A report your own service generated from your own table doesn't, and neither does a partner's dashboard that shows the numbers you sent them.
- **Give the check its own data path.** Read the raw file and the ledger directly, not through the code that posted the entries. If both sides pass through one mapping function, its bug appears on both sides and cancels out.
- **Separate the people too.** Whoever can move the money or stock shouldn't be the only person who signs off that it's all there. The US government's internal control standards ask managers to separate "authority, custody, and accounting", and to design another control where a team is too small to ([GAO Green Book, 10.21 to 10.23](https://www.gao.gov/assets/gao-25-107721.pdf)).

Write down each reconciliation you run as one line: what is compared, against what, at what grain, how often, and who owns the differences. Anything you owe, hold or bill on that isn't on the list is unchecked.

### Who Is Right

An independent source isn't automatically the correct one. Decide in advance which record wins for each kind of fact:

| Fact | Record that usually wins |
| --- | --- |
| Whether money moved, and how much | The bank, or the finalized chain |
| What a processor or partner did, and what it charged | Its itemized file, checked against the contract |
| What should have happened | Your own orders, instructions and agreements |
| Whose count sets the bill | The one the contract names |
| What is physically there | A count, repeated before you act on it |

"Wins" means the other side gets corrected, not that the winner goes unquestioned. A bank can post a duplicate, and an invoice can be accurate about what was billed and wrong about the rate. When a partner's record is wrong, send them the evidence and keep the break open until they fix it. Don't adjust your books to agree with an error.

## Pick the Grain and the Key

**Match at the finest grain both sides share.** Totals hide errors that offset: one customer overcharged $700 and another undercharged $700 reconcile perfectly. Compare totals first as a cheap alarm, then match items to learn anything.

**Put your own ID in everything you send.** A reference the other side echoes back turns matching into a join. In order of strength:

1. **Your ID, echoed back.** A payout ID in a bank reference, an order number on an invoice line.
2. **Their ID, which you stored** when they first answered you.
3. **A composite:** amount, date window and counterparty, with no shared reference.
4. **Similarity:** an amount and a name that looks close. This only ever suggests a match to a person. [Record Linkage](/docs/building-blocks/record-linkage#review-bands) covers scoring and review.

## Normalize Both Sides First

Turn each source into one canonical shape before comparing: source, reference, match key, signed amount, currency or unit, business date, and the raw row it came from. The matcher then never sees a vendor's format. Most of the work is in five conversions:

- **Sign.** Pick one viewpoint, such as "positive means money came to you", and apply it to both sides. A refund that is positive in one file and negative in another doubles the difference instead of cancelling.
- **Unit.** Use integer [minor units](/docs/money/amounts) for money, and the same base unit for quantities. A case of 12 and 12 eaches are equal only after conversion.
- **Gross or net.** If their row is net of a fee and yours is gross, split the fee into its own item. Otherwise every row is a small break.
- **Date.** Use the [business date](/docs/fundamentals/time#business-dates-business-days-and-holidays), in a named time zone. Keep the source's original timestamp beside it.
- **Scope.** Include the same accounts, statuses and event types on both sides. An authorization isn't a capture.

Never compare across currencies. Run each currency as its own reconciliation, with conversions recorded as [two linked amounts](/docs/money/multi-currency#storing-both-amounts).

**Check that the input is complete before matching it.** A missing file looks just like a quiet day, and half a file looks like hundreds of breaks. Confirm that every expected file arrived and that its row count and control total agree with its contents. If they don't, stop: an incomplete run isn't a run.

## Match in Passes

Run the strictest rule first, remove what it matched, and give the next rule only the leftovers.

| Pass | Rule | Result |
| --- | --- | --- |
| 1. Exact | Same key and currency, one item each, equal amounts | Matched |
| 2. Grouped | Same key, several items on either side, equal sums | Matched as a group |
| 3. Tolerance | Same key, with a difference inside a named tolerance | Matched, and the difference is posted |
| 4. Composite | No shared key; amount, date window and counterparty agree, and only one candidate exists on each side | Matched, labeled as inferred |
| 5. Person | Everything else | A break, with suggestions |

Commercial tools use the same order. Modern Treasury evaluates its rules "sequentially" and advises putting the most specific first, with broad date-and-amount rules last ([Modern Treasury: Defining reconciliation rules](https://docs.moderntreasury.com/payments/docs/defining-reconciliation-rules.md)).

**One-to-many and many-to-one need a grouping key.** One deposit covers a day of sales; three installments pay one invoice; one order ships in two boxes. Find the field that says which items belong together and compare sums. Often the other party will give you the list: Stripe returns the balance transactions behind an automatic payout when you filter by payout ID, but can't for a manual payout, because you chose its amount ([Stripe: Payout reconciliation](https://docs.stripe.com/payouts/reconciliation)).

**Don't search for combinations that happen to add up.** Given enough open items, some subset will equal almost any deposit. That match is a coincidence that closes real breaks. If there's no grouping key, offer the combination to a person as a suggestion.

**Make runs repeatable.** Each run reads both sides as of a recorded cutoff, uses a recorded rule version, and stores the matches it made with the rule behind each one. Running it again on the same inputs gives the same result. A wrong match is released with a name and a reason, not deleted.

## Timing Differences Aren't Breaks Yet

A sale at 23:58 is in Thursday's ledger and Friday's file. It's a **timing difference**: correct on both sides, and due to clear on a date you can name. A **break** is a difference with no such explanation.

- **Give every item an expected-by date** when you record it: the last day the other side should show it, computed from that source's [calendar](/docs/fundamentals/time#business-dates-business-days-and-holidays). Until that day closes, an unmatched item is timing. Once it closes, the same item is a break, with no one having to notice.
- **Agree on the cutoff.** State when the day ends and in which zone, for both sides. Matching on an ID is safer than matching on a day. Stripe tells users to match rows by payout ID and not assume that report dates coincide with the dates payouts reach the bank ([Stripe: Payout reconciliation report](https://docs.stripe.com/reports/payout-reconciliation)).
- **Itemize the timing total.** "About $6,000 in transit" is a guess. A list of items, each with its clearing date, is an explanation.
- **Carry open items forward.** Each run takes in everything still unmatched, not only today's rows, or a late item never meets its partner.

## Tolerances Are Named, Approved and Posted

A tolerance is a decision to accept a difference you understand. Each one needs a reason (a currency rounding remainder, a bank's fixed wire fee), a limit, an owner, effective dates, and an account the difference posts to.

- **Amount** suits fees and rounding, where the cause has a known size.
- **Percentage** suits counts and measurements that never agree exactly. Say what it's a percentage of: a gap of 100 is 10% of 1,000 and 11.1% of 900. Pair it with an absolute cap, because 1% of a large number is a large number.
- **Time** is the expected-by date above.

The person who owns the loss sets the limit: finance for money, operations for stock, the contract for a partner's count. Engineers implement it as [data with effective dates](/docs/building-blocks/rules-as-data), and the person who clears breaks can't widen it.

**My rule: a tolerance closes the item but never hides the difference.** The cent or the fee posts to its own account, where it accumulates in public. "Ignore anything under $5" with no posting is how a systematic error of $4 per transaction runs for a year. Watch the total per tolerance each month: rounding should hover around zero, so a balance that only grows is a bug.

## Three-Way Reconciliation

Two records can agree and both be wrong. A third, from another party or at another grain, catches what the pair can't. The common shapes:

| Records | What the third one catches |
| --- | --- |
| Ledger, processor file, bank statement | The processor reported a settlement that never reached the bank |
| Bank, cash book, sum of each owner's balance | Bank and book agree while one owner's shortfall is covered by another's money |
| Purchase order, receipt, invoice | The invoice matches the order, but the goods never arrived |
| Enrollment, payroll deduction, carrier bill | The bill is right and the deduction is missing |

Build it as a set of two-way matches, each at its natural grain, not as one large join. Ledger to processor runs per transaction, processor to bank runs per batch, and ledger cash to bank runs on the closing balance. When one fails, the pair that disagrees tells you where to look.

Accounts payable uses "three-way match" for the purchase order version, with its own tolerances ([Two- and Three-Way Match](/books/banking-and-lending/accounts-payable#two-and-three-way-match)). Money held for other people adds the per-owner leg ([Three-Way Reconciliation](/books/property-tech/trust-accounting#three-way-reconciliation)).

## A Break Is a Record

Every unmatched or mismatched item past its expected date becomes a row with a type, an amount, an owner, the day it was first seen, a due date and, eventually, a resolution.

| Type | Typical cause | Usual resolution |
| --- | --- | --- |
| **Missing on their side** | Dropped transaction; an instruction that never went out | Ask them by reference; resend only once you know it didn't happen |
| **Missing on our side** | A change made in their dashboard, a lost webhook, an unexpected fee | Record the missing event from their record, linked to it |
| **Amount differs** | Unrecorded fee, partial capture, wrong rate | Correcting entry, or a claim against them |
| **Duplicate** | File imported twice, request retried without a key | Reverse the extra entry; recover the money if it really moved twice |
| **Misapplied** | Right amount, wrong customer or account | Move it with a new entry that cites the original |
| **Unidentified** | No usable reference | Hold it in suspense until someone identifies it |

**Investigate in the order that clears the most at once:** is the input complete, do the cutoffs and scope agree, did a format or mapping change, and only then, what happened to this item? A hundred breaks that appear overnight usually have one cause.

**Fix with a correcting entry, never an edit.** The original stays, the correction points to it, and the break points to the correction, so the fix is as auditable as the mistake ([Append-Only Records](/docs/money/payment-states#append-only-records)). If the cause was code, fix the code as well, or the break comes back tomorrow. A break that needs no entry still needs a written reason.

**Suspense is not a plug.** A suspense account holds money that really arrived and isn't identified yet. Posting a difference there to force the totals to agree turns a question into a false answer. The same goes for an adjustment called "reconciliation difference". Suspense that stays unclaimed still belongs to someone, and can become [unclaimed property](/docs/money/unclaimed-property).

**Two people for a write-off:** one proposes with evidence, another approves, and larger amounts go higher ([Write-Offs](/docs/money/accounting#write-offs)).

## Late, Restated and Duplicate Files

Sources change their minds. Design for three cases:

- **Duplicate.** Identify a file by its content hash as well as its name, so the same bytes imported twice do nothing. Give rows a unique key within their source too, because a partner can send the same rows in a new file.
- **Late.** The day stays open and visibly incomplete, and anything gated on it waits. When the file lands, run that day with that day's cutoff.
- **Restated.** A corrected file for the same day is a new version that supersedes the old one. Keep both, compare them, and release only the matches whose rows changed.

If the restated day is in a closed period, post the correction in the open one with the original date attached ([Closed Periods Stay Closed](/docs/money/accounting#closed-periods-stay-closed)).

## Materiality, Aging and Escalation

Materiality decides who looks first and how soon. It doesn't decide whether a break is recorded. Small breaks are the early sign of a systematic error, and size alone is a poor filter even in financial reporting: the SEC's staff says that "exclusive reliance on this or any percentage or numerical threshold has no basis in the accounting literature or the law" ([SAB 99](https://www.sec.gov/interps/account/sab99.htm)).

Age is the better signal. My starting policy, to adjust per source:

| Age past expected date | Action |
| --- | --- |
| 1 business day | Assigned to the owning team |
| 3 business days | Cause written down, or raised with the other party |
| 5 business days | Team lead |
| Period end, or any age above the material amount | Whoever signs the numbers |

Count age from the day the break was first seen, and don't let a rerun reset it. Report breaks **gross, not net**: $10,000 missing and $10,000 extra is $20,000 of open questions, not zero. The timers and reassignment are ordinary [workflow deadlines](/docs/building-blocks/workflows#timers-deadlines-and-escalations).

## What an Open Break Stops

A reconciliation nobody has to act on is a dashboard. Make it a control by naming what can't proceed:

| Open question | What waits |
| --- | --- |
| Cash held for customers is short or unexplained | All payouts from that account |
| One merchant's or customer's items don't match | That party's payout |
| A partner's invoice disagrees with your records | Payment of the disputed lines, per the contract |
| Any unexplained material break | The period close |
| A copied dataset is missing rows | Reports and automated decisions that read it |

- **Scope the gate to the risk.** One customer's $12 question shouldn't stop everyone's payout, and if it does, people will learn to override the gate.
- **Fail closed.** The gate asks for a completed run with no blocking breaks. If it checks only for breaks, a reconciliation that crashed passes.
- **Allow an override,** with a named approver, a reason and an expiry, recorded in the [audit trail](/docs/building-blocks/audit-trails).

## Reconciling Things That Aren't Money

The pattern holds, but the source of truth and the fix change.

**Physical stock.** The count is the independent record. Don't show the counter the expected quantity, recount before adjusting, and freeze or track movements during the count. Set limits by quantity and by value: Oracle's cycle counting supports both, each with separate positive and negative limits, and a count outside the quantity limit needs approval ([Oracle: Cycle count approval tolerances](https://docs.oracle.com/en/cloud/saas/supply-chain-and-manufacturing/26c/famml/how-cycle-count-approval-tolerances-are-calculated.html)). Regulation can set the cadence: covered US broker-dealers must count the securities they hold every calendar quarter and record unresolved differences within seven business days ([17 CFR 240.17a-13](https://www.law.cornell.edu/cfr/text/17/240.17a-13)).

**Usage, impressions and other counts.** Two systems that count events at different moments won't agree exactly, so the contract needs a tolerance, a denominator and a named controlling count. Compare period totals to decide the bill and daily totals to find the cause. Keep the raw events, because they settle the argument ([Disputes Over Counts](/docs/money/usage-based-billing#disputes-over-counts)).

**Mirrors and syncs.** When you keep a copy of another system's data, compare in stages: row counts per day or tenant, then a checksum per group, then rows only in the groups that differ. The source wins, so the fix is to re-sync the row. Still record each repair: a job that silently heals 500 rows a night is hiding a broken sync. Deleted rows are the usual gap ([Sync Strategies](/docs/building-blocks/integrations#sync-strategies), [Reconcile to the Source](/docs/data/data-pipelines#reconcile-to-the-source)).

## What to Measure

- **Automatic match rate, by count and by value.** A rate of 99.9% by count can still leave the largest item open.
- **Open breaks,** gross, by type and age, and the oldest one.
- **Time to resolve,** from first seen.
- **Breaks by root cause.** This is the list of fixes to make upstream. The goal is fewer breaks, not faster clearing.
- **Amount posted under each tolerance** per month.
- **Runs completed on time,** with complete inputs. Alert when a run is missing, not only when one fails.
- **Matches made or released by hand.** A rising share means a rule or a reference has stopped working.

A match rate that jumps to 100% deserves the same attention as one that falls. Someone may have widened a rule.

## Modeling It

Normalized items from both sides share one table, so a match is a group of items and a rule. Corrections live in the ledger; the break only points to them.

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE source_files (
  id             UUID PRIMARY KEY DEFAULT uuidv7(),
  source         TEXT NOT NULL,             -- one feed: 'processor:settlement'
  business_on    DATE NOT NULL,
  sha256         BYTEA NOT NULL,
  row_count      INTEGER NOT NULL,          -- verified against the file's trailer
  control_total  BIGINT NOT NULL,
  received_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  superseded_at  TIMESTAMPTZ,               -- set when a restated file replaces it
  UNIQUE (source, business_on, sha256)
);

-- One current file per feed per day; restatements keep the old one.
CREATE UNIQUE INDEX source_files_current_idx
  ON source_files (source, business_on) WHERE superseded_at IS NULL;

CREATE TABLE recon_items (
  id             UUID PRIMARY KEY DEFAULT uuidv7(),
  reconciliation TEXT NOT NULL,             -- 'ledger_to_processor'
  side           TEXT NOT NULL CHECK (side IN ('ours', 'theirs')),
  source_ref     TEXT NOT NULL,             -- unique within its source
  match_key      TEXT NOT NULL,             -- shared reference; the item's own ref if it has none
  amount         BIGINT NOT NULL,           -- signed minor units; positive means money in
  currency       TEXT NOT NULL,
  business_on    DATE NOT NULL,
  expected_by    DATE NOT NULL,             -- last day the other side should show it
  file_id        UUID REFERENCES source_files (id),
  raw            JSONB NOT NULL,
  UNIQUE NULLS NOT DISTINCT (reconciliation, side, source_ref, file_id)
);

CREATE TABLE recon_tolerances (
  id             UUID PRIMARY KEY DEFAULT uuidv7(),
  reconciliation TEXT NOT NULL,
  currency       TEXT NOT NULL,
  reason         TEXT NOT NULL,             -- 'fx_rounding'
  max_amount     BIGINT NOT NULL CHECK (max_amount > 0),
  posts_to       TEXT NOT NULL,             -- ledger account that takes the difference
  approved_by    UUID NOT NULL,
  valid_during   DATERANGE NOT NULL,
  -- one tolerance in force at a time, so a difference never has two reasons
  EXCLUDE USING gist (reconciliation WITH =, currency WITH =, valid_during WITH &&)
);

CREATE TABLE recon_runs (
  id             UUID PRIMARY KEY DEFAULT uuidv7(),
  reconciliation TEXT NOT NULL,
  business_on    DATE NOT NULL,
  cutoff_at      TIMESTAMPTZ NOT NULL,
  rules_version  INTEGER NOT NULL,
  completed_at   TIMESTAMPTZ                -- NULL: running, failed or inputs incomplete
);

CREATE TABLE recon_matches (
  id             UUID PRIMARY KEY DEFAULT uuidv7(),
  run_id         UUID NOT NULL REFERENCES recon_runs (id),
  rule           TEXT NOT NULL CHECK (rule IN ('exact', 'grouped', 'tolerance',
                   'composite', 'manual')),
  difference     BIGINT NOT NULL DEFAULT 0, -- ours minus theirs
  tolerance_id   UUID REFERENCES recon_tolerances (id),
  matched_by     UUID,                      -- set for manual matches
  CHECK (difference = 0 OR tolerance_id IS NOT NULL),
  CHECK (rule <> 'manual' OR matched_by IS NOT NULL)
);

CREATE TABLE recon_match_items (
  match_id       UUID NOT NULL REFERENCES recon_matches (id),
  item_id        UUID NOT NULL REFERENCES recon_items (id),
  released_at    TIMESTAMPTZ,
  released_by    UUID,
  release_reason TEXT,
  PRIMARY KEY (match_id, item_id)
);

-- An item is in at most one live match.
CREATE UNIQUE INDEX recon_match_items_live_idx
  ON recon_match_items (item_id) WHERE released_at IS NULL;

CREATE TABLE recon_breaks (
  id             UUID PRIMARY KEY DEFAULT uuidv7(),
  reconciliation TEXT NOT NULL,
  match_key      TEXT NOT NULL,
  currency       TEXT NOT NULL,
  kind           TEXT NOT NULL CHECK (kind IN ('missing_theirs', 'missing_ours',
                   'amount', 'duplicate', 'misapplied', 'unidentified')),
  difference     BIGINT NOT NULL,
  owner_team     TEXT NOT NULL,
  first_seen_on  DATE NOT NULL,             -- never moved by a rerun
  due_on         DATE NOT NULL,
  blocking       BOOLEAN NOT NULL,
  correction_id  UUID REFERENCES ledger_transactions (id),
  resolution     TEXT,
  resolved_at    TIMESTAMPTZ,
  CHECK (resolved_at IS NULL OR resolution IS NOT NULL)
);

-- Reruns update the open break instead of opening another.
CREATE UNIQUE INDEX recon_breaks_open_idx
  ON recon_breaks (reconciliation, currency, match_key) WHERE resolved_at IS NULL;
```

### The Matching Query

Summing each side by key handles the first three passes at once: one-to-one, one-to-many and many-to-one are the same comparison. A `FULL JOIN` keeps rows that exist on only one side, which an inner join would drop without a word.

```sql
WITH open_items AS (
  SELECT i.*
  FROM recon_items i
  LEFT JOIN source_files f ON f.id = i.file_id
  WHERE i.reconciliation = :reconciliation
    AND i.business_on <= :business_on
    AND f.superseded_at IS NULL
    AND NOT EXISTS (SELECT 1 FROM recon_match_items m
                    WHERE m.item_id = i.id AND m.released_at IS NULL)
), sides AS (
  SELECT side, match_key, currency,
         SUM(amount)::bigint AS amount,
         COUNT(*)            AS items,
         MAX(expected_by)    AS expected_by
  FROM open_items
  GROUP BY side, match_key, currency
), compared AS (
  SELECT match_key, currency,
         o.amount AS ours, t.amount AS theirs,
         COALESCE(o.amount, 0) - COALESCE(t.amount, 0) AS difference,
         COALESCE(o.items, 0) AS our_items, COALESCE(t.items, 0) AS their_items,
         GREATEST(o.expected_by, t.expected_by) AS expected_by
  FROM      (SELECT * FROM sides WHERE side = 'ours')   o
  FULL JOIN (SELECT * FROM sides WHERE side = 'theirs') t USING (match_key, currency)
)
SELECT c.match_key, c.currency, c.ours, c.theirs, c.difference, tol.reason,
       CASE
         WHEN c.ours IS DISTINCT FROM c.theirs
              AND c.expected_by > :business_on       THEN 'timing'
         WHEN c.theirs IS NULL                       THEN 'missing_theirs'
         WHEN c.ours IS NULL                         THEN 'missing_ours'
         WHEN c.difference = 0 AND c.our_items = 1
              AND c.their_items = 1                  THEN 'exact'
         WHEN c.difference = 0                       THEN 'grouped'
         WHEN tol.id IS NOT NULL                     THEN 'tolerance'
         ELSE 'amount'
       END AS outcome
FROM compared c
LEFT JOIN recon_tolerances tol
  ON  tol.reconciliation = :reconciliation
  AND tol.currency = c.currency
  AND tol.valid_during @> :business_on::date
  AND c.difference <> 0
  AND ABS(c.difference) <= tol.max_amount
ORDER BY c.match_key;
```

`exact`, `grouped` and `tolerance` become matches, `timing` waits for the next run (including a group whose other half is still arriving), and the rest open breaks. The item counts help with triage: an `amount` row where their sum is exactly twice yours, over two items, is probably a duplicate.

### Worked Numbers: One Day

Thursday, December 10, compared the next morning against the processor's file for that day. A one-cent `fx_rounding` tolerance is in force, and `pay_105` was taken at 23:58, so it isn't expected until Friday's file. Amounts are in cents.

| Key | Ours | Theirs | Difference | Outcome |
| --- | ---: | ---: | ---: | --- |
| `pay_101` | 12,000 | 12,000 | 0 | exact |
| `pay_102` | 4,500 | 4,500 | 0 | exact |
| `pay_103` | 7,550 | 7,549 | 1 | tolerance, posted to rounding |
| `pay_105` | 6,000 | | 6,000 | timing, expected December 11 |
| `pay_106` | 8,000 | 7,500 | 500 | amount |
| `ord_107` | 3,000 + 2,000 | 5,000 | 0 | grouped, two to one |
| `ord_108` | 4,000 | 1,500 + 2,500 | 0 | grouped, one to two |
| `pay_999` | | 1,250 | −1,250 | missing on our side |
| `ref_104` | −2,000 | −2,000 | 0 | exact |
| **Total** | **45,050** | **39,799** | **5,251** | |

The $52.51 gap is now explained to the cent: $60.00 timing, plus $5.00 amount difference, plus $0.01 rounding, less $12.50 the ledger never recorded. The breaks to work are `pay_106` and `pay_999`, $17.50 gross. A report showing only the net would have said $52.51, most of it an item that's fine.

Say `pay_106` turns out to be a $5.00 partial refund made in the processor's dashboard, and `pay_999` a payment whose webhook was lost. Both are recorded with new entries: ours falls by 500 and rises by 1,250, to 45,800. The rounding entry takes off 1, for 45,799. Less the 6,000 in transit, that's 39,799, the processor's total. Both breaks close with a link to their entries.

### The Gate

A payout or a close asks one question, and a missing or incomplete run answers no:

```sql
SELECT EXISTS (SELECT 1 FROM recon_runs
               WHERE reconciliation = :reconciliation
                 AND business_on = :business_on
                 AND completed_at IS NOT NULL)
   AND NOT EXISTS (SELECT 1 FROM recon_breaks
                   WHERE reconciliation = :reconciliation
                     AND blocking AND resolved_at IS NULL) AS may_proceed;
```

## My Default

- **Start with one reconciliation, daily:** your ledger against whoever holds the cash. A break found the next morning has one day of context; at month end it has thirty.
- **A SQL query and a breaks table come first.** Most teams need nothing more until there are several sources and a team working the queue. Buy matching software then, for its bank connections and review screens, and keep the raw files and break history in your own database.
- **Grow by risk:** next, money you hold for others, then partners who bill you, then copied data that drives decisions.

## Checklist

- **Each reconciliation is written down** with its two sources, grain, cadence and owner, and the sources are independent.
- **The check doesn't share code** with the system it checks.
- **Every outbound instruction carries your ID.**
- **Inputs are proven complete** before matching, and a missing file raises an alert.
- **Matching runs strictest first,** stores the rule behind every match, and never guesses at combinations.
- **Every item has an expected-by date,** and timing differences are itemized.
- **Every tolerance has a reason, a limit, an approver and an account,** and its total is reviewed monthly.
- **Breaks have a type, owner, first-seen date and due date,** and close with a correcting entry or a written reason.
- **Nothing is plugged:** no edits, no silent adjustments, no differences parked in suspense.
- **Restated files supersede,** and corrections to closed periods post in the open one.
- **Payouts and closes check for a completed run** with no blocking breaks.
- **Open breaks are reported gross, by age.**

## References

**Regulation**

- [17 CFR 240.17a-13](https://www.law.cornell.edu/cfr/text/17/240.17a-13), quarterly securities counts by broker-dealers, compared with the records, and unresolved differences recorded within seven business days
- [SEC Staff Accounting Bulletin No. 99: Materiality](https://www.sec.gov/interps/account/sab99.htm), why a percentage threshold alone doesn't decide materiality

**Reference**

- [GAO: Standards for Internal Control in the Federal Government (2025)](https://www.gao.gov/assets/gao-25-107721.pdf), segregation of duties, and reconciliations as a control activity
- [PostgreSQL: Table expressions](https://www.postgresql.org/docs/current/queries-table-expressions.html), what a full outer join keeps, and why `ON` and `WHERE` differ for outer joins

**In practice**

- [Modern Treasury: Defining reconciliation rules](https://docs.moderntreasury.com/payments/docs/defining-reconciliation-rules.md), ordered rules, and one-to-many and many-to-one matching
- [Oracle: How cycle count approval tolerances are calculated](https://docs.oracle.com/en/cloud/saas/supply-chain-and-manufacturing/26c/famml/how-cycle-count-approval-tolerances-are-calculated.html), quantity and value tolerances in both directions
- [Stripe: Payout reconciliation](https://docs.stripe.com/payouts/reconciliation), listing the transactions in an automatic payout, and why manual payouts can't be itemized
- [Stripe: Payout reconciliation report](https://docs.stripe.com/reports/payout-reconciliation), matching by payout ID instead of by date
