+++
title = "Subscriptions & Recurring Billing"
nav_title = "Subscriptions"
description = "Subscription states, billing periods and anchors, idempotent renewals, proration, dunning, cancellation, and the automatic renewal laws that govern all of it."
category = "Money"
order = 805
tags = ["payments", "subscriptions", "recurring", "billing", "consumer-protection"]
aliases = ["payments/subscriptions"]
+++

A subscription is a promise to charge someone again, on a schedule, with nobody watching. A SaaS seat, a battle pass, a gym membership and a streaming plan share one skeleton: the customer agreed once, a job charges every period, and the business must later prove what they agreed to, what they paid for, and when they asked to stop. Charging for usage is [Usage-Based Billing](/docs/money/usage-based-billing). This builds on [Money & Amounts](/docs/money/amounts), [Idempotency](/docs/requests/idempotency) and [Payment States & Ledgers](/docs/money/payment-states); charging a stored card under network rules is in [Stored Cards & Recurring Billing](/books/payments/stored-credentials).

## Subscription States

A subscription's `status` is a closed set with guarded transitions. My default set:

| From | To | Trigger |
| --- | --- | --- |
| (new) | `trialing` | Sign-up with a trial; no charge yet |
| (new) | `active` | Sign-up and the first payment succeeds |
| `trialing` | `active` | Trial ends and the first payment succeeds |
| `trialing` | `ended` | Trial ends with no payment method, or the customer cancels during it |
| `active` | `past_due` | A renewal payment fails |
| `past_due` | `active` | A retry succeeds, or the customer pays with a new method |
| `past_due` | `ended` | The grace period runs out (involuntary churn) |
| `active` | `paused` | The customer asks for a break |
| `paused` | `active` | The pause ends, on its date or on request |
| `active`, `paused` | `ended` | A cancellation reaches its effective date |

