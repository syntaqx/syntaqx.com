+++
title = "Commissions & Revenue Share"
nav_title = "Commissions"
description = "Paying partners, sellers and reps a share of revenue: plans as versioned data, earned versus payable, holdbacks, clawbacks, statements and payout cadence."
category = "Money"
order = 1909
tags = ["payments", "commissions", "revenue-share", "payouts", "ledger"]
+++

Many businesses pay someone else a share of the money they bring in. A sales rep earns commission on a deal, an agent earns residuals on the merchants it signed, a publisher earns a share of the ads shown on its pages, a creator earns a share of memberships, and an insurance producer earns a percentage of premium. These look different, but the system underneath is the same: a **plan** turns events into amounts, a **ledger** holds what each payee is owed, and a **statement** lets the payee check it. This page covers that shared layer from the payer's side. Each industry's specifics are in the books, linked where they matter.

Adjacent topics have their own pages. States and the double-entry ledger are in [Payment States & Ledgers](/docs/money/payment-states), integer amounts and rounding in [Money & Amounts](/docs/money/amounts), versioned rules in [Rules as Data](/docs/building-blocks/rules-as-data), effective dates and corrections in [Effective Dating & History](/docs/database/temporal-data), revenue recognition in [Accounting](/docs/money/accounting), and year-end forms in [Tax Information Reporting](/docs/money/tax-information-reporting). I'm not a lawyer, accountant or tax adviser. Wage law, accounting treatment and tax reporting are decisions for counsel and finance; this page covers the records those decisions need.

## One Shape, Many Names

| Industry | Payee | Usually called | Paid on |
| --- | --- | --- | --- |
| Field and B2B sales | Rep, manager | Commission, override | Contract value of a sale |
| Payments | ISO, agent, software platform | Residual | Margin on a merchant's processing |
| Advertising | Publisher, network | Revenue share | Ad revenue on its inventory |
| Creator platforms | Creator | Revenue share, payout | Ads, memberships, tips, pools |
| Insurance | Agency, producer | Commission, contingent | Premium written |
| Marketplaces | Seller, host | Payout after the take rate | Sale price less the platform's fee |

A marketplace's take rate is the same calculation seen from the other side: the payee's share is the price minus the platform's fee. Each industry's version is covered in its book: [Sales Teams & Commissions](/books/field-operations/sales-teams-and-commissions), [Partners, ISOs & Residuals](/books/payments/partners-and-residuals), [Publisher Payouts & Revenue Share](/books/advertising/publisher-payouts), [Creator Monetization](/books/user-generated-platforms/creator-monetization), [Paying Creators & Sellers](/books/user-generated-platforms/paying-creators-and-sellers) and [Commissions & Agency Accounting](/books/insurance/commissions-and-agency-accounting).

## Plans Are Rules as Data

