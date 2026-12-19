+++
title = "Payment States & Ledgers"
nav_title = "Payment States"
description = "State machines for payments, append-only records, a double-entry ledger, and refunds, credits and adjustments, so every balance can be explained."
category = "Money"
order = 802
tags = ["payments", "state-machines", "ledger", "database"]
aliases = ["payments/payment-states", "payment-states"]
+++

With amounts exact and every write [idempotent](/docs/requests/idempotency), the next question is what a payment *is* over its life. Financial data has two rules: every change of state is explicit, and nothing that happened is ever rewritten. Mistakes are corrected with new entries, as accountants have always done, because the important question about money isn't "what is the balance?" but "why is that the balance?", and only an intact history answers it.

This chapter uses card vocabulary (issuer, authorization, capture, clearing, settlement); [How Card Payments Work](/books/payments/card-payments) introduces it and the [Payments Glossary](/books/payments/glossary) defines it.

## Explicit State Machines

Every financial object has a `status` with a closed set of values and documented [allowed transitions](/docs/building-blocks/workflows). Anything else is rejected.

### Example: Payment

![Payment state machine: pending moves to authorized when approved, to requires_action for a 3-D Secure challenge and back to pending when completed, or to failed when declined; requires_action fails when abandoned or expired; authorized moves to captured or to voided when cancelled or expired; captured moves to settled in the settlement batch. failed, voided and settled are terminal.](/diagrams/payment-states.svg "Every payment is in exactly one state, and only these moves exist. Teal is the path a payment should take; the dashed exits end it, and failed, voided and settled never change again. The in-flight states below sit on each arrow that calls a processor.")

| From | To | Trigger |
| ---- | -- | ------- |
| `pending` | `authorized` | Issuer approves the authorization |
| `pending` | `failed` | Issuer declines, or the processor confirms it never processed the request |
| `pending` | `requires_action` | Issuer asks the customer to authenticate ([3-D Secure](/books/payments/strong-customer-authentication)) |
| `requires_action` | `pending` | Customer completes the challenge; the payment resumes |
| `requires_action` | `failed` | Customer fails or abandons the challenge, or it expires |
| `authorized` | `captured` | Merchant captures (full or partial) |
| `authorized` | `voided` | Merchant cancels, or the authorization expires uncaptured |
| `captured` | `settled` | The processor's settlement report includes it and its funding is matched |

A status column any code path can set fails quietly. A late webhook marks a voided payment captured. A retry captures twice. A support tool "fixes" a failed payment by setting it to settled. Each is one reasonable-looking `UPDATE`; a transition table makes them impossible, not just unlikely.