- **Cancelling is not a state.** A cancellation is a request with an effective date. Until then the subscription stays `active` with `cancel_at` set and the customer keeps what they paid for; at that date it becomes `ended`, with an `ended_reason` (`cancelled`, `non_payment`, `term_completed`, `fraud`) for churn reporting.
- **`ended` is terminal.** A returning customer gets a new subscription linked to the old one, so it reads as a win-back.
- **A pause is the customer's; a hold is the business's.** Both stop billing, but the customer can lift only a pause. Model a business-initiated stop (non-payment, a dispute) as a dated hold, never a pause with a different reason code.
- **Access is derived from state, not stored beside it.** Whether a player has the season pass is a function of status, period end and grace policy, computed in one place ([From Billing Events to Grants](/docs/building-blocks/entitlements#from-billing-events-to-grants)). A boolean `is_premium` set by a webhook handler is how people keep access after they stop paying.
- **Every transition is an event** (`subscription.renewed`, `subscription.past_due`, `subscription.ended`) through the [outbox](/docs/architecture/events), so entitlements, email and the ledger react without polling.

Providers use other names: Stripe has `incomplete` for a first payment with 23 hours to succeed and `unpaid` after retries end; Google Play has in grace period, on hold and expired. Map theirs onto yours at the boundary.

## Periods and Anchors

Each billing **period** is a row, not a computation repeated on every request:

```sql
CREATE TABLE subscription_periods (
  id              UUID PRIMARY KEY DEFAULT uuidv7(),
  subscription_id UUID NOT NULL REFERENCES subscriptions (id),
  plan_version_id UUID NOT NULL REFERENCES plan_versions (id),
  valid_during    TSTZRANGE NOT NULL,   -- closed-open: [period start, next period start)
  amount          BIGINT NOT NULL,
  currency        TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('scheduled', 'charging', 'paid', 'failed', 'waived')),
  attempt_count   INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMPTZ,
  paid_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT subscription_periods_valid_during_excl
    EXCLUDE USING GIST (subscription_id WITH =, valid_during WITH &&)
);
```

A period is a `TSTZRANGE`, not a `DATERANGE`, because it renews and ends access at an instant computed from the anchor in a zone, not at some midnight. It's closed-open like every range in [Effective Dating & History](/docs/database/temporal-data), so periods meet exactly. The exclusion constraint (which needs `btree_gist`) stops two periods, including two rows for one renewal, from covering the same moment.

The **billing anchor** is what periods align to: the day of the month (monthly) or day and month (annual), defaulting to the sign-up date or trial end. Three things go wrong ([Time & Date Formats](/docs/fundamentals/time) has the tools):

- **Month ends.** Clamp, don't drift: Stripe's January 31 anchor bills February 28 (or 29), then March 31, April 30.
- **Calendar durations.** A 14-day trial is `P14D` and a month is `P1M`, added with a calendar library, never 30 days of seconds.
- **Whose midnight.** "Renews on the 1st" means the 1st somewhere. Stripe's anchors are UTC; for customers who think in local days (a gym, a utility, a service plan) I store a local date plus an IANA zone and compute each period's instants from it.

A mid-period sign-up that bills on the 1st gets a short first period, prorated or free: a product decision to write down, not a library side effect.

## Renewal Jobs

Renewal is a [scheduled background job](/docs/architecture/background-jobs#scheduling) that moves money, so it must be safe to run twice:

1. **Create the next period row ahead of time,** in `scheduled`, from the current plan version. A second worker's overlapping insert fails on the exclusion constraint.
2. **Claim it with a guarded update** (`SET status = 'charging' WHERE id = $1 AND status = 'scheduled'`), so only one worker charges.
3. **Charge with an idempotency key from the period and attempt,** never the job run: `subscription_period_0194f1c2-...:attempt-1`. A crashed job that reruns gets the same payment back; a retry three days later after a soft decline is attempt 2, a new key and a real second try.
4. **Record the outcome on the period** with the payment's ID before moving on, and emit the event.

No single mechanism makes a period paid at most once, so the three layer. The constraint guarantees one row per renewal, the guarded update one charging worker at a time, and the idempotency key returns the original payment on a retried request. Providers expire keys, and after that the period's status carries the guarantee: a `paid` period is never claimed again, and one left in `charging` by a crashed worker is reconciled by looking up its key with the provider before any retry. The job also checks the subscription's state before charging, so a subscription paused or cancelled an hour ago isn't charged because yesterday's run created its period. The payments volume covers the card network rules in [Renewal Jobs](/books/payments/stored-credentials#renewal-jobs).

## Plan Changes and Proration

Teams add seats, players upgrade, members drop to off-peak. Two decisions make this tractable.

**Version the terms.** Prices and contents live in `plan_versions` with effective dates, and each period records the version it billed. Editing the "Pro" price creates a version for new sign-ups; moving existing subscribers is a separate, notified price change (below).

**Decide when each kind of change takes effect.** My default, and Apple's App Store behavior:

- **Upgrades apply now,** prorated: credit the old plan's unused time, charge the new plan's remaining time. Stripe's example: a $10 plan upgraded to $20 halfway through the period is a $5 credit and a $10 charge, $5 due.
- **Downgrades apply at the next renewal.** The customer keeps what they paid for until the period ends, and nobody computes or refunds a negative proration.

Proration edges to decide once:

- **Granularity.** Stripe prorates to the second by default; most customers understand days better. Pick one, compute in integer minor units, and round per [Money & Amounts](/docs/money/amounts#rounding).
- **Preview with a fixed instant.** Preview and apply at the same stated `prorated_at`, so "$4.17 due today" isn't charged as $4.18.
- **Don't credit what wasn't paid.** A change while the current period is `failed` can credit unpaid time. Settle or void it first, or skip proration.
- **Credits are ledger entries,** a balance owed to the customer, applied to the next charge or refunded ([Payments Are Applied, Not Assigned](/docs/money/payment-states#payments-are-applied-not-assigned)).

## Discounts and Coupons

A discount gets a price's discipline: integer minor units, versioned terms, and a record of what was given to whom.

- **A discount is a line, not an edited price.** Apply it as a negative line (or a discount amount on the line it reduces) against the unchanged price version, so the invoice shows the plan's cost and what was taken off, and revenue reports can tell list price from concessions. Stripe says negative invoice items "provide more detailed information as to what discount was created, when, and why."
- **Duration is part of the terms.** Stripe's coupons apply `once` (the first invoice), `repeating` for a number of months, or `forever`. Store the duration and redemption date on the subscription and let the renewal job decide whether a period is discounted; an expiring discount is a price change the customer should hear about before the charge.
- **Expiry of the code isn't expiry of the discount.** A Stripe coupon's `redeem_by` stops new redemptions, but a customer who redeemed a `forever` coupon keeps it. Decide which each campaign means and store both dates.
- **Order matters when discounts stack.** 20% off then $5 off differs from the reverse, as Stripe's docs note. Fix one order (percentages first, say) and record it on the invoice.
- **Proration uses the discounted price.** A mid-period change credits what the customer paid for the unused time and charges the discounted rate for the rest. Stripe computes prorations after existing discounts and doesn't reapply a discount to proration lines.
- **Tax comes after the seller's discount.** A seller's own discount generally reduces the taxable price, so tax is quoted on discounted lines; a reimbursed discount can be taxed differently by state. California leaves a retailer's own coupons out of taxable sales and counts a manufacturer's coupon reimbursement in them ([CDTFA Publication 113](https://cdtfa.ca.gov/formspubs/pub113); [Taxability Varies by Place](/docs/money/sales-tax#taxability-varies-by-place)). Allocate a whole-invoice discount to lines first, so each line's tax and refund use the right base.
- **Codes are a liability on the internet.** Public codes get shared: limit redemptions, restrict to first-time or named customers where intended, and count redemptions in the transaction that applies one.

Stacking order, caps, floors and line allocation are in [Price Lists & Quotes](/docs/money/price-lists-and-quotes#discounts). Codes, abuse and the law on "free" offers are in the Commerce volume's [Promotions, Discounts & Gift Cards](/books/commerce/promotions-and-gift-cards).

## Dunning

A failed renewal starts **dunning**: retrying, telling the customer, and deciding their access meanwhile. It's the same in every industry:

- **Retries.** Soft declines (insufficient funds, a temporary issuer problem) are retried over days, timed to when money tends to arrive; hard declines (closed account, revoked authorization) wait for a new payment method. Networks limit and fine excessive retries: [Declines, and the Rules on Retrying](/books/payments/stored-credentials#declines-and-the-rules-on-retrying). The attempt count lives on the period, so the cap survives a restart.
- **The retry path.** In one transaction with the event, a decline moves the period from `charging` to `failed`, increments `attempt_count`, sets `next_attempt_at` from the schedule (empty for a hard decline), and moves the subscription to `past_due`. The retry job claims due periods with the same guarded update, `SET status = 'charging' WHERE id = $1 AND status = 'failed' AND next_attempt_at <= NOW()`, and charges with the next attempt's key. A new payment method schedules an attempt for now. Success moves the period to `paid` and the subscription to `active`; exhausted attempts or grace end it.
- **Notices.** Each failure sends a one-step fix: update the card, authenticate, pay. Prevention is cheaper: an account updater for reissued cards, and a warning before a card on file expires.
- **Grace.** A stated number of days in `past_due`, with or without access: an explicit product decision, the same for everyone. Apple offers developers a 3, 16 or 28 day billing grace period and attempts recovery for 60 days; Google Play's account hold runs to 60 days minus the grace period.
- **The end.** When grace runs out, the subscription is `ended` with `ended_reason = 'non_payment'`, and what's owed follows the collection policy. Report this **involuntary churn** apart from customers who chose to leave: one needs better billing, the other a better product.

A customer who fixes payment during grace returns to `active` with no gap, on the same anchor.

## Cancellation

Cancellation is where customer experience meets law, and the law sets the floor (next section). The design:

- **Cancel in the medium of sign-up.** Signed up in the app or online, cancel there from a prominent link in account settings; by phone or in person, a line or desk that answers. Accept every other channel too (email, chat, a word to staff), all creating the same `cancellation_requests` row.
- **Stamp the receipt time.** `received_at` is when the customer asked, not when staff worked the ticket: the legal clock and the dispute evidence.
- **Store the effective date.** `effective_on` is the period end (the default when prepaid) or immediate, with any refund computed from the signed plan version, and early termination fees only if those terms contain them.
- **Confirm it** in the channel they used, with the effective date and any final amount.
- **Ask why, optionally:** a reason from a controlled list, optional for the customer and required for the record.

**Save offers are configuration, not code.** A discount, pause or cheaper plan offered during cancellation is legitimate, and some laws allow it only on conditions (below). Whether an offer may be shown, per channel and jurisdiction, is a row someone can change, and one click or word always declines it. An accepted offer is a change of terms, recorded like a sale.

Cancelling isn't deleting: a cancelled subscription keeps its history ([Data Retention & Deletion](/docs/building-blocks/data-retention)).

## The Law of Automatic Renewal

This isn't legal advice: counsel decides which rules apply to which customers, and the system makes their decisions enforceable and provable. State laws in depth, FTC enforcement against retailers and EU and UK rules for goods are in the Commerce volume's [Auto-Renewal & Cancellation Law](/books/commerce/auto-renewal-law).

**Federal, United States.** The Restore Online Shoppers' Confidence Act, [15 U.S.C. 8403](https://www.law.cornell.edu/uscode/text/15/8403), covers online negative option sales. It requires clear and conspicuous disclosure of material terms before billing information is collected, express informed consent before the charge, and simple mechanisms to stop recurring charges.

The FTC's 2024 "click-to-cancel" amendments to its Negative Option Rule never took effect: the Eighth Circuit vacated them on July 8, 2025, days before they were due to apply on July 14, on procedural grounds. The FTC started again with an advance notice of proposed rulemaking announced on March 11, 2026, published in the Federal Register on March 13, with comments due April 13, 2026. It asks whether to revive pieces of the vacated rule, among them consent record retention and a simple cancellation mechanism. As of December 2026 the Federal Register shows no proposed rule after that advance notice, so the outcome is still pending. <!-- source-gap: ftc-negative-option-nprm | status | FTC has published no proposed negative option rule after the March 2026 ANPRM | closes with: an NPRM or final rule in the Federal Register | checked: 2026-12-14 --> ROSCA applies in the meantime, and so do the state laws.

**State automatic renewal laws.** States add their own rules; California's ([Bus. & Prof. Code 17600 to 17606](https://california.public.law/codes/business_and_professions_code_section_17602)) is the strictest well-known one, so it's the reasonable worst case to design to. As amended by AB 2863, for contracts entered into, amended or extended from July 1, 2025, section 17602 requires:

- **Express affirmative consent** to the renewal terms before any charge, with the terms shown clearly beforehand and an acknowledgment the customer can keep.
- **Proof of consent** kept for at least three years, or one year after the contract ends, whichever is longer.
- **Online cancellation** for online sign-ups, at will, through a prominent link or button or a termination email, and cancellation in the medium the customer signed up with or normally uses.
- **Save offers** only with the "click to cancel" option displayed alongside online, or, by phone, after telling the customer they can cancel at any time by saying "cancel".
- **Notice of a price change** 7 to 30 days before it takes effect, with how to cancel.
- **An annual reminder** for annual plans, stating the service, the amount and frequency of charges, and how to cancel; and a notice 3 to 21 days before a free trial or promotional price longer than 31 days ends, or 15 to 45 days before a term of a year or more renews.

Under section 17603, goods shipped under an automatic renewal without that consent are an unconditional gift. Card networks add rules for free trials that convert to paid ([Trials and Cancellation](/books/payments/stored-credentials#trials-and-cancellation)).

### Consent and Reminders as Data

Each rule becomes a record or a scheduled job:

```sql
CREATE TABLE disclosures (
  id              UUID PRIMARY KEY DEFAULT uuidv7(),
  kind            TEXT NOT NULL CHECK (kind IN ('terms', 'renewal', 'cancellation', 'price_change', 'messaging_consent')),
  locale          TEXT NOT NULL,                            -- BCP 47: 'en-US', 'es-US'
  version         TEXT NOT NULL,                            -- '2026-10-01'
  content_sha256  TEXT NOT NULL,                            -- hash of the rendered text shown
  storage_key     TEXT NOT NULL,                            -- the rendered text, in WORM storage
  effective_at    TIMESTAMPTZ NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT disclosures_kind_locale_version_key UNIQUE (kind, locale, version)
);

CREATE TABLE renewal_consents (
  id              UUID PRIMARY KEY DEFAULT uuidv7(),
  subscription_id UUID NOT NULL REFERENCES subscriptions (id),
  plan_version_id UUID NOT NULL REFERENCES plan_versions (id),
  disclosure_id   UUID NOT NULL REFERENCES disclosures (id), -- the exact terms text shown
  channel         TEXT NOT NULL CHECK (channel IN ('web', 'app', 'phone', 'in_person', 'paper')),
  evidence_ref    TEXT,                                     -- checkbox event, recording, signed document
  consented_at    TIMESTAMPTZ NOT NULL,
  retain_until_on DATE NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

- **Disclosures are immutable versions.** A wording change, in any locale, is a new row with its own hash and stored rendering, never an edit (like [click-through terms](/docs/compliance/electronic-signatures#click-through-terms-are-signatures-too)), so a consent or notice resolves to the exact text the customer saw.
- **Consent is its own row,** separate from the terms of service, pointing at the disclosure shown, and captured again when terms change materially.
- **Retention is computed:** `retain_until_on` is extended when the subscription ends.
- **Reminders are scheduled from the period rows,** with windows stored as rules keyed by jurisdiction and effective date, sent on the transactional stream so a marketing unsubscribe never suppresses them.
- **A price change is a workflow,** not an edit: a new plan version, a logged notice per subscriber, and the new price only on periods starting after the notice window.

## App Store Subscriptions

In-app digital subscriptions on iOS or Android usually go through the store, and Apple or Google own billing: they charge, retry, run grace and host the cancellation screen (on Apple, the App Store's account settings). Your system receives state instead of driving it. Treat the store as a payment provider: map its server notifications onto your states at the boundary, verify each with the store's server API before granting access, and keep its transaction ID as an external reference (`_xid`). A customer can hold web and store subscriptions at once, so compute entitlements across both.

## Checklist

- **Closed states with guarded transitions;** cancelling sets an effective date, `ended` carries a reason.
- **Access derived from state, period and grace** in one function, never a flag.
- **Period rows as closed-open `valid_during` ranges** that can't overlap, clamped month-end anchors and calendar durations.
- **Renewals keyed by period and attempt,** claimed with a guarded update, checking state before charging, with a stuck `charging` period reconciled against the provider before any retry.
- **A failed-charge path** that records the attempt, schedules the next one, and claims it the same guarded way.
- **Versioned plans,** upgrades prorated now and downgrades at renewal, previews computed at a fixed instant, and credits posted to the ledger.
- **Dunning as retries, notices and a stated grace period,** with network retry limits respected and involuntary churn reported separately.
- **Cancellation in the medium of sign-up and every other channel,** stamped with receipt time, confirmed with an effective date, and save offers as configuration.
- **Renewal consent records, reminders and price-change notices** as data and scheduled jobs, kept as long as the strictest rule requires.

## References

**Law and regulation**

- [15 U.S.C. 8403](https://www.law.cornell.edu/uscode/text/15/8403), ROSCA's disclosure, express informed consent and simple cancellation requirements for online negative option sales
- [Cal. Bus. & Prof. Code 17602](https://california.public.law/codes/business_and_professions_code_section_17602), California's consent, consent records, online cancellation, save offers, price-change notice, annual reminder and trial and renewal notice windows
- [CDTFA Publication 113: Coupons, Discounts, and Rebates](https://cdtfa.ca.gov/formspubs/pub113), California's split between retailer coupons and reimbursed manufacturer coupons
- [Cal. Bus. & Prof. Code 17603](https://california.public.law/codes/business_and_professions_code_section_17603), goods sent without affirmative consent are an unconditional gift
- [Kilpatrick: California automatic renewal law amendments](https://ktslaw.com/en/insights/alert/2024/10/california-latest-automatic-renewal-law-amendments-take-effect-in-july-2025), AB 2863's requirements and its July 1, 2025 effective date
- [Greenberg Traurig: Eighth Circuit vacates FTC's click-to-cancel rule](https://www.gtlaw.com/en/insights/2025/7/eighth-circuit-vacates-ftcs-click-to-cancel-rule), the July 8, 2025 vacatur and the July 14, 2025 date the rule would have taken effect
- [Covington: FTC launches new rulemaking on the Negative Option Rule](https://www.cov.com/en/news-and-insights/insights/2026/03/ftc-launches-new-rulemaking-on-the-negative-option-rule), the March 2026 advance notice, its Federal Register publication and comment deadline
- [Greenberg Traurig: FTC seeks comment on potential updates to Negative Option Rule](https://www.gtlaw.com/en/insights/2026/3/ftc-seeks-comment-on-potential-updates-to-negative-option-rule), the questions the advance notice asks, including consent record retention and cancellation mechanisms

**In practice**

- [Stripe: How subscriptions work](https://docs.stripe.com/billing/subscriptions/overview), subscription statuses, the 23-hour window for a first payment, and past-due outcomes
- [Stripe: Set the subscription billing renewal date](https://docs.stripe.com/billing/subscriptions/billing-cycle), billing cycle anchors, month-end clamping and UTC anchors
- [Stripe: Prorations](https://docs.stripe.com/billing/subscriptions/prorations), proration on plan changes, per-second granularity, previews at a fixed proration date, and credits for unpaid time
- [Stripe: Coupons and promotion codes](https://docs.stripe.com/billing/subscriptions/coupons), coupon durations, `redeem_by` versus an already-redeemed discount, stacking order, discounts and prorations, and negative invoice items
- [Apple: Auto-renewable subscriptions](https://developer.apple.com/app-store/subscriptions/), store-managed renewal and cancellation, billing retry, grace periods, and upgrade and downgrade timing
- [Android Developers: Subscription lifecycle](https://developer.android.com/google/play/billing/lifecycle/subscriptions), Google Play subscription states, grace period, account hold and real-time developer notifications