A plan is a versioned set of rules that turns events into amounts. Plans change every year and often mid-year, and a dispute in October needs the version that was in force in June. So plans live in data, with effective dates, and are assigned to payees through effective-dated rows ([Effective-Dated Rows](/docs/database/temporal-data#effective-dated-rows)). These components show up across industries:

- **Base rate:** a percentage of a base, a flat amount per unit, or a rate per product or fee line.
- **Tiers and accelerators:** a higher rate past a threshold. The plan has to say whether the higher rate applies retroactively to everything or only to the amount above the threshold.
- **Splits:** two or more payees sharing one credit by percentage, summing to 100%.
- **Overrides:** a manager's or upstream partner's share of the production below them, resolved from the hierarchy on the event's date.
- **Draws and advances:** pay before it's earned, recovered from later earnings.
- **Who holds the stream:** credit for an account, merchant or policy moves when a rep leaves, a territory is reassigned or a residual portfolio is sold, so the payee on each source is effective-dated too ([Ownership, Vesting and Portfolio Sales](/books/payments/partners-and-residuals#ownership-vesting-and-portfolio-sales)).
- **Holdbacks, clawback terms and minimums** (sections below).
- **Bonuses and pools:** one-time amounts for a target, or a fixed pot divided by share, as in YouTube's Shorts pool ([Pools](/books/user-generated-platforms/creator-monetization#pools)).

```json
{
  "plan": "example-sales",
  "version": 3,
  "valid_during": "[2027-01-01,)",
  "base": { "measure": "contract_value_first_year", "rate_bp": 1000 },
  "tiers": [{ "from_minor": 10000000, "rate_bp": 1200 }],
  "tiers_retroactive": false,
  "earn_on": ["contract.activated"],
  "holdback": { "rate_bp": 2000, "release": "period_end+P90D" },
  "clawback": { "within": "P120D", "on": ["contract.cancelled", "payment.charged_back"] },
  "override": { "manager_bp": 100 }
}
```

The numbers are made up; the shape is what matters. Rates are basis points (1000 = 10%), amounts are integer minor units, and durations are ISO 8601 ([Money & Amounts](/docs/money/amounts)). The same JSON shape works for a residual agreement or a creator program.

The tier rule changes pay a lot. With a 10% base and 12% above $100,000, a payee with $150,000 of credit earns $16,000 if tiers are marginal and $18,000 if they're retroactive:

```go tab="Go"
type Tier struct {
	FromMinor int64 // cumulative base where the tier starts; the first tier starts at 0
	RateBP    int64 // basis points: 1000 = 10%
}

// Commission on a period's base (>= 0). Retroactive: the highest tier reached
// pays on the whole base. Marginal: each rate pays only on the base inside its tier.
func Commission(base int64, tiers []Tier, retroactive bool) int64 {
	if retroactive {
		var rate int64
		for _, t := range tiers {
			if base >= t.FromMinor {
				rate = t.RateBP
			}
		}
		return roundHalfUp(base*rate, 10_000)
	}
	var sum int64 // minor units x basis points, rounded once at the end
	for i, t := range tiers {
		if base <= t.FromMinor {
			break
		}
		upper := base
		if i+1 < len(tiers) && tiers[i+1].FromMinor < base {
			upper = tiers[i+1].FromMinor
		}
		sum += (upper - t.FromMinor) * t.RateBP
	}
	return roundHalfUp(sum, 10_000)
}

func roundHalfUp(n, d int64) int64 { return (n + d/2) / d }

// Commission(15_000_000, []Tier{{0, 1000}, {10_000_000, 1200}}, false) == 1_600_000
// Commission(15_000_000, []Tier{{0, 1000}, {10_000_000, 1200}}, true)  == 1_800_000
```

```rust tab="Rust"
pub struct Tier {
    pub from_minor: i64, // cumulative base where the tier starts; the first tier starts at 0
    pub rate_bp: i64,    // basis points: 1000 = 10%
}

/// Commission on a period's base (>= 0). Retroactive: the highest tier reached
/// pays on the whole base. Marginal: each rate pays only on the base inside its tier.
pub fn commission(base: i64, tiers: &[Tier], retroactive: bool) -> i64 {
    if retroactive {
        let rate = tiers
            .iter()
            .filter(|t| base >= t.from_minor)
            .last()
            .map_or(0, |t| t.rate_bp);
        return round_half_up(base * rate, 10_000);
    }
    let mut sum = 0i64; // minor units x basis points, rounded once at the end
    for (i, t) in tiers.iter().enumerate() {
        if base <= t.from_minor {
            break;
        }
        let upper = tiers.get(i + 1).map_or(base, |next| next.from_minor.min(base));
        sum += (upper - t.from_minor) * t.rate_bp;
    }
    round_half_up(sum, 10_000)
}

fn round_half_up(n: i64, d: i64) -> i64 {
    (n + d / 2) / d
}

// commission(15_000_000, &[Tier { from_minor: 0, rate_bp: 1000 }, Tier { from_minor: 10_000_000, rate_bp: 1200 }], false) == 1_600_000
```

My rule: before a plan version goes live, rerun last period's real events through it and compare each payee's result with what they were paid. A tier change that looks small can move a top earner's pay by thousands, and the comparison shows that before anyone signs.

## A Share Needs Its Base

"55%" means nothing until you know what it's 55% of. YouTube pays 55% of "net revenues" from watch-page ads and 70% of net revenue from memberships and Super Chat, and it states that transaction taxes "are not revenue to Google" ([YouTube: Partner Program revenue shares](https://support.google.com/youtube/answer/72902?hl=en)). Payment partners are paid on margin, not on the fee: Moov computes net income as merchant fees minus partner cost, then multiplies by the revenue share ([Moov: Partner billing](https://docs.moov.io/guides/billing/partner/)).

So every plan records its base as a definition, not a label:

- **Gross or net of what:** taxes, refunds, processing fees, store fees, buy-side fees, invalid activity.
- **Which amount counts:** contract value, first-year value, invoiced, collected, or settled.
- **Which date puts it in a period:** signature, activation, invoice, payment or settlement. Pick one per plan and never mix them.

Two rules from residual engines apply everywhere ([Markup or Revenue Share](/books/payments/partners-and-residuals#markup-or-revenue-share)). First, compute per line (per fee type or per product), because different lines have different costs and payees dispute them one at a time. Second, compute the margin before applying the split, so changing a split never touches the cost side. When shares stack through a chain (a network paid by an exchange, a sub-agent paid by an ISO), the agreement states whether each level's share is taken from what the level above received or from a margin over a cost it set ([Splits Up a Tree](/books/payments/partners-and-residuals#splits-up-a-tree), [Chains of Intermediaries](/books/advertising/publisher-payouts#chains-of-intermediaries)).

## Earned, Payable, Paid

A payee's money goes through three stages, and each one is triggered by a different event:

| Stage | Meaning | Typical trigger |
| --- | --- | --- |
| Pending | Credited, but the earning condition isn't met yet | A contract signed, an impression served, a booking made |
| Earned | The condition is met; the amount belongs to the payee, subject to clawback terms | Activation, a first service visit, a policy taking effect, the month's earnings finalized |
| Payable | Cleared for the next payout run | Holdback released, threshold reached, no hold, the payout cutoff passed |

**The earning event is a recorded fact, not a computed date.** A trigger computed from a booking's start date pays on trips that never started; a trigger that waits for the recorded handoff doesn't ([Payout Triggers](/books/user-generated-platforms/paying-creators-and-sellers#payout-triggers)). If something is cancelled while pending, the entry is voided and nothing was ever owed. A cancellation after the payee has earned the money is a clawback, which the payee sees.

Earnings can also change after the period ends. AdSense finalizes estimated earnings on the 3rd of the next month ([Google AdSense: Payment timelines](https://support.google.com/adsense/answer/7164703?hl=en)). The estimate, the finalized amount and the paid amount are separate records, so a payee can see why the dashboard number and the deposit differ ([The Statement](/books/advertising/publisher-payouts#the-statement)).

## The Payee Ledger

My rule: commissions are a ledger of immutable entries, never a number on the sale that gets updated. A payee's balance is the sum of their entries, and every line on a statement points to the event that caused it. The ledger is a per-payee view of the company's [double-entry ledger](/docs/money/payment-states#double-entry-ledger), whose other side is a commissions expense or a payable.

```sql
CREATE TABLE payee_entries (
  id               UUID PRIMARY KEY DEFAULT uuidv7(),
  payee_id         UUID NOT NULL REFERENCES payees (id),
  bucket           TEXT NOT NULL CHECK (bucket IN ('pending', 'held', 'payable')),
  kind             TEXT NOT NULL CHECK (kind IN (
                     'accrual', 'earn', 'void', 'holdback', 'release',
                     'clawback', 'adjustment', 'withholding', 'payout')),
  amount           BIGINT NOT NULL,          -- signed minor units; positive is owed to the payee
  currency         TEXT NOT NULL,
  period_id        UUID NOT NULL REFERENCES payout_periods (id),
  source_type      TEXT NOT NULL,            -- 'sale', 'invoice_line', 'fee_line', 'dispute', 'manual'
  source_id        UUID NOT NULL,
  plan_version_id  UUID REFERENCES plan_versions (id),
  base_amount      BIGINT,                   -- inputs, so the line can be recomputed
  rate_bp          INTEGER,
  adjusts_entry_id UUID REFERENCES payee_entries (id),
  reason           TEXT,
  approved_by      UUID,                     -- required for 'adjustment'
  idempotency_key  TEXT NOT NULL UNIQUE,     -- source + event type + plan version
  posted_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

- **A move between buckets is a pair of entries** in one transaction: earning is a negative `pending` entry and a positive `payable` entry (or `held`, for the holdback share). Only accruals, clawbacks, adjustments, withholding and payouts change the total.
- **The idempotency key comes from the triggering event,** so a replayed webhook or a rerun job can't credit twice ([Idempotency](/docs/requests/idempotency)).
- **Each line carries its inputs.** Base, rate and plan version are stored with the result, so anyone can recompute the line with arithmetic instead of rerunning the engine.
- **Round once per line,** in integer minor units, so the statement and the payout sum to the cent ([Rounding](/docs/money/amounts#rounding)).

## Holdbacks and Reserves

A holdback keeps part of what's earned until the clawback risk has passed. A field sales plan might hold back a share of each commission until season end. A partner might have a rolling reserve that fills to a target balance and is then released on a schedule ([Minimums, Reserves and Holdbacks](/books/payments/partners-and-residuals#minimums-reserves-and-holdbacks)). In either case:

- **The holdback is its own entry** in the `held` bucket, with a release rule, never a smaller "available" number.
- **Clawbacks net against held money first,** which is what the holdback is for.
- **Release is a scheduled job** that posts a `release` of whatever remains after clawbacks, on the date the plan names ([Deadlines Are Computed and Stored](/docs/building-blocks/rules-as-data#deadlines-are-computed-and-stored)).

A hold is a different thing: it pauses a payout for a reason (missing tax form, unverified bank account, an open fraud or policy case) and releases when that's resolved. Each hold is a dated record with a reason, who set it and what releases it. A hold that comes from a trust and safety case points at the case ([Risk Holds, Negative Balances and Clawbacks](/books/user-generated-platforms/paying-creators-and-sellers#risk-holds-negative-balances-and-clawbacks)).

## Clawbacks and Chargeback Recovery

When the revenue behind a payment goes away, the payee's share goes too. Customers cancel, cards get charged back, premium is refunded, traffic turns out to be invalid, or an advertiser never pays. The rules:

- **A clawback is a separate negative entry** that references the loss event and the plan term that allows it. It is never an edit to the original line or a cut hidden inside a fee line.
- **Use the original rate and plan version.** A refund of a sale from last year claws back at last year's rate, not today's.
- **The window and triggers are in the plan the payee agreed to.** One commission vendor calls "a 3–4 month period post-sale" standard, recommends recovering commission dollars rather than quota credit, and recommends showing reps which deals are still at risk ([QuotaPath: Fair clawback policies](https://www.quotapath.com/blog/fair-clawback-policies/)).
- **Late findings still reach back.** YouTube offsets invalid-traffic earnings found after payment against "current or future" balances and can hold payments up to 90 days while it investigates ([YouTube: Invalid traffic](https://support.google.com/youtube/answer/10285842?hl=en)). AdSense also deducts when it can't collect from an advertiser, and treats deductions as "not subject to appeal" ([Google AdSense: Deductions from earnings](https://support.google.com/adsense/answer/2808531?hl=en)).
- **Label the cause.** Invalid activity, advertiser non-payment, cancellation and chargeback are different causes with different disputes. The cause is a column, not free text.

Clawing back from an employee's wages is restricted by wage law. Under federal rules, wages count as paid only if paid "free and clear," and the FLSA's wage requirements aren't met when an employee kicks wages back to the employer, directly or indirectly ([29 CFR 531.35](https://www.law.cornell.edu/cfr/text/29/531.35)). How recovery works in each state is a question for counsel, and a holdback avoids most of it.

## Negative Balances

A clawback bigger than the payee's balance leaves them owing money. Partner formulas can also go negative by themselves: Finix says residuals "may be negative" when merchant fees don't cover its costs ([Finix: Platform residuals](https://docs.finix.com/guides/platform-payments/monetizing-payments/platform-residuals)), and Moov debits the partner's wallet for a negative residual ([Moov: Partner billing](https://docs.moov.io/guides/billing/partner/)).

My default recovery order, published in the terms and applied the same way to everyone:

1. **Offset against held money,** then against future earnings. Stripe offsets negative transactions against future payments where it can ([Stripe: Connect account balances](https://docs.stripe.com/connect/account-balances)).
2. **Debit the payee's account,** only where the agreement allows it. Stripe debits a connected account's bank account for a negative balance and pauses payouts until the balance is positive again.
3. **Invoice, collect or write off,** as a decision someone records ([Write-Offs](/docs/money/accounting#write-offs)). Where the platform is liable for a connected account's losses, Stripe zeroes a balance that stays negative for 180 days out of the platform's reserve.

A negative balance never turns into a silent zero. A rep who leaves with a clawed-back balance still has a receivable in the ledger until someone decides what to do with it.

## Retroactive Changes and Late Data

Plans get renegotiated with past effective dates, costs arrive after the period closes, and some deals are credited to the wrong rep. None of these rewrite a published statement:

- **A retroactive plan change is recorded with its `valid_during` in the past and its `recorded_during` now** ([Recorded Time and Corrections](/docs/database/temporal-data#recorded-time-and-corrections)). It goes through approval as a change set with a reason, because a higher split moves money on every future event.
- **The next run posts adjustment lines** that reference the original lines and their period. Closed periods stay closed ([Closed Periods Stay Closed](/docs/money/accounting#closed-periods-stay-closed)).
- **A rerun of a closed period gives the same lines** from the same inputs and plan versions. Store a hash of the inputs and the engine version with each run to prove it.

## Statements Payees Can Reproduce

The statement is the product. Payees check it against their own records, and the payments trade press tells them to: "Re-calculate your residuals using your Schedule A every month," and "If they don't provide you with enough detail to recalculate your residuals, find a company that will" ([The Green Sheet](https://greensheet.com/ebooks/gs210302/files/basic-html/page26.html)). Each line shows:

- the source (deal, merchant and fee line, policy, video, placement) and the date that placed it in the period;
- the base, the rate or split, the plan version and the result;
- the bucket and stage (pending, held, payable) and the release date of anything held;
- for clawbacks and adjustments, the cause and the line they correct;
- a summary that ties the opening balance, the period's entries, the payout and the closing balance.

Publish on a fixed day after the period closes. Moov makes monthly partner statements available on the first day of the next month and sends a webhook when each is created ([Moov: Partner billing](https://docs.moov.io/guides/billing/partner/)). Payees who reconcile in bulk need a machine-readable export with the same lines ([Imports & Exports](/docs/building-blocks/imports-and-exports)).

## Disputes and Adjustments

A dispute is a workflow with states, an owner and a deadline, not an email thread ([Workflows](/docs/building-blocks/workflows)). The agreement names the window for raising one, and the dispute points at the specific lines in question. Because each line carries its inputs, a dispute ends in one of three answers:

1. **The line is right.** Show the inputs and the arithmetic.
2. **An input was wrong** (wrong rep, missing sale, wrong base). Fix it with an adjustment entry.
3. **The plan was entered wrong.** Fix it with a plan change set and an adjustment.

Every manual adjustment has a reason and an approver who isn't the person who entered it. The change history follows [Audit Trails](/docs/building-blocks/audit-trails).

## Payout Cadence and Minimums

Payouts run on a schedule against a cutoff, and the cutoff decides which entries go into which run. AdSense checks the balance on the 20th against the payment threshold, pays between the 21st and the 26th, and rolls a balance below the threshold into the next month ([Google AdSense: Payment timelines](https://support.google.com/adsense/answer/7164703?hl=en)). Residual providers pay on a fixed lag: Finix normally within 30 days of the billing settlement, Moov one business day after the period closes. My defaults:

- **Minimums roll over.** A balance below the minimum carries forward with no reason code, since nothing is being held. Closing an account pays out the remainder. If the payee can't be reached, the balance is still owed and eventually falls under [Unclaimed Property & Escheatment](/docs/money/unclaimed-property) ([Thresholds and Rollover](/books/advertising/publisher-payouts#thresholds-and-rollover)).
- **The due date comes from the period, not the statement.** "Net 60" counts from the period end the terms name ([Net Terms and Paying Before Collecting](/books/advertising/publisher-payouts#net-terms-and-paying-before-collecting)).
- **Whether payment waits for collection is a term.** If the payer only pays from collected money, each entry needs the collection status of its source.
- **A payout is an entry and a transfer.** The `payout` entry lists the entries it settles, and the transfer gets its own state machine and reconciliation ([Payout Failures](/books/payments/payouts-and-settlement#payout-failures)). A changed payout bank account gets step-up checks and a hold, because redirecting it is the main way payouts get stolen ([Stopping the Changed Bank Account](/books/payments/vendor-payouts#stopping-the-changed-bank-account)).

## Employees Are Different

Commissions paid to employees go through payroll, and wage law applies on top of the plan. Contractors and partners are paid through accounts payable like vendors. Store whether each payee is an employee or a contractor, per period, because that one fact changes the tax form, the withholding and the overtime rules ([Employee or Contractor](/books/field-operations/sales-teams-and-commissions#employee-or-contractor)).

- **Commissions count toward overtime.** For non-exempt employees, commissions "are payments for hours worked and must be included in the regular rate," whatever the "method, frequency, or regularity" of computing and paying them ([29 CFR 778.117](https://www.law.cornell.edu/cfr/text/29/778.117)). A commission credited in August for July's work means recomputing July's overtime.
- **Some states require the plan in writing.** California requires commission contracts to be in writing, to "set forth the method by which the commissions shall be computed and paid," and to be given to the employee signed, with a signed receipt kept ([Cal. Labor Code 2751](https://california.public.law/codes/labor_code_section_2751)). Store the signed plan version and the receipt with the assignment.
- **Export earning types separately.** Commission, bonus and draw recovery are different payroll earning types and are treated differently, so the payroll export keeps them apart ([Paying It: Payroll Integration](/books/field-operations/sales-teams-and-commissions#paying-it-payroll-integration)).

## Accounting Pointers

Finance makes these calls. The system has to keep the facts they depend on ([The Product Keeps Facts, Finance Picks Policy](/docs/money/accounting#the-product-keeps-facts-finance-picks-policy)).

**Sales commissions as a cost of obtaining a contract.** Under US GAAP, ASC 340-40-25-1 requires recognizing as an asset "the incremental costs of obtaining a contract with a customer if the entity expects to recover those costs," and 25-2 gives "a sales commission" as the example. The asset is amortized "on a systematic basis that is consistent with the transfer" of the related goods or services, which can include specifically anticipated contracts (35-1). A practical expedient (25-4) lets an entity expense the cost when incurred if the amortization period would be one year or less. FASB staff also took the view that a manager's commission on the same contract is incremental too, that tiered commissions earned on a pool of contracts still qualify, and that a discretionary bonus based on several factors doesn't. When a renewal pays a commission "commensurate" with the initial one, the initial commission isn't amortized past the initial contract ([FASB TRG Memo 57](https://storage.fasb.org/TRG_Memo_57_Commissions.pdf)). PwC's guide adds that commissions on renewals are also capitalized if they're incremental and recoverable ([PwC Viewpoint: Incremental costs](https://viewpoint.pwc.com/dt/us/en/pwc/accounting_guides/revenue_from_contrac/revenue_from_contrac_US/chapter_11_contract__US/112incremental_costs_US.html)). For the system, that means each commission entry links to the contract it was paid for, tags whether it was for a new contract or a renewal, and records the contract's term.

**Gross or net for the platform's revenue.** If a platform pays payees a share of what customers paid, finance has to decide whether the platform reports the full price as revenue and the share as a cost, or only its own fee. That depends on whether it controls the good or service before the customer gets it. A principal records the amount the customer paid; an agent records only "the net amount retained," and the assessment is made per specified good or service ([PwC Viewpoint: Principal versus agent framework](https://viewpoint.pwc.com/dt/us/en/pwc/accounting_guides/revenue_from_contrac/revenue_from_contrac_US/chapter_10_principa_US/10_2_principal_versus.html)). The system keeps the gross amount, the payee's share and the platform's fee as separate facts, so either answer can be produced. [Principal or Agent](/books/advertising/advertising-revenue-accounting#principal-or-agent) works through one industry.

**On the payee's side,** a commission is the payee's own revenue, and an agency recognizing it follows the general model in [Accounting](/docs/money/accounting#asc-606-and-ifrs-15-in-five-steps). The insurance volume works through it in [Recognizing Commission Revenue](/books/insurance/commissions-and-agency-accounting#recognizing-commission-revenue).

## Tax Reporting Pointer

The payer usually has to report what it pays. In the US, commissions paid to a nonemployee go on Form 1099-NEC, box 1a, once a person in the course of the payer's business has been paid at least $2,000 during the year. That threshold applies to tax years beginning after 2025, and inflation adjustments may begin in 2027. The form goes to recipients and the IRS by January 31. Payments to corporations are generally exempt, except for things like legal services ([IRS: Instructions for Forms 1099-MISC and 1099-NEC](https://www.irs.gov/instructions/i1099mec)).

The form counts payments made in the year, so build it from `payout` entries, not from earnings. A December commission paid in January goes on the next year's form. An advance counts when paid: box 1a includes "commissions paid to nonemployee salespersons that are subject to repayment but not repaid during the calendar year," so a draw that might be clawed back next year is still reported this year. Collecting tax forms, TIN matching, backup withholding, foreign payees and platform reporting regimes are covered in [Tax Information Reporting](/docs/money/tax-information-reporting). The workforce volume covers the contractor side in [Contractors & 1099s](/books/workforce/contractors-and-1099s). Withholding is a ledger entry (`withholding`), so the statement shows gross, withheld and net.

## Checklist

- **Plans as versioned, effective-dated data,** assigned to payees by effective-dated rows, tested against last period's real events before going live.
- **Each share's base defined:** gross or net of what, which amount, which date places it in a period.
- **Margin computed before the split,** per line, with stacked shares stating what each level's share is taken from.
- **Pending, earned and payable as separate stages,** each triggered by a recorded event.
- **An append-only payee ledger** with idempotency keys from source events, inputs stored on each line, and integer amounts rounded once per line.
- **Holdbacks as held entries** with release rules; holds as dated records with a reason and a release condition.
- **Clawbacks as negative entries** that reference the loss and the plan term, at the original rate, with the cause labeled.
- **A published recovery order for negative balances,** never a silent zero.
- **Retroactive changes and late data as adjustment lines,** with closed periods left as published.
- **Statements a payee can recompute** line by line, plus a machine-readable export.
- **Disputes as a workflow** with a window, and adjustments with a reason and a second approver.
- **Payout cutoffs, minimums that roll over, due dates from the period,** and payouts that list the entries they settle.
- **Employment status per payee and period,** signed plans kept where required, and commissions fed into the overtime regular rate.
- **Facts kept for finance:** contract links and terms for ASC 340-40, and gross, share and fee kept separately for the principal-or-agent decision.
- **Information returns built from payments made in the year,** with withholding as ledger entries.

## References

**Regulation**

- [29 CFR 778.117](https://www.law.cornell.edu/cfr/text/29/778.117), commissions as payments for hours worked, included in the regular rate however they are computed or paid
- [29 CFR 531.35](https://www.law.cornell.edu/cfr/text/29/531.35), wages paid "free and clear," and kickbacks to the employer that defeat the FLSA's wage requirements
- [Cal. Labor Code 2751](https://california.public.law/codes/labor_code_section_2751), written commission contracts stating how commissions are computed and paid, a signed copy and a signed receipt
- [IRS: Instructions for Forms 1099-MISC and 1099-NEC](https://www.irs.gov/instructions/i1099mec), commissions to nonemployees in box 1a (including advances not repaid in the year), the $2,000 threshold for tax years beginning after 2025, the January 31 deadline, and the exemption for payments to corporations

**Accounting standards**

- [FASB TRG Memo 57: Capitalization and amortization of incremental costs of obtaining a contract (PDF)](https://storage.fasb.org/TRG_Memo_57_Commissions.pdf), the text of ASC 340-40-25-1 to 25-3, the 25-4 practical expedient, 35-1 amortization, commensurate renewal commissions, and the staff's views on manager, tiered and bonus commissions
- [PwC Viewpoint: Incremental costs of obtaining a contract](https://viewpoint.pwc.com/dt/us/en/pwc/accounting_guides/revenue_from_contrac/revenue_from_contrac_US/chapter_11_contract__US/112incremental_costs_US.html), sales commissions as incremental costs and commissions on renewals
- [PwC Viewpoint: Principal versus agent framework](https://viewpoint.pwc.com/dt/us/en/pwc/accounting_guides/revenue_from_contrac/revenue_from_contrac_US/chapter_10_principa_US/10_2_principal_versus.html), gross for a principal, net for an agent, and a separate assessment per specified good or service

**In practice**

- [YouTube: Partner Program revenue shares](https://support.google.com/youtube/answer/72902?hl=en), 55% of net watch-page ad revenue, 45% of Shorts allocations, 70% of net fan funding, and transaction taxes excluded
- [YouTube: Invalid traffic on your videos](https://support.google.com/youtube/answer/10285842?hl=en), earnings withheld or offset against current or future balances, and payment holds up to 90 days
- [Google AdSense: Payment timelines](https://support.google.com/adsense/answer/7164703?hl=en), finalization on the 3rd, the balance check on the 20th, payment between the 21st and 26th, and rollover below the threshold
- [Google AdSense: Deductions from earnings](https://support.google.com/adsense/answer/2808531?hl=en), deductions for invalid activity and advertiser non-payment, not subject to appeal
- [Moov: Partner billing](https://docs.moov.io/guides/billing/partner/), net income times revenue share, settlement one business day after the period closes, wallet debits for negative residuals, and monthly statements
- [Finix: Platform residuals](https://docs.finix.com/guides/platform-payments/monetizing-payments/platform-residuals), the residual formula, payment within 30 days of the billing settlement, withholding when money is owed, and negative residuals
- [Stripe: Connect account balances](https://docs.stripe.com/connect/account-balances), offsetting negative transactions against future payments, debiting the external account, pausing payouts, and collection from the platform reserve after 180 days
- [The Green Sheet: Residuals, are you getting a fair shake?](https://greensheet.com/ebooks/gs210302/files/basic-html/page26.html), recalculating residuals from Schedule A every month and demanding enough detail to do it
- [QuotaPath: Fair clawback policies](https://www.quotapath.com/blog/fair-clawback-policies/), a 3 to 4 month clawback window, recovering commission rather than quota credit, written acknowledgment and showing at-risk deals