- **Terminal states are terminal.** `failed`, `voided` and `settled` never transition again. A refund after settlement is a new object (below), not a state change. Bank debits and checks are the exception: the network can undo their settlement, so their state machines continue past `settled` ([below](#settled-is-not-final)).
- **Transitions are guarded in the database,** not only in code: `UPDATE payments SET status = 'captured' WHERE id = $1 AND status = 'authorized'`. Zero rows updated means a concurrent void or duplicate webhook got there first, and the second actor stops instead of overwriting. Read-then-write in application code has a race window; the guarded update doesn't (see [Transactions & Concurrency](/docs/database/transactions-and-concurrency)).
- **Every transition is recorded** with when it happened, what triggered it and the processor's reference. When a customer disputes a charge six months later, you need the path it took, not just "it's captured".

### In-Flight States

A processor call can time out with the outcome unknown, and with only before and after states, a retry can't tell which happened. So record the attempt before making it: `authorizing`, `capturing`, `voiding`, each with the idempotency key the request will carry ([Idempotency](/docs/requests/idempotency)). The diagram shows only where a payment rests; each arrow that calls a processor passes through one of these states. (A void is the merchant-facing name for an authorization reversal: it releases the issuer's hold.)

A worker that finds a payment stuck in `capturing` asks the processor about that key, or retries with it, and moves the payment to `captured` or back to `authorized` on the answer. A crash between request and response leaves a record that says so instead of a gap, so nothing is ever "probably captured".

### Settled Is Not Final

For a card, settlement ends the payment's state machine; a dispute months later is a separate object, below. For other methods, the network itself can take settled money back, and the state machine has to say so:

| Method | Can come back | For how long |
| --- | --- | --- |
| Card | As a dispute, a separate object | Typically up to 120 days, longer for some reasons ([Disputes & Chargebacks](/books/payments/disputes-and-chargebacks)) |
| ACH debit | As a return, ending the payment | 2 banking days for most reasons, 60 calendar days for a consumer's unauthorized claim ([ACH & Bank Transfers](/books/payments/ach)) |
| Canadian pre-authorized debit | As a reimbursement claim | 90 calendar days for a personal debit ([Payments in Canada](/books/payments/canada)) |
| Check | As a return, then as warranty or forgery claims | Days for the return; claims long after ([Accepting Checks](/books/payments/checks)) |
| SEPA Direct Debit, Bacs Direct Debit | As a scheme refund through the payer's bank | Eight weeks for SEPA, 13 months without a valid mandate; Bacs under its guarantee ([Wallets & Local Payment Methods](/books/payments/wallets-and-local-methods)) |
| Instant push, wire, retail cash | No, except fraud reimbursement schemes like the UK's for scams and Pix's MED, which run outside the payment | Final when confirmed |

So a bank debit runs `submitted`, `settled`, `available` once the administrative return window closes, and `final` when the last one does, with `returned` as a terminal branch from any state before `final`. A card payment taken while a terminal was offline is `collected_offline` until it's forwarded and authorized, because it may yet be declined ([Card-Present Payments](/books/payments/card-present)). These states decide when value is released: a payout, a shipped order or a cleared balance waits for the state that makes the risk acceptable, never for `settled` alone.

### Authorizations Expire

An authorization holds funds for a limited time, set by the card networks and varying by brand and channel ([How Card Payments Work](/books/payments/card-payments) lists the windows).

An order that ships after the window, on day 11 for a Visa online authorization, tries to capture an authorization that no longer exists: the goods are gone and the customer was never charged. Store `capture_before` when the authorization succeeds, alert before it passes, and have a scheduled job move anything past it to `voided`, so the state matches reality instead of a silently lapsed hold.

### Holds That Change Size

Not every authorization is for the final amount, and network rules make each variation explicit:

- **Estimated and incremental authorizations.** When the final amount isn't known (a hotel stay, a rental, a tab), Visa lets any merchant send an **estimated** authorization, flagged and disclosed to the cardholder, and add **incremental** authorizations under the same transaction identifier when it runs short. Increments don't extend the hold's validity window. Mastercard calls the estimate a **pre-authorization**, cleared within 30 days, against a **final** authorization, which must clear for exactly its amount within 7.
- **Partial capture.** Capture less than authorized, and reverse the rest. Visa requires the unused difference reversed within 24 hours of completing the transaction, and an uncompleted one reversed in full within 24 hours of cancellation or the window closing; processors pass on fees for authorizations left hanging.
- **Multiple captures.** A split shipment captures one authorization in pieces. Visa allows it for card-absent merchants that disclose the possibility and notify the cardholder of each shipment, with a sequence number on each clearing, and for airlines and cruise lines; the last capture is marked final and releases the remainder.
- **Capturing more than authorized.** Visa tolerates clearing above the authorized amount only within limits: up to 20% for taxis, bars and beauty services (and, outside the US, restaurants), 15% for lodging, cruises and any other cardholder-initiated card-absent purchase, the greater of 15% or $75 for car rental, and, since February 21, 2026, up to 30% for US restaurants, where tips arrive after the authorization. After a partial approval, and inside the EEA, amounts must match exactly. Everything else captures at or below the authorized amount, or authorizes again.

Each is a recorded event on the payment (`authorization_incremented`, `partially_captured`, `remainder_released`) with the amounts it moved, and the capturable amount is derived from them, never stored as a number someone updates.

### Refunds and Disputes Are Their Own Objects

A refund doesn't move a payment to `refunded`. It's a new `refund` object, with its own state machine (refunds can fail too), referencing the payment. Disputes work the same way. The payment keeps derived totals:

```json
{
  "id": "01932c6c-7616-7590-a8db-cb4b0e4d1c8a",
  "status": "settled",
  "amount": 5000,
  "amount_refunded": 1500,
  "currency": "USD"
}
```

Status-on-the-payment works for exactly one full refund. Real payments get two partial refunds, then a dispute, then a dispute reversal. As payment states, that's `partially_refunded_then_disputed`; as objects, it's three rows with their own lifecycles, and the payment's totals are a sum.

### Words That Sound Alike

Five words mean money going back, each a different mechanism with a different owner:

| Term | What happens | Who starts it | Card or bank |
| --- | --- | --- | --- |
| **Void** (authorization reversal) | The hold is released before capture; no money moved | Merchant | Card |
| **Refund** | A new credit back to the payer after the money moved | Merchant | Both |
| **Reversal** (ACH) | The originator corrects its own erroneous entry, for a short list of reasons, within days | Merchant or originator | Bank ([ACH](/books/payments/ach#reversals)) |
| **Return** | The receiving bank sends an entry back, a debit it won't honor or a credit it can't post, with a reason code | Receiving bank (RDFI) | Bank |
| **Chargeback** (dispute) | The cardholder's bank takes the money back and the merchant may contest it | Cardholder, through the issuer | Card ([Disputes](/books/payments/disputes-and-chargebacks)) |

Each is its own object or ledger entry, never an edit to the original payment.

## Append-Only Records

Financial rows are inserted, never updated in place, never deleted.

- **Corrections are reversals.** A wrong fee is fixed by an entry reversing it and another with the right amount. The original stays, so the books show the mistake and the fix, and last month's report can still be reproduced.
- **Status history is a table,** not an overwritten column. The current `status` is a cached projection of the latest transition, never the source of truth.
- **Moving a misapplied payment is a transfer.** Rent posted to the wrong unit, or a payment to the wrong invoice, is corrected by moving money between ledger accounts with a reason, never by editing the payment's account. The payment keeps its original payer of record, because a return, dispute or refund still belongs to the instrument it came from.
- **Refunds go back where the money came from.** A card refund credits the same card, which Visa's rules require "to the extent possible", falling back to another method only when that card is closed or declines the credit; an ACH payment is refunded to the account it was debited from. A refund to a different instrument is a payout, with a payout's checks and fraud risk ([below](#a-refund-can-fail)).
- **No hard deletes.** Retention archives, with an audit trail. (Destroying a card number's encryption key in a [vault](/books/payments/card-vault#storing-the-number) doesn't delete a financial row: the payment and its ledger entries stay.) See [Data Retention & Deletion](/docs/building-blocks/data-retention) for how that coexists with privacy erasure.

The test: for any balance, you can list every row that produced it. If an `UPDATE` ever changed an amount, you can't.

## Double-Entry Ledger

Money movement is a **transaction** of two or more **entries** that sum to zero, per currency. Money is never created or destroyed; it moves between accounts.

| Entry | Account | Amount |
| ----- | ------- | ------ |
| 1 | `customer_receivable` | `-5000` |
| 2 | `merchant_balance` | `+4825` |
| 3 | `processing_costs` | `+110` |
| 4 | `platform_revenue` | `+65` |

Why not one `balance` column per merchant? Because it can be wrong silently. If a bug credits the merchant $48.25 but forgets the fee, a balance column holds the wrong number; in a double-entry ledger the transaction doesn't sum to zero, and the database refuses it. Errors become detectable imbalances instead of balances you have to trust.

- **Entries are written atomically,** and a constraint rejects any transaction that doesn't balance.
- **Account balances are the sum of their entries.** A cached balance is fine for reads, but it's derived and can always be rebuilt.
- **Postings are idempotent.** Each ledger transaction carries the ID of the event that caused it (a capture, a refund) under a unique constraint, so a retried event can't post twice. See [Idempotency](/docs/requests/idempotency).
- **Entries have a lifecycle too.** In Modern Treasury's ledgers, a transaction is **pending** when expected but not certain (a capture awaiting settlement, a payout not yet confirmed) and **posted** when final enough to count; a pending transaction that never happens is archived, not deleted. That split gives a merchant's pending and available balances. The available balance, what can safely be paid out, starts from the posted balance; [Payouts & Settlement](/books/payments/payouts-and-settlement) defines it.
- **Amounts follow [Money & Amounts](/docs/money/amounts):** integer minor units, explicit currency. Signs live here and only here.

### A Chart of Accounts

Every chapter of the payments volume posts to the same accounts, so reports agree:

| Account | Holds |
| --- | --- |
| `customer_receivable` | What payers owe, until a payment settles |
| `merchant_balance` | What the platform owes each merchant, split into pending and available |
| `reserves` | Merchant funds held back against future disputes and refunds |
| `disputes_held` | Amounts withdrawn by an open dispute |
| `dispute_fees`, `refund_fees` | Fees charged to merchants for those events |
| `processing_costs` | What processors and networks charge: interchange, network fees, processor markup |
| `platform_revenue` | What the platform keeps |
| `acquirer_settlement_clearing` | Money in flight between the processor's settlement and the bank account |
| `payouts_in_transit` | Payouts sent and not yet confirmed |
| `unapplied_cash` | Money received from a customer and not yet applied to a charge |

A real platform has more, including one per bank account and per currency ([Treasury & Bank Operations](/books/payments/treasury)), but every entry lands in an account like these, and every report sums the same ones.

### Payments Are Applied, Not Assigned

A payment records money that moved; an **application** records what it paid for. Bill-paying businesses need them apart, because they rarely match one to one: a tenant pays $1,600 against $1,500 rent and a $75 late fee, a customer pays two invoices with one check, a utility customer pays twice by mistake.

- **Applications allocate a payment across charges** by a rule the business sets (oldest first, fees before rent, or whatever the lease or law requires), and each application is a ledger entry against a receivable.
- **What's left over is unapplied cash,** received but not yet matched, distinct from a credit balance the business granted; both are liabilities to the customer, shown as a credit and applied to the next charge or refunded on request. It never quietly becomes revenue.
- **Underpayments leave charges partially paid,** each with its own remaining balance, so late fees and dunning act on what's actually outstanding.
- **Moving a payment changes its application, not the payment,** as above, so the payer of record stays intact for returns and refunds.

## Refunds, Credits and Adjustments

"Give them their money back" can mean several different records. Choosing the wrong one leaves a customer paid twice, revenue overstated or a balance nobody can explain. Decide two things first: did money already move, and does the original charge stand?

| Record | Use it when | What it changes |
| --- | --- | --- |
| **Void** | The payment was authorized and not captured | The hold is released; no money moved |
| **Credit note** | An issued invoice is wrong, or part of it is being given up | What the customer owes, paid or not |
| **Refund** | Money moved and is going back to the payer | Cash, by a new movement in the other direction |
| **Account credit** | You owe the customer, and both agree it stays for later charges | A liability, used up by future invoices |
| **Goodwill credit** | The charge was right, and you're giving something anyway | A discount or a cost, with its own reason and budget |
| **Write-off** | The charge was right and won't be collected | The receivable, as a loss ([Write-Offs](/docs/money/accounting#write-offs)) |

A credit note and a refund are often needed together, and they aren't the same thing. The note says the invoice should have been smaller; the refund moves the cash. In Stripe, issuing a credit note "doesn't automatically refund the customer's payment method", and on a paid invoice you choose a refund, a credit to the customer's balance or a refund made elsewhere ([Stripe: Issue credit notes](https://docs.stripe.com/invoicing/dashboard/credit-notes)). A write-off isn't a courtesy: forgiving a disputed charge as bad debt hides that the charge was wrong.

### What Can Still Be Refunded

The limit is what was captured, minus every refund that succeeded **or is still pending**, minus anything already taken back by a dispute. Two support agents clicking at once, or a retry beside a manual refund, will pass a check made in application code. Lock the payment, then check and insert in the same transaction:

```sql
CREATE TABLE payments (
  id         UUID PRIMARY KEY,
  status     TEXT NOT NULL,
  amount     BIGINT NOT NULL CHECK (amount > 0),
  currency   CHAR(3) NOT NULL
);

CREATE TABLE refunds (
  id              UUID PRIMARY KEY,
  payment_id      UUID NOT NULL REFERENCES payments (id),
  amount          BIGINT NOT NULL CHECK (amount > 0),
  status          TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'succeeded', 'failed', 'cancelled')),
  reason          TEXT NOT NULL,
  requested_by    UUID NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

BEGIN;

SELECT id FROM payments WHERE id = $1 FOR UPDATE;

INSERT INTO refunds (id, payment_id, amount, reason, requested_by, idempotency_key)
SELECT $2, p.id, $3::bigint, $4, $5, $6
FROM payments p
WHERE p.id = $1
  AND p.status IN ('captured', 'settled')
  AND $3::bigint + (
    SELECT COALESCE(SUM(r.amount), 0)
    FROM refunds r
    WHERE r.payment_id = p.id AND r.status IN ('pending', 'succeeded')
  ) <= p.amount;

COMMIT;
```

No row inserted means there isn't enough left, and the caller says so. The lock and the insert are separate statements on purpose: under Postgres's default isolation, the second sees refunds committed while the first was waiting. Call the processor only after the commit, with the same idempotency key.

**Don't refund a payment with an open dispute.** The bank is already returning the money, so answer the dispute or accept it. Stripe blocks the second movement: "While the dispute is open, you can't issue a separate refund for the payment" ([Stripe: How disputes work](https://docs.stripe.com/disputes/how-disputes-work)). Check on your side too, because the same customer may be asking support and the bank on the same day.

### Computing a Partial Refund

Refund lines, not a number someone typed. Each invoice line already stores its share of discounts and tax, so the refund is those stored amounts in reverse, never a recalculation at today's price or tax rate.

An order has a $60.00 item and a $40.00 item, with $10.00 off the order and 8% tax:

| Line | Price | Discount share | Net | Tax at 8% | Paid |
| --- | --- | --- | --- | --- | --- |
| Item A | $60.00 | -$6.00 | $54.00 | $4.32 | $58.32 |
| Item B | $40.00 | -$4.00 | $36.00 | $2.88 | $38.88 |
| **Total** | **$100.00** | **-$10.00** | **$90.00** | **$7.20** | **$97.20** |

Returning item B refunds $38.88. Refunding its $40.00 list price gives back a discount the customer already had, and leaving out the $2.88 keeps tax on a sale that no longer exists.

- **The last refund takes the remainder.** When one line is refunded in pieces, rounding each piece can leave a cent over or short. Round the first ones, and make the final refund whatever is left of the line ([Money & Amounts](/docs/money/amounts)).
- **Decide whether a discount survives.** If "spend $100, save $10" falls to $60 after a return, either the discount stays or it's taken back. My default is to let it stay, because clawing it back costs more goodwill than it saves. Whichever you choose, write it in the terms before the sale.
- **Fees are a separate decision.** Shipping, service and processing fees each need a rule for full and partial refunds. A surcharge goes back in proportion with the payment ([Surcharging & Fees](/books/payments/surcharging-and-fees#what-this-means-for-the-system-you-build)). Your own cost may not come back: Stripe's "processing fees from the original transaction aren't returned" ([Stripe: Refund and cancel payments](https://docs.stripe.com/refunds)).

### A Refund Can Fail

A refund is `pending` until the rail confirms it, and some never arrive. A closed bank account can send the money back to you, which Stripe says can take up to 30 days. A processor balance too low to cover a refund leaves a card refund pending at Stripe, and it fails after 45 days ([Stripe: Refund and cancel payments](https://docs.stripe.com/refunds)).

- **Tell the customer it was sent, not that it arrived,** with the amount, the method and when to expect it.
- **A failed refund is still owed.** Reverse its ledger entries, put the amount back on the customer's account as a liability, and open a task to pay it another way. If nobody collects it, it can become [unclaimed property](/docs/money/unclaimed-property).
- **Sending it elsewhere is a payout.** Verify who you're paying first: "my card is closed, send it to this account" is also how refund fraud sounds ([Abuse & Account Takeover](/docs/building-blocks/abuse-and-account-takeover)).

### Undo What the Payment Caused

A charge sets off other work, and a refund that returns only the cash leaves the rest standing. Go through each with the payment's ID as the key, so a repeated event can't undo it twice:

- **Access.** Full refunds usually end it; partial ones usually don't ([Entitlements & Plan Limits](/docs/building-blocks/entitlements)).
- **Other people's shares.** Commissions, seller payouts and partner fees are recovered by their own entries ([Clawbacks and Chargeback Recovery](/docs/money/commissions-and-revenue-share#clawbacks-and-chargeback-recovery)).
- **Tax and revenue.** Both are reversed in the period the refund happens, not by reopening the original month ([Closed Periods Stay Closed](/docs/money/accounting#closed-periods-stay-closed)).
- **Points, credits and stock.** Earned points come off and spent credits go back to the balance they came from. Stock returns only when the goods do.

Publish refunds as [events](/docs/architecture/events) and let each owner reverse its own work. One refund function that knows about every downstream system will miss the next one added.

### Who May Give Money Back

Refunds and credits are the easiest way for an employee, or someone holding an employee's session, to take money. Every one needs:

- **A reason from a fixed list,** plus a note. Reasons separate "our mistake" from "customer changed their mind" from "goodwill", which have different fixes and different budgets.
- **A limit per role,** by amount and by total per day, with a second person above it ([Approvals, and Nobody Approves Their Own](/docs/security/support-access#approvals-and-nobody-approves-their-own)).
- **The same rules for credits.** An account credit spends like cash, so a screen that requires approval for a $200 refund and none for a $200 credit has no limit at all.

Report refunds by reason, product and who issued them. A rising reason is a product defect; a rising name is a conversation.

## Reconciliation

Every external system is wrong sometimes, including yours: processors drop transactions from settlement files, banks post late, your code has bugs. Compare the ledger with processor files and bank statements every day, over a data path the payment code doesn't share. A mismatch becomes a tracked break with an owner, resolved by a correcting entry. Matching, tolerances, timing differences and working breaks are in [Reconciliation](/docs/money/reconciliation); running it as a provider is in [Ledger & Reconciliation at Provider Scale](/books/payments/ledger-and-reconciliation).

## Timestamps

Each transition records when it happened at the source (`authorized_at`, from the processor) and when it was recorded (`created_at`), both in UTC per [Time & Date Formats](/docs/fundamentals/time). They often differ: a webhook arrives late, or a settlement file covers yesterday. Reconciliation matches on source time; debugging needs both.

## References

**Reference**

- [PostgreSQL: Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html), guarding transitions and balanced entries
- [Wikipedia: Double-entry bookkeeping](https://en.wikipedia.org/wiki/Double-entry_bookkeeping), the accounting model
- [Visa Core Rules and Visa Product and Service Rules](https://usa.visa.com/content/dam/VCOM/download/about-visa/visa-rules-public.pdf), credit refunds to the same payment credential as the original transaction (1.5.4.14)
- [Visa Core Rules and Visa Product and Service Rules](https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf), estimated and incremental authorizations (5.7.2), reversals (5.7.3.6), multiple clearing (5.7.3.2) and clearing tolerances (7.5.6)

**In practice**

- [Stripe: Place a hold on a payment method](https://docs.stripe.com/payments/place-a-hold-on-a-payment-method), authorization validity windows
- [Stripe: How Payment Intents and Setup Intents work](https://docs.stripe.com/payments/paymentintents/lifecycle), an explicit payment state machine
- [Modern Treasury: Accounting for Developers](https://www.moderntreasury.com/journal/accounting-for-developers-part-i), ledgers, accounts and entries for engineers
- [Martin Fowler: Accounting Narrative](https://martinfowler.com/eaaDev/AccountingNarrative.html), corrections as reversing entries
- [Modern Treasury: Transaction status and balances](https://docs.moderntreasury.com/ledgers/docs/transaction-status-and-balances), pending, posted and archived transactions, and posted, pending and available balances
- [Stripe: Incremental authorization](https://docs.stripe.com/payments/incremental-authorization), [Multicapture](https://docs.stripe.com/payments/multicapture) and [Overcapture](https://docs.stripe.com/payments/overcapture), the network variations as a provider exposes them
- [Stripe: Refund and cancel payments](https://docs.stripe.com/refunds), pending and failed refunds, fees kept, refunds only to the original method
- [Stripe: Issue credit notes](https://docs.stripe.com/invoicing/dashboard/credit-notes), credit notes against open and paid invoices, and how discounts spread over lines
- [Stripe: How disputes work](https://docs.stripe.com/disputes/how-disputes-work), no separate refund while a dispute is open
- [Stripe: Customer cash balance reconciliation](https://docs.stripe.com/payments/customer-balance/reconciliation), matching received funds to invoices and holding what doesn't match
