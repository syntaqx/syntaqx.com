+++
title = "Business Metrics & Unit Economics"
nav_title = "Business Metrics"
description = "ARR and MRR, net and gross retention, churn, CAC payback, LTV, margins, take rate and the Rule of 40, each computed by one versioned definition."
category = "Product Planning"
order = 107
tags = ["product", "metrics", "unit-economics", "arr", "retention", "saas"]
+++

Every software business runs on the same dozen numbers: recurring revenue, how much existing customers grew or shrank, how many left, what a customer costs to win and what they're worth, and how much of each dollar is left after serving it. The names are shared and the definitions aren't. Two companies reporting "120% net retention" or "$100 million ARR" can be measuring different things, and two dashboards inside one company often are.

This page defines each metric once, names the traps where definitions diverge, and shows how to compute them reproducibly from ledger and subscription data. Neighbors own the rest: recognized revenue is [Accounting & Revenue Recognition](/docs/money/accounting), product usage and cohorts are [Analyzing Product Data](/docs/product-analytics/analyzing-product-data), cloud unit cost is [Cost & FinOps](/docs/operations/cost-and-finops), the shape of the tables underneath is [Modeling Analytical Data](/docs/data/data-modeling), and choosing which outcome to move is [Prioritization & Outcomes](/docs/product/prioritization). Engineering delivery metrics are [Measuring Engineering](/docs/leadership/measuring-engineering). Industry versions with real filings side by side are in the books, linked where they add depth.

My default: every metric on this page has one written definition (unit, numerator, denominator, inclusions, clock, owner), lives in version control, is computed from the same ledger and subscription facts finance uses, and is reported next to the metric that keeps it honest: net retention beside gross, ARR beside recognized revenue, blended CAC beside paid, margin with and without pass-through.

## Bookings, Billings and Revenue

Three numbers describe one sale at three moments, and they're different numbers:

- **Bookings:** the value of contracts signed in the period. A three-year deal at 120,000 a year is a 360,000 booking (or 120,000, if bookings count only the first year; say which).
- **Billings:** what was invoiced in the period. Annual billing in advance invoices 120,000 on day one.
- **Revenue:** what was earned in the period under ASC 606 or IFRS 15. The same deal recognizes 10,000 a month ([Recognition Schedules](/docs/money/accounting#recognition-schedules)).

a16z calls using bookings and revenue interchangeably "a common mistake," and notes that revenue is recognized "ratably over the life of the subscription agreement" ([a16z: 16 Startup Metrics](https://a16z.com/16-startup-metrics/)). Billings lead revenue for prepaid plans, so a business moving customers from annual to monthly billing sees billings fall with no change in demand. Contracted but unrecognized value (backlog, or remaining performance obligations in a filing) is a fourth number, and the hosting volume shows why it belongs beside run rate and never added to it ([Recurring Revenue: ARR and Run Rate](/books/hosting-and-cloud/operating-metrics#recurring-revenue-arr-and-run-rate)).

## ARR and MRR

**MRR** is the monthly-normalized value of active recurring contracts at a point in time. **ARR** is the annual version. Neither is revenue ([Revenue Metrics Are Not Revenue](/docs/money/accounting#revenue-metrics-are-not-revenue)).

Stripe's definition is a usable baseline: MRR is "the sum of the monthly-normalized value of all your `active` and `past_due` subscriptions," excluding taxes, free plans and metered usage, so 50 subscribers on a 600-a-year plan contribute 50 × (600 / 12) ([Stripe: Billing analytics](https://docs.stripe.com/billing/subscriptions/analytics)). Each clause is a choice someone else makes differently:

- **Past due.** Counting `past_due` keeps customers in MRR while dunning runs; a stricter definition drops them at the first failed charge.
- **Discounts.** Stripe lets the account choose whether recurring and one-time discounts reduce MRR. Subtracting them is the conservative choice and mine.
- **Trials.** Excluded until they convert.
- **Usage.** Stripe's standard MRR excludes metered products (usage MRR is in preview). For a usage business that leaves out most of the revenue, so companies annualize recent revenue instead.

Public companies show how far "ARR" stretches:

- **Contract value:** Figma's ARR is "the annualized value of our active customer agreements as of the measurement date," assuming agreements expiring in the next twelve months renew on existing terms, and "is not a forecast of future revenue" ([Figma 10-K for 2025](https://www.sec.gov/Archives/edgar/data/1579878/000162828026009228/fig-20251231.htm)).
- **Run rate:** DigitalOcean calculates ARR "by multiplying total revenue for the most recent quarter by four," $970 million in 2025 ([DigitalOcean 10-K for 2025](https://www.sec.gov/Archives/edgar/data/1582961/000158296126000019/docn-20251231.htm)).
- **A different metric with the same initials:** Fastly's "ARR" is its Annual Revenue Retention Rate, 98.7% for 2025 ([Fastly 10-K for 2025](https://www.sec.gov/Archives/edgar/data/1517413/000151741326000053/fsly-20251231.htm)).

a16z adds that ARR "should exclude one-time (non-recurring) fees and professional service fees," and warns against multiplying one month's all-in bookings by 12. My rule: contract-value ARR for subscriptions, labeled run rate for usage, never one number that silently mixes both.

## The MRR Bridge

MRR changes for five reasons, and every retention and churn metric below is built from them. Stripe's MRR growth starts with opening MRR, adds new, reactivation and expansion MRR, subtracts contraction and churned MRR, and adjusts for currency ([Stripe: Billing analytics](https://docs.stripe.com/billing/subscriptions/analytics)):

```text
closing MRR = opening MRR
            + new           (customers with no prior paid history)
            + reactivation  (returning customers who had churned)
            + expansion     (existing customers paying more: seats, tier, add-ons, price)
            - contraction   (existing customers paying less, still paying)
            - churn         (customers whose MRR fell to zero)
            ± FX            (same contract, different reporting-currency value)
```

The bridge has to tie: opening plus movements equals closing, every period, or the definition has a hole. Three classification calls decide most disputes:

- **Reactivation versus new.** A customer who left and came back isn't new. Stripe excludes reactivated customers from new subscribers. Write down how long someone must be gone before a return counts as new, if ever.
- **Price increases.** A list-price rise on existing customers shows up as expansion. Report it separately, or retention reads as customers adopting more when they're paying more for the same thing.
- **Currency.** Movements are computed in the contract currency and converted at a fixed rate, so a weaker euro isn't contraction ([Multi-Currency](/docs/money/multi-currency)).

## Gross and Net Revenue Retention

Both rates take a cohort's recurring revenue at the start (customers paying twelve months ago) and ask what the same customers pay now. New customers are excluded from both.

```text
NRR = (start + expansion - contraction - churn) / start
GRR = (start - contraction - churn) / start
```

**Net revenue retention** (NRR, also net dollar retention or net expansion rate) counts expansion and can exceed 100%. **Gross revenue retention** (GRR) caps each customer at their starting value, so it can't exceed 100% and isolates loss. a16z puts the reason to report both plainly: gross churn "estimates the actual loss to the business, while net revenue churn understates the losses" ([16 Startup Metrics](https://a16z.com/16-startup-metrics/)). A 115% NRR can hide a GRR that's falling, when a few large customers' growth covers losses across the rest.

Filed definitions vary on every axis:

- **Which customers.** Figma starts "with the ARR of Paid Customers with more than $10,000 in ARR as of twelve months prior," and reported 136% at December 31, 2025 ([Figma 10-K](https://www.sec.gov/Archives/edgar/data/1579878/000162828026009228/fig-20251231.htm)). A threshold leaves out the smallest accounts, so the rate describes larger customers only.
- **Which revenue.** Figma uses ARR. DigitalOcean starts from total monthly revenue for its IaaS and PaaS/SaaS offerings, computes the rate monthly and averages monthly rates over a quarter or year ([DigitalOcean 10-K](https://www.sec.gov/Archives/edgar/data/1582961/000158296126000019/docn-20251231.htm)). Fastly compares the same customers' revenue over the last twelve months with the twelve before, 110.1% for 2025 ([Fastly 10-K](https://www.sec.gov/Archives/edgar/data/1517413/000151741326000053/fsly-20251231.htm)).
- **Point or average.** A point-in-time rate and an average of monthly rates give different numbers from the same data.

The workplace and hosting volumes put a dozen filed definitions side by side ([Retention and Expansion](/books/workplace-and-collaboration/business-models#retention-and-expansion), [Net Dollar Retention and Its Variants](/books/hosting-and-cloud/operating-metrics#net-dollar-retention-and-its-variants)). My default is NRR and GRR together, twelve-month cohort, contract revenue for subscriptions and trailing revenue for usage, reported by customer size band, with the threshold and revenue basis printed beside the number.

## Logo Churn

Logo churn counts customers, not dollars: customers active at the start of the period and not at the end, over customers active at the start. It answers a different question from GRR. A usage business can lose many small customers while revenue retention rises, and a seat business can keep every logo while seats shrink.

The denominator is a choice. Stripe divides churned subscribers in the past 30 days by active subscribers 30 days ago plus new subscribers in the period, and counts a customer with several subscriptions as one subscriber ([Stripe: Billing analytics](https://docs.stripe.com/billing/subscriptions/analytics)); dividing by the starting count alone gives a higher number from the same data. [What a Definition Contains](/docs/data/data-pipelines#what-a-definition-contains) walks through these choices for churn specifically.

Three rules I keep:

- **Write down "active."** A minimum spend, a paid plan, an account in good standing. Changing the threshold changes the count, so the old series stays, labeled, beside the new one.
- **Split voluntary from involuntary.** A customer who cancels and one whose card failed through dunning need different fixes ([Dunning](/docs/money/subscriptions#dunning)).
- **Split by segment.** When self-serve and enterprise customers churn differently, a blended rate describes neither.

Monthly and annual rates don't convert by multiplying by twelve. A 3% monthly churn retains 0.97^12, about 69%, of a cohort after a year, not 64%.

## CAC and CAC Payback

**Customer acquisition cost** is sales and marketing spend in a period divided by new customers acquired in it. The definition fights are over the numerator:

- **Fully loaded or paid.** Fully loaded includes salaries, commissions, tools, agencies and events. Paid CAC divides only attributed media spend by attributed customers. a16z says blended CAC "isn't wrong, it doesn't inform how well your paid campaigns are working" ([16 Startup Metrics](https://a16z.com/16-startup-metrics/)).
- **Hidden costs.** a16z lists "referral fees, credits, or discounts" as costs teams leave out. A first-month discount is acquisition spend.
- **Lag.** Spend this quarter wins customers next quarter in a long sales cycle. Lag the spend by the typical cycle, and say so.
- **Expansion.** Account managers selling more seats to existing customers aren't acquiring new ones. Split their cost out or compute CAC per dollar of new ARR instead of per customer.

**CAC payback** is the months of gross profit a new customer takes to repay what it cost to win. ChartMogul's form is `CAC ÷ (ARPA × gross margin)`, with CAC fully loaded and gross margin in the denominator "because you only recover cash from the margin you keep, not from gross revenue" ([ChartMogul: CAC payback](https://chartmogul.com/saas-metrics/cac-payback/)). David Skok calls profitability "anemic" if recovering CAC takes more than 12 months ([For Entrepreneurs: SaaS Metrics 2.0](https://www.forentrepreneurs.com/saas-metrics-2/)); he calls such thresholds "only guidelines," and so do I.

Commerce computes payback by cohort, from cumulative contribution per order rather than subscription margin ([The Unit Economics](/books/commerce/business-models#the-unit-economics), [Customers and Acquisition](/books/commerce/commerce-metrics#customers-and-acquisition)). The cohort method is the better one everywhere: payback is observed when a cohort's cumulative gross profit crosses its acquisition cost, not projected from an average.

## LTV and Its Pitfalls

Lifetime value is the most quoted metric here and the easiest to inflate. a16z defines it as "the present value of the future net profit from the customer over the duration of the relationship" ([16 Startup Metrics](https://a16z.com/16-startup-metrics/)). The common shortcut is much simpler: Stripe's subscriber LTV is ARPU divided by subscriber churn rate, "an estimate of LTV based on the values at various points in time" ([Stripe: Billing analytics](https://docs.stripe.com/billing/subscriptions/analytics)). The gap between those two is the list of pitfalls:

- **Revenue instead of margin.** ARPU / churn is lifetime *revenue*. Multiply by gross margin at least, or by contribution margin where variable costs are large. a16z names revenue-based LTV as a common error.
- **Small churn, huge LTV.** 1 / churn explodes as churn approaches zero. A 1% monthly churn implies a 100-month life nobody has observed. Cap the horizon (I use 36 months for software, shorter for consumer) or don't report LTV at all.
- **Churn isn't constant.** A single rate assumes the same loss in a customer's second month and fortieth. Cohort curves show the real shape ([Cohorts and Retention Curves](/docs/product-analytics/analyzing-product-data#cohorts-and-retention-curves)).
- **No discounting.** A dollar in year four is worth less than one now.
- **Expansion projected forward.** Adding today's NRR to a five-year projection assumes expansion never slows.

Skok's rule of thumb is an LTV:CAC ratio above 3 ([SaaS Metrics 2.0](https://www.forentrepreneurs.com/saas-metrics-2/)). The ratio means nothing without a stated horizon and margin basis. a16z's advice with limited data is "the conservative way to measure LTV is to look at historical value to date," and that's my default: observed cumulative gross profit per cohort at 12 and 24 months, with any projection labeled as one.

## Gross Margin for Software

Gross margin is revenue minus cost of revenue, over revenue. GAAP doesn't define a software cost of revenue line by line. SEC Regulation S-X asks income statements to state separately the cost of tangible goods sold, cost of services and other costs applicable to revenue ([17 CFR 210.5-03](https://www.ecfr.gov/api/versioner/v1/full/2026-12-01/title-17.xml?part=210&section=210.5-03)), and each company decides which of its costs serve customers. Figma's list is typical: "technical infrastructure and hosting costs, including AI inference," employee costs "for infrastructure and product support teams for paid users," "payment processing fees," amortization of capitalized internal-use software and acquired technology, and allocated overhead ([Figma 10-K](https://www.sec.gov/Archives/edgar/data/1579878/000162828026009228/fig-20251231.htm)). DigitalOcean's centers on data center fees, customer support staff, and depreciation and amortization of its equipment and software ([DigitalOcean 10-K](https://www.sec.gov/Archives/edgar/data/1582961/000158296126000019/docn-20251231.htm)).

What I put in cost of revenue, and what I keep out:

| In cost of revenue | Out (operating expense) |
| --- | --- |
| Production hosting, databases, CDN, model inference | Development and staging environments (R&D) |
| Third-party services each customer request uses (email, SMS, maps) | Tools the engineering team uses (R&D) |
| Payment processing on customer payments | Ad spend, sales commissions (S&M) |
| Support, onboarding and SRE time on production, allocated by time | Engineers building features (R&D) |
| Amortization of capitalized software | Office, finance, legal (G&A) |

The traps:

- **Free users.** Hosting for a free tier is a cost of serving customers who don't pay, and booking it as marketing flatters gross margin. I keep it in cost of revenue and report free-tier cost as its own line, so a growing free tier shows up as margin pressure rather than disappearing into S&M.
- **Pass-through.** Carrier fees, registry fees or licenses billed at cost raise revenue and cost together, so margin dollars stay flat while margin percent falls. Compute margin with and without pass-through SKUs ([Gross Margin and Pass-Through](/books/hosting-and-cloud/operating-metrics#gross-margin-and-pass-through)).
- **Gross or net revenue.** Whether a platform reports the full transaction or only its fee as revenue is a principal-versus-agent judgment finance makes, and it moves gross margin percent dramatically with no change in profit ([Principal or Agent](/books/advertising/advertising-revenue-accounting#principal-or-agent)).
- **Moving costs between lines.** Reclassifying support from cost of revenue to S&M improves gross margin and worsens CAC. My rule: a reclassification restates prior periods.

Cost per unit, by tenant and feature, is how engineering moves this number ([Measure Cost per Unit](/docs/operations/cost-and-finops#measure-cost-per-unit-not-just-in-total)).

## Contribution Margin

Contribution margin is what a unit (an order, a customer, a transaction) leaves after every cost that scales with it: revenue minus cost of revenue minus variable costs below the gross line, such as payment fees if they aren't already in cost of revenue, shipping, marketplace fees, refunds, fraud losses and variable support. It's the number gross margin can't show for businesses with heavy per-unit costs: an order can have a 60% gross margin and lose money after postage and a return.

There's no standard definition, so mine is two numbers: contribution before acquisition spend and after it, so a channel with no acquisition cost can be compared with one that is all acquisition cost. The commerce volume works the per-order version through, including late-arriving costs ([The Unit Economics](/books/commerce/business-models#the-unit-economics)). For any business, compute contribution from recorded rows, recompute as late costs arrive (a chargeback, a settlement fee), and never store a margin that can't be traced back to them.

## Take Rate: GMV, TPV and Net Revenue

Marketplaces and payment businesses report the volume flowing through them and the share they keep:

- **GMV** (gross merchandise value, or gross booking value): the total value of transactions on the platform. eBay defines it as "the total value of all paid transactions between users" on its marketplaces, "inclusive of shipping fees and taxes, without adjustment for returns or cancellations" ([eBay 10-K for 2025](https://www.sec.gov/Archives/edgar/data/1065088/000106508826000027/ebay-20251231.htm)).
- **TPV** (total payment volume): the payments equivalent, the value of payments processed.
- **Take rate:** revenue over volume. eBay's is "net revenues divided by GMV," 13.94% on $79,609 million of GMV in 2025.

The traps:

- **Gross or net volume.** Including taxes, shipping, refunds and cancellations, or not, moves the denominator. eBay's GMV includes all of them, which lowers its take rate.
- **Gross or net revenue.** A payments platform that reports the full fee as revenue and interchange as a cost has a much higher take rate than one that reports net of interchange. The payments volume defines net revenue after interchange, network and processor fees, and says to report take rate with its mix because more debit or larger merchants lower it with nothing wrong ([Revenue and Cost](/books/payments/payments-metrics#revenue-and-cost)).
- **What's in revenue.** A marketplace selling protection plans, ads or shipping labels has a higher take rate with costs attached. The user-generated platforms volume compares take rates across marketplaces ([Take Rates and Fee Splits](/books/user-generated-platforms/monetization-strategies#take-rates-and-fee-splits)).

Volume isn't the platform's revenue, and it doesn't belong on a revenue chart. Label it, and keep the take rate beside it.

## Burn Multiple and the Rule of 40

Two efficiency ratios that combine growth and spend:

- **Burn multiple:** David Sacks's "Burn Multiple = Net Burn / Net New ARR," how many dollars a company burns for each dollar of ARR it adds ([Sacks: The Burn Multiple](https://sacks.substack.com/p/the-burn-multiple-51a7e43cb200), April 23, 2020). Lower is better: in his examples, 2x is "reasonable for an early-stage startup" and 5x is "terrible." He offers his cutoffs as rules of thumb for venture-stage startups, and notes that before revenue the ratio doesn't compute. I don't report it when net new ARR is near zero or negative either, since it swings wildly or flips sign.
- **Rule of 40:** "your growth rate + your profit should add up to 40%." Brad Feld wrote it up on February 3, 2015, measuring growth as year-over-year MRR growth and preferring EBITDA as the profit measure, checked against operating income and free cash flow ([Feld: The Rule of 40% for a Healthy SaaS Company](https://feld.com/archives/2015/02/rule-40-healthy-saas-company/)). Others lead with free cash flow margin or operating margin, so state which.

Both are board-level summaries. They tell you something is off, not what; the retention, CAC and margin numbers above are where the cause shows.

## Computing Them From the Ledger

Every metric here is derived from a small set of facts the product already holds: subscriptions and their periods ([Subscriptions & Recurring Billing](/docs/money/subscriptions)), rated usage ([Usage-Based Billing](/docs/money/usage-based-billing)), invoices, payments and ledger entries ([Payment States & Ledgers](/docs/money/payment-states)), and costs. My rule is to compute metrics from those facts in the warehouse, never from a dashboard's own copy, and to reconcile daily to the billing system's totals ([Reconcile to the Source](/docs/data/data-pipelines#reconcile-to-the-source)).

The backbone is one row per customer per month, at month-end, in contract currency:

```sql
-- fct_customer_mrr: one row per customer per month, built from subscription periods
CREATE TABLE fct_customer_mrr (
  customer_id        UUID NOT NULL,
  month              DATE NOT NULL,          -- first day of the business month
  mrr_minor          BIGINT NOT NULL,        -- contract currency, minor units, after recurring discounts
  currency           TEXT NOT NULL,
  mrr_reporting      BIGINT NOT NULL,        -- converted at the plan rate for the year, not spot
  segment            TEXT NOT NULL,          -- size band, as of the month
  is_pass_through    BOOLEAN NOT NULL DEFAULT false,
  definition_version TEXT NOT NULL,          -- which metric definition built this row
  PRIMARY KEY (customer_id, month)
);
```

Months with zero MRR are rows too (`mrr_minor = 0`), so churn and reactivation are visible as transitions rather than missing rows. Each month's movement classifies one customer by comparing this month with last, and with whether they ever paid before:

```go tab="Go"
type Movement string

const (
	New          Movement = "new"
	Reactivation Movement = "reactivation"
	Expansion    Movement = "expansion"
	Contraction  Movement = "contraction"
	Churn        Movement = "churn"
	Flat         Movement = "flat"
)

// Classify compares a customer's MRR (contract currency, minor units)
// in consecutive months. everPaid is whether any earlier month had MRR > 0.
func Classify(prev, curr int64, everPaid bool) Movement {
	switch {
	case prev == 0 && curr > 0 && !everPaid:
		return New
	case prev == 0 && curr > 0:
		return Reactivation
	case prev > 0 && curr == 0:
		return Churn
	case curr > prev:
		return Expansion
	case curr < prev:
		return Contraction
	default:
		return Flat
	}
}
```

```rust tab="Rust"
#[derive(Debug, PartialEq, Eq)]
pub enum Movement { New, Reactivation, Expansion, Contraction, Churn, Flat }

/// Compares a customer's MRR (contract currency, minor units) in consecutive
/// months. `ever_paid` is whether any earlier month had MRR > 0.
pub fn classify(prev: i64, curr: i64, ever_paid: bool) -> Movement {
    match (prev, curr) {
        (0, c) if c > 0 && !ever_paid => Movement::New,
        (0, c) if c > 0 => Movement::Reactivation,
        (p, 0) if p > 0 => Movement::Churn,
        (p, c) if c > p => Movement::Expansion,
        (p, c) if c < p => Movement::Contraction,
        _ => Movement::Flat,
    }
}
```

Price increases and FX need their own movement types if they're reported separately; the classifier then compares quantities and prices, not just amounts. Retention reads straight from the snapshot:

```sql
-- Twelve-month NRR and GRR by segment, cohort = customers paying twelve months earlier
WITH base AS (
  SELECT customer_id, segment, mrr_reporting AS start_mrr
  FROM fct_customer_mrr
  WHERE month = DATE '2025-12-01' AND mrr_reporting > 0
),
curr AS (
  SELECT customer_id, mrr_reporting AS end_mrr
  FROM fct_customer_mrr
  WHERE month = DATE '2026-12-01'
)
SELECT
  b.segment,
  SUM(COALESCE(n.end_mrr, 0))::numeric / SUM(b.start_mrr)                        AS nrr,
  SUM(LEAST(COALESCE(n.end_mrr, 0), b.start_mrr))::numeric / SUM(b.start_mrr)    AS grr,
  COUNT(*) FILTER (WHERE COALESCE(n.end_mrr, 0) = 0)::numeric / COUNT(*)           AS logo_churn
FROM base b
LEFT JOIN curr n USING (customer_id)
GROUP BY b.segment;
```

`LEAST` is the cap that turns NRR into GRR. The segment is the one at the start of the period, so a customer that grew into a larger band doesn't move cohorts.

What makes the numbers reproducible:

- **One definition per metric, in code,** with the unit, numerator, denominator, inclusions, clock and owner written beside it ([One Definition per Metric](/docs/data/data-pipelines#one-definition-per-metric), [Metric Definitions as Code](/docs/product-analytics/analyzing-product-data#metric-definitions-as-code)).
- **Versioned and stamped.** A definition change is a reviewed pull request with an effective date; every output row carries the version that built it ([Versions, Stamps and Frozen Periods](/docs/data/data-pipelines#versions-stamps-and-frozen-periods)).
- **Published values frozen.** A number that went to the board stays as reported; a corrected value is a new row with a reason, and a redefinition keeps the old series beside the new one.
- **The business date assigned once,** in the business's time zone, so the month a movement lands in doesn't depend on who ran the query ([Assign the Business Date Once](/docs/data/data-pipelines#assign-the-business-date-once)).
- **Facts at their own grain.** Bookings from contracts, billings from invoices, revenue from recognition entries, MRR from subscription periods. A metric that mixes grains can't be reconciled to any of them.

## When Metrics Go Public

Once a company reports metrics to investors, its definitions carry weight beyond the dashboard. I'm not a lawyer or an accountant: what a company discloses and how is for its counsel, auditors and finance team. The engineering point is what the SEC expects a disclosed metric to come with.

The SEC's 2020 guidance on key performance indicators in MD&A ([Release 33-10751, 85 FR 10568](https://www.govinfo.gov/content/pkg/FR-2020-02-25/pdf/2020-02296.pdf), effective February 25, 2020) says it would generally expect, with each metric, "[a] clear definition of the metric and how it is calculated," why it's useful to investors and how management uses it. If the calculation method changes, a company should consider disclosing the differences, the reasons, and the effects on current and previously reported amounts, and whether to recast prior metrics. It also reminds companies that disclosure controls apply to metrics "derived from the company's own information."

That's the same discipline as versioned definitions, and a company that built metrics that way can answer it from history. Figma's 10-K notes that its key business metrics are calculated from internal data, haven't been validated by an independent third party, and may change over time ([Figma 10-K](https://www.sec.gov/Archives/edgar/data/1579878/000162828026009228/fig-20251231.htm)). A company heading toward a filing should let the definitions it will file drive the internal ones, because a definition once filed is expensive to change.

## Checklist

- **Bookings, billings, revenue and ARR as four named numbers,** each from its own facts, never relabeled as one another.
- **MRR with written rules** for past due, discounts, trials, usage and currency; contract-value ARR and run rate labeled as different things.
- **An MRR bridge that ties** every period, with new, reactivation, expansion, contraction, churn and FX (and price increases, if material) as separate movements.
- **NRR and GRR together,** twelve-month cohort, by size band, with the revenue basis and any threshold printed beside the number.
- **Logo churn with "active" defined,** split voluntary from involuntary and by segment.
- **CAC fully loaded and paid,** with discounts and credits counted, lagged for the sales cycle; payback on gross margin, observed by cohort.
- **LTV on margin, capped and observed,** with any projection labeled; no LTV:CAC without a horizon.
- **A written cost-of-revenue policy,** with free-tier cost and pass-through shown separately, and restatements when costs move lines.
- **Contribution margin before and after acquisition spend,** recomputed as late costs arrive.
- **GMV or TPV with its inclusions stated,** take rate beside it, and gross versus net revenue following finance's principal-or-agent call.
- **Every metric versioned in code,** stamped on its outputs, published values frozen, reconciled daily to billing.

## References

**Regulation**

- [SEC: Commission Guidance on MD&A, Release 33-10751 (85 FR 10568)](https://www.govinfo.gov/content/pkg/FR-2020-02-25/pdf/2020-02296.pdf), expected disclosures with key performance indicators, changes in calculation method, recasting, and disclosure controls; effective February 25, 2020
- [17 CFR 210.5-03 (Regulation S-X)](https://www.ecfr.gov/api/versioner/v1/full/2026-12-01/title-17.xml?part=210&section=210.5-03), income statement captions, including costs and expenses applicable to sales and revenues

**Filings**

- [Figma: Form 10-K for 2025](https://www.sec.gov/Archives/edgar/data/1579878/000162828026009228/fig-20251231.htm), contract-value ARR, Net Dollar Retention Rate over customers above $10,000 ARR (136%), cost of revenue components, and unvalidated internal metrics
- [DigitalOcean: Form 10-K for 2025](https://www.sec.gov/Archives/edgar/data/1582961/000158296126000019/docn-20251231.htm), ARR as quarterly revenue times four ($970 million), monthly-averaged net dollar retention, cost of revenue, gross profit
- [Fastly: Form 10-K for 2025](https://www.sec.gov/Archives/edgar/data/1517413/000151741326000053/fsly-20251231.htm), last-twelve-months net retention rate (110.1%) and Annual Revenue Retention Rate (98.7%)
- [eBay: Form 10-K for 2025](https://www.sec.gov/Archives/edgar/data/1065088/000106508826000027/ebay-20251231.htm), GMV and take rate definitions, 2025 GMV, net revenues and take rate

**Reference**

- [Stripe: Billing analytics](https://docs.stripe.com/billing/subscriptions/analytics), MRR and its exclusions, the MRR growth bridge, discount and active-subscriber settings, ARPU, subscriber LTV, subscriber churn rate and cohort revenue retention
- [a16z: 16 Startup Metrics](https://a16z.com/16-startup-metrics/), bookings versus revenue, ARR exclusions, gross profit costs, blended versus paid CAC, LTV as present value of net profit, gross versus net churn
- [ChartMogul: CAC payback](https://chartmogul.com/saas-metrics/cac-payback/), the payback formula on gross margin and fully loaded CAC
- [David Skok: SaaS Metrics 2.0](https://www.forentrepreneurs.com/saas-metrics-2/), LTV:CAC above 3 and CAC recovery within 12 months, offered as guidelines
- [David Sacks: The Burn Multiple](https://sacks.substack.com/p/the-burn-multiple-51a7e43cb200), the burn multiple formula, example multiples and its caveats
- [Brad Feld: The Rule of 40% for a Healthy SaaS Company](https://feld.com/archives/2015/02/rule-40-healthy-saas-company/), growth plus profit, with EBITDA as the profit measure
