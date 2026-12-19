+++
title = "Price Lists & Quotes"
description = "Choosing the right price for a customer, quantity and date, stacking discounts, explaining the result, and holding a quoted price through to the invoice."
category = "Money"
order = 1907
tags = ["pricing", "price-lists", "discounts", "quotes", "margin", "data-model"]
+++

A customer orders 120 units. The public list says $10.00, their contract says $9.20, a volume break says $9.00 from 100 units, and a sale started this morning. Someone has to decide which of those is the price, and three weeks later someone else has to show that the invoice matches it. This page covers both: selecting and computing a price for goods or services, and keeping the number the customer agreed to intact from quote to invoice.

Neighboring pages own the rest. How an amount is stored is [Money & Amounts](/docs/money/amounts). Recurring plans, proration and coupon durations are [Subscriptions](/docs/money/subscriptions), metered quantities are [Usage-Based Billing](/docs/money/usage-based-billing), and what a plan lets a customer do is [Entitlements & Plan Limits](/docs/building-blocks/entitlements). Tax comes after the price, in [Sales Tax & VAT](/docs/money/sales-tax). Which fees an advertised price must include is [Fees, Prices & Dark Patterns](/docs/compliance/fees-and-pricing-disclosure).

## A Price Is an Answer, Not a Column

`products.price` works until the second customer negotiates. After that, a price is a function:

**price = f(item, customer, quantity, date, place, channel)**

The currency is part of the request too. Write one resolver with that signature and have every surface that offers a price call it: product page, cart, sales tool, API. Two implementations will eventually disagree, and the customer will be the one who notices.

The date is a parameter, never a hidden `NOW()`. Decide per document type which date it is, because products differ: Business Central prices invoices and credit memos by posting date and every other document by order date ([Microsoft: Best price calculation](https://learn.microsoft.com/en-us/dynamics365/business-central/sales-how-record-sales-price-discount-payment-agreements#best-price-calculation)). My default is the date the customer committed: the order date, or the quote's pricing date if there was a quote.

"No price" is a valid answer. Return it as an explicit result ("not sold to this customer", "ask for a quote"), never as zero.

## Lists, Contracts and Calculated Prices

Prices come from a few kinds of source, and most businesses end up with all of them:

| Source | What it holds | Who gets it |
| --- | --- | --- |
| **Base list** | The standard price of everything sold | Anyone with nothing better |
| **Segment list** | Prices for a group: wholesale, members, a region, a channel | Customers in the segment |
| **Sale list** | Temporary prices with a start and an end | Anyone, or a segment |
| **Contract list** | Prices negotiated with one customer, for a term | That customer |
| **Rate table** | A price looked up by attributes: weight and distance, size band, hours | Whoever the table is assigned to |
| **Calculation** | Cost plus a markup or margin, or another list plus a percentage | Whoever the rule is assigned to |

Keep the list and its assignment apart. A list says what things cost; an assignment says who gets it, where and when. Moving a customer to another list is then one row, and two customers can share a list without copying it.

A derived list ("wholesale is list less 30%") stores its parent and its rule, plus fixed prices for the exceptions. I'd compute derived prices into stored rows when the parent changes, so every reader sees the same rounded number and the change can be reviewed before it goes live.

### Quantity Breaks: Volume or Graduated

A tier table doesn't have one meaning. Take this one, for 1 to 99 units at $10.00, 100 to 499 at $9.00 and 500 or more at $8.00:

| Quantity | Volume: every unit at the tier reached | Graduated: each tier's units at its own rate |
| ---: | ---: | ---: |
| 99 | 99 × $10.00 = $990.00 | 99 × $10.00 = $990.00 |
| 100 | 100 × $9.00 = $900.00 | $990.00 + 1 × $9.00 = $999.00 |
| 120 | 120 × $9.00 = $1,080.00 | $990.00 + 21 × $9.00 = $1,179.00 |
| 600 | 600 × $8.00 = $4,800.00 | $990.00 + 400 × $9.00 + 101 × $8.00 = $5,398.00 |

The same table differs by $598.00 at 600 units, so store the mode on the list and print it on the quote. The vocabulary varies: Stripe says volume and graduated ([Stripe: Tiered pricing](https://docs.stripe.com/subscriptions/pricing-models/tiered-pricing)), and Salesforce CPQ says range and slab ([Trailhead: Volume-based discounts](https://trailhead.salesforce.com/content/learn/modules/discounting-tools-in-salesforce-cpq/override-volume-based-discounts)).

Volume tiers have a cliff. Here 91 units cost $910.00 and 100 cost $900.00, so anyone ordering 91 to 99 should order 100. That's fine for goods, where it nudges the order up and a salesperson can point it out. It's wrong for metered usage, which nobody chooses in round numbers. My default is volume for goods on an order and graduated for usage; [Rating](/docs/money/usage-based-billing#rating) has the code for both.

Also decide what quantity counts: the line, all lines of the item on the order, a family of items, or the year to date. commercetools, for one, applies tiers per line item, so splitting a line can lose the break ([commercetools: Pricing and discounts](https://docs.commercetools.com/api/pricing-and-discounts-overview)).

### Surcharges and Minimums

Rush fees, small-order fees, fuel and after-hours rates are lines of their own, each with a code, a trigger and the evidence that it applied. Folding them into the unit price makes the list price untrue and the charge impossible to dispute or waive. A minimum works the same way: if the work comes to $62.00 and the minimum is $95.00, show $62.00 and a $33.00 minimum-charge adjustment. State whether the minimum is tested before or after discounts.

## When Several Prices Match

Two rules dominate, and they disagree:

- **Most specific wins.** commercetools steps from customer group, channel and country together down to none of them, and stops at the first match ([commercetools](https://docs.commercetools.com/api/pricing-and-discounts-overview)).
- **Lowest wins.** Business Central defines the best price as "the lowest price with the highest line discount allowed on a given date" ([Microsoft](https://learn.microsoft.com/en-us/dynamics365/business-central/sales-how-record-sales-price-discount-payment-agreements#best-price-calculation)).

Shopify's B2B markets combine them: the more specific catalog takes precedence, and between equally specific ones the lower price applies ([Shopify: B2B catalogs with markets](https://help.shopify.com/en/manual/b2b/markets/catalogs)). I'd do the same. My rule, in the order it's applied:

1. **An accepted quote** that covers the item and quantity.
2. **The customer's contract price**, even when a public price is lower, unless the contract promises the better of the two.
3. **The lowest** of the segment, sale and base prices.
4. **A tie** goes to the lowest list ID. The customer pays the same either way, but the record of which list priced the line stays stable.

Contract-first is the contestable part. A contract usually trades something (a commitment, a fixed term, protection from increases) for its price, and quietly switching to whatever is cheapest today leaves both sides unsure what they agreed. But a contract customer who finds a lower public price will call, so report every contract price above the public one to the account's owner.

Whatever you choose, write it down where sales can read it, implement it once, and store which list won. A tie left to the query plan is a bug that appears only in production. The general treatment is [When Rules Overlap](/docs/building-blocks/rules-as-data#when-rules-overlap).

## Effective Dates and Scheduled Changes

Every price row carries the period it's good for, and a price change is a new row with a future start, not a job that edits a column at midnight ([Scheduling Future Changes](/docs/database/temporal-data#scheduling-future-changes)). Three details are specific to prices:

- **Name the time zone.** "Effective January 1" needs a place: the seller's, the store's or the customer's. Pick one per list.
- **Publish a list as a unit.** Draft the whole list, review it, then activate it. Business Central leaves draft lists out of price calculation and warns on activation about two lines with the same settings and different prices ([Microsoft](https://learn.microsoft.com/en-us/dynamics365/business-central/sales-how-record-sales-price-discount-payment-agreements)), which is the right time to catch a conflict.
- **Say who the change reaches.** New orders only, open quotes, existing contracts at renewal: that's a property of the change, decided before it's announced. Existing subscribers may be owed notice ([The Law of Automatic Renewal](/docs/money/subscriptions#the-law-of-automatic-renewal)).

## Discounts

A discount is a separate adjustment against an unchanged price, so the customer sees what came off and the business can count what it gave away. Four things need deciding.

### Stacking Order

Take a $200.00 line, a 10% discount and a $30.00 discount:

| Order | Calculation | Total |
| --- | --- | ---: |
| Percentage first | $200.00 − $20.00 = $180.00, then − $30.00 | $150.00 |
| Fixed amount first | $200.00 − $30.00 = $170.00, then − $17.00 | $153.00 |

Two percentages have the same problem in another form. 10% and 5% come to 15% off if they're added ($170.00) and 14.5% if each applies to what's left ($171.00). Neither is more correct, so declare it.

My default sequence: selected price, then line discounts, then order discounts on the reduced subtotal, then shipping discounts, then tax. Within a step, percentages go before fixed amounts, and each percentage applies to the running amount. Each discount also declares whether it combines with others, and the safe default is that it doesn't. Fixed stages and declared stacking are covered in [Stages and Ordered Rules](/docs/building-blocks/rules-as-data#stages-and-ordered-rules).

### Caps and Floors

- **A cap** limits one discount ("20% off, up to $50.00") or the whole stack.
- **A floor** is the lowest price an item may reach after everything: a fixed amount, a percentage of list, or cost plus a minimum margin. Check it last, in code, where no rule can override it ([Final Checks](/docs/building-blocks/rules-as-data#final-checks)).
- **Zero is always a floor.** A $30.00 discount on a $20.00 line takes $20.00, and you decide whether the other $10.00 is lost or moves to the next line.

A floor built on cost needs the cost at pricing time. Keep cost, margin and the floor itself out of any response a customer's browser receives.

### Authority Limits

A person who can discount needs a limit: 10% for a rep, 20% for a manager, anything past the floor for finance. Measure it on the whole quote as well as on each line, or a large discount gets hidden in the freight. Salesforce's approval variables exist for that check, aggregating data from the quote's lines for the approval condition ([Trailhead: Approval rules](https://trailhead.salesforce.com/content/learn/modules/advanced-approvals-for-admins/manage-approval-logic-with-approval-rules-conditions-and-variables)).

An approval covers one exact offer. Bind it to a hash of the quote's contents, and any later edit voids it. Require a reason from a short list (competitor match, volume commitment, service recovery), and don't let people approve their own requests ([Human Steps](/docs/building-blocks/workflows#human-steps)). If the same exception is approved every week, the price list is wrong; change that instead.

### Allocating an Order Discount

A discount on the whole order has to be divided among its lines, because tax, partial refunds and margin reports all work per line. Divide in proportion to each line's amount, round down, then hand the leftover cents to the lines with the largest remainders.

$10.00 off lines of $19.99, $19.99 and $9.99 gives exact shares of 400.04, 400.04 and 199.92 cents. Rounded down they add up to 999, and the missing cent goes to the third line: $4.00, $4.00 and $2.00.

```go tab="Go"
// Allocate splits total across weights in proportion, in minor units. The
// parts always sum to total; leftover units go to the largest remainders,
// and to the earlier line on a tie. Inputs are non-negative, and
// total * weight must fit in an int64.
func Allocate(total int64, weights []int64) ([]int64, error) {
	var sum int64
	for _, w := range weights {
		sum += w
	}
	if sum == 0 {
		return nil, errors.New("nothing to allocate against")
	}
	parts := make([]int64, len(weights))
	order := make([]int, len(weights))
	left := total
	for i, w := range weights {
		parts[i] = total * w / sum
		left -= parts[i]
		order[i] = i
	}
	sort.SliceStable(order, func(a, b int) bool {
		return total*weights[order[a]]%sum > total*weights[order[b]]%sum
	})
	for _, i := range order[:left] {
		parts[i]++
	}
	return parts, nil
}
```

```rust tab="Rust"
use std::cmp::Reverse;

/// Splits `total` across `weights` in proportion, in minor units. The parts
/// always sum to `total`; leftover units go to the largest remainders, and to
/// the earlier line on a tie. `None` when there is nothing to allocate
/// against. `total * weight` must fit in a u64.
pub fn allocate(total: u64, weights: &[u64]) -> Option<Vec<u64>> {
    let sum: u64 = weights.iter().sum();
    if sum == 0 {
        return None;
    }
    let mut parts: Vec<u64> = weights.iter().map(|w| total * w / sum).collect();
    let left = total - parts.iter().sum::<u64>();
    let mut order: Vec<usize> = (0..weights.len()).collect();
    order.sort_by_key(|&i| Reverse(total * weights[i] % sum)); // stable
    for &i in order.iter().take(left as usize) {
        parts[i] += 1;
    }
    Some(parts)
}
```

Store the allocations. A refund for one returned line reverses that line's stored share rather than recomputing the promotion.

## Rounding

[Money & Amounts](/docs/money/amounts#rounding) says to round once, at a defined point. For prices, the question is which point. 33% off $9.99 is $6.6933 a unit. For twelve:

- **Round the line:** 12 × $6.6933 = $80.3196, so $80.32.
- **Round the unit:** 12 × $6.69 = $80.28.

My rule: if the customer sees a unit price, round the unit price and multiply, because they will check the multiplication. If the unit price is too small to show in whole cents (screws, API calls), quote it per hundred or per thousand and round the line.

Pricing policies that round to a pleasant number ($149.00, or anything ending in .99) are a separate, recorded step. They change the price, so they run before discounts and floors, not after.

## Cost, Margin and Markup

Markup is profit as a share of cost. Margin is profit as a share of price. Apply a margin target as a markup and every price comes out too low. For an item that costs $60.00:

| | Formula | Price | Profit | Margin | Markup |
| --- | --- | ---: | ---: | ---: | ---: |
| **40% markup** | cost × (1 + 0.40) | $84.00 | $24.00 | 28.6% | 40% |
| **40% margin** | cost ÷ (1 − 0.40) | $100.00 | $40.00 | 40% | 66.7% |

Name the field `markup_bps` or `margin_bps`, never `profit_percent`, and show both numbers on the screen where someone types either.

Discounts come straight out of profit. Taking 10% off that $100.00 price leaves $90.00 and $30.00 of profit, so the discount cost 25% of the margin. Show reps that figure next to the percentage they're about to give.

Record the cost used at pricing time with the line. Cost moves, and a margin report built on today's cost misstates every old sale. If supplier feeds update cost automatically, send any change past a set percentage to a person before it reaches prices: one bad file can reprice a catalog.

## Explain Every Price

Store how each line's price was reached, not only where it ended:

```json
{
  "item": "valve-20mm",
  "quantity": 120,
  "currency": "USD",
  "priced_at": "2026-12-18T15:04:05Z",
  "steps": [
    { "step": "list",      "unit_amount": 1000, "source": "base-2026", "selected": false },
    { "step": "contract",  "unit_amount": 920,  "source": "acme-2026", "selected": true },
    { "step": "line",      "amount": 110400 },
    { "step": "discount",  "amount": -5520, "source": "rep", "percent_bps": 500,
      "reason": "volume_commitment" },
    { "step": "net",       "amount": 104880 }
  ]
}
```

The losing candidates matter too: "why didn't I get the sale price?" is answered by the row that shows it was considered. With this record, support answers a pricing question by reading, finance can total concessions by reason, and a test can compare two versions of the rules step by step. Show customers a version without cost, floors or internal notes. The wider pattern is [Record Which Rule Decided](/docs/building-blocks/rules-as-data#record-which-rule-decided).

## A Quote Is a Versioned Document

A quote is an offer with a number, a scope and an end date. It should state:

- **What's included,** line by line, in words the customer would use.
- **What's excluded and assumed:** access, site conditions, quantities, who supplies what. An assumption that proves false is the basis for a change order, but only if it was written down.
- **The price,** with discounts shown, and whether tax and shipping are included, estimated or still to come ([Tax Is a Quote Until the Invoice Finalizes](/docs/money/sales-tax#tax-is-a-quote-until-the-invoice-finalizes)).
- **Whether the total is fixed or an estimate.** An estimate needs a rule for going over it: a cap, or a call before passing a stated amount.
- **When it expires,** with a time zone.

Once sent, a version never changes. A revision is a new version that supersedes the last, and only one version can be open at a time. Stripe's quotes work this way: finalizing a revision cancels the open version, and the number carries a revision suffix ([Stripe: Renegotiate a quote](https://docs.stripe.com/quotes/clone)).

| State | Meaning | Moves to |
| --- | --- | --- |
| `draft` | Being written; lines and prices can change | `pending_approval`, `sent` |
| `pending_approval` | Past someone's authority limit | `draft`, `sent` |
| `sent` | Frozen and open for acceptance | `accepted`, `declined`, `expired`, `superseded`, `withdrawn` |
| `accepted` | The customer agreed to this exact version | Final; creates the order |
| `declined`, `expired`, `superseded`, `withdrawn` | No longer open | Final; a new version starts as a draft |

Keep the sent PDF or page exactly as sent ([What Was Sent Is What You Keep](/docs/building-blocks/generated-documents#what-was-sent-is-what-you-keep)), and keep declined options, which explain both the sale and the follow-up.

### Expiry

Every quote expires, because costs move and an open price is a free option for the buyer. Adobe Commerce's documented default is 30 days from the request, and a blank date there means the quote never expires ([Adobe: Negotiate a quote](https://experienceleague.adobe.com/en/docs/commerce-admin/b2b/quotes/quote-price-negotiation)). I'd make the date required. Thirty days is a fair start, shorter when your own supplier's price is shorter.

Check expiry when the customer accepts, not with a nightly job. If they're a day late, issue a new version, at the same price if it still holds.

In US law, "valid for 30 days" can be a promise you can't take back. Under [UCC 2-205](https://www.law.cornell.edu/ucc/2/2-205), a merchant's signed written offer to buy or sell goods that says it will be held open can't be revoked during that time, up to a limit of three months, even if the customer paid nothing for the promise. So let people withdraw a quote in the software, but have the business decide when they may. I'm not a lawyer; have counsel review your quote terms, what counts as acceptance, and the rules wherever else you sell.

### Acceptance

Acceptance names one version and its content hash, records who accepted and how, and fails if the version has expired or been superseded. A click can be enough evidence for most orders; [Electronic Signatures](/docs/compliance/electronic-signatures) covers when it is and what to keep. Make acceptance and order creation one transaction, so a retried click can't produce two orders.

## From Quote to Invoice, the Number Holds

Each document copies prices from the one before it. Nothing downstream calls the resolver again.

| Stage | Where the price comes from | If the list changes now |
| --- | --- | --- |
| **Cart** | The resolver, on each change and at checkout | Apply a decrease. Show an increase and ask the customer to accept it before paying |
| **Quote** | Frozen when sent | Nothing until it expires |
| **Order** | Copied from the accepted quote or confirmed checkout | Nothing, including for backorders and split shipments |
| **Invoice** | Copied from the order, times the quantity delivered | Nothing |
| **Credit note** | Copied from the invoice line | Nothing |
| **Reorder or renewal** | The resolver, at the new date | The new price applies, after any notice owed |

Copy the amounts, not just a reference to the price row ([Snapshots](/docs/database/temporal-data#snapshots)). At checkout, the client sends back the total it displayed. If the server's total differs, return the new one for confirmation; never charge a number the customer hasn't seen.

Then check the chain. A daily query that compares invoice lines with the order and quote lines they came from finds manual edits and integration bugs before the customer does. It's the same discipline as [Reconciliation](/docs/money/reconciliation).

### When the Price Was Wrong

A misplaced decimal will get published one day. Decide the policy while nobody is upset:

- **Before acceptance,** correct the price and tell anyone who has it in a cart or on an open quote.
- **After acceptance, an ordinary mistake is yours.** Honor it and fix the list. Set an amount below which nobody needs to ask.
- **After acceptance, an obvious and expensive one** (a $2,000 machine at $20) goes to a named person the same day, before anything ships. Offer a cancellation with a full refund or the correct price, and let the customer choose. Whether you may refuse depends on the contract and the jurisdiction, so that call involves counsel.
- **Never charge more than was agreed** and explain it afterward.

Cheaper still is refusing to publish the mistake: hold any change beyond a set percentage, any price below cost, and any zero for a second person.

### Change Orders

When the scope changes after acceptance, amend; don't edit. A change order is its own small quote that references the accepted version, with the lines added and removed, the reason, the effect on price and schedule, and its own acceptance. The current agreement is the original plus its accepted change orders, so anyone can explain how $18,000 became $21,400.

State in the original how changes will be priced: at the quote's rates, or at list on the day. And get acceptance before the work, when the customer still has a choice. For goods in the US, a modification needs no new consideration to bind, but if the signed agreement says it can be changed only by a signed writing, that generally governs ([UCC 2-209](https://www.law.cornell.edu/ucc/2/2-209)). A verbal "go ahead" is weak ground.

## A Small Data Model

Lists hold prices, assignments say who gets them, and `rank` carries the precedence rule: 10 for contracts, 20 for everything that competes on price. This schema uses volume breaks; graduated tiers need the bands summed in code, and then lists are compared on the line total rather than the unit price.

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE price_lists (
  id         UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id  UUID NOT NULL,
  name       TEXT NOT NULL,
  kind       TEXT NOT NULL CHECK (kind IN ('contract', 'segment', 'sale', 'base')),
  rank       SMALLINT GENERATED ALWAYS AS (CASE kind WHEN 'contract' THEN 10 ELSE 20 END) STORED,
  currency   CHAR(3) NOT NULL,
  status     TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired')),
  UNIQUE (tenant_id, name)
);

CREATE TABLE price_list_entries (
  id            UUID PRIMARY KEY DEFAULT uuidv7(),
  price_list_id UUID NOT NULL REFERENCES price_lists (id),
  item_id       UUID NOT NULL REFERENCES items (id),
  min_quantity  NUMERIC(12, 3) NOT NULL DEFAULT 1 CHECK (min_quantity > 0),
  unit_amount   BIGINT NOT NULL CHECK (unit_amount >= 0),  -- minor units, list's currency
  valid_during  TSTZRANGE NOT NULL,
  UNIQUE (price_list_id, item_id, min_quantity, valid_during WITHOUT OVERLAPS)
);

CREATE TABLE price_list_assignments (     -- NULL means "any"
  id            UUID PRIMARY KEY DEFAULT uuidv7(),
  price_list_id UUID NOT NULL REFERENCES price_lists (id),
  customer_id   UUID REFERENCES customers (id),
  segment_id    UUID REFERENCES customer_segments (id),
  channel       TEXT,
  region        TEXT,
  valid_during  TSTZRANGE NOT NULL,
  CHECK (num_nonnulls(customer_id, segment_id) <= 1)
);

CREATE TABLE quotes (
  id          UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id   UUID NOT NULL,
  customer_id UUID NOT NULL REFERENCES customers (id),
  number      TEXT NOT NULL,
  UNIQUE (tenant_id, number)
);

CREATE TABLE quote_versions (
  id            UUID PRIMARY KEY DEFAULT uuidv7(),
  quote_id      UUID NOT NULL REFERENCES quotes (id),
  version       INTEGER NOT NULL,
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending_approval',
                  'sent', 'accepted', 'declined', 'expired', 'superseded', 'withdrawn')),
  currency      CHAR(3) NOT NULL,
  priced_at     TIMESTAMPTZ NOT NULL,     -- the date the resolver was given
  expires_at    TIMESTAMPTZ,
  scope         TEXT NOT NULL,            -- included, excluded, assumed
  total_amount  BIGINT NOT NULL,
  content_hash  BYTEA,                    -- of everything the customer sees
  accepted_at   TIMESTAMPTZ,
  accepted_by   TEXT,
  UNIQUE (quote_id, version),
  CHECK (status IN ('draft', 'pending_approval')
         OR (expires_at IS NOT NULL AND content_hash IS NOT NULL)),
  CHECK ((status = 'accepted') = (accepted_at IS NOT NULL AND accepted_by IS NOT NULL))
);

-- One open version and one accepted version per quote.
CREATE UNIQUE INDEX quote_versions_one_sent ON quote_versions (quote_id) WHERE status = 'sent';
CREATE UNIQUE INDEX quote_versions_one_accepted ON quote_versions (quote_id) WHERE status = 'accepted';

CREATE TABLE quote_lines (
  quote_version_id UUID NOT NULL REFERENCES quote_versions (id),
  position         INTEGER NOT NULL,
  item_id          UUID REFERENCES items (id),
  description      TEXT NOT NULL,         -- copied, as shown to the customer
  quantity         NUMERIC(12, 3) NOT NULL CHECK (quantity > 0),
  unit_amount      BIGINT NOT NULL,       -- copied, before discounts
  discount_amount  BIGINT NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  net_amount       BIGINT NOT NULL CHECK (net_amount >= 0),
  price_entry_id   UUID REFERENCES price_list_entries (id),
  unit_cost_amount BIGINT,                -- internal
  steps            JSONB NOT NULL,        -- the explanation above
  PRIMARY KEY (quote_version_id, position)
);
```

The lookup takes the best break each list offers at this quantity, then applies the precedence rule:

```sql
-- $1 tenant, $2 currency, $3 item, $4 quantity, $5 pricing date,
-- $6 customer, $7 the customer's segments, $8 channel, $9 region
WITH candidates AS (
  SELECT DISTINCT ON (l.id)
         l.id AS price_list_id, l.kind, l.rank, e.id AS price_entry_id,
         e.min_quantity, e.unit_amount
  FROM price_lists l
  JOIN price_list_assignments a ON a.price_list_id = l.id
  JOIN price_list_entries e ON e.price_list_id = l.id
  WHERE l.tenant_id = $1
    AND l.currency = $2
    AND l.status = 'active'
    AND e.item_id = $3
    AND e.min_quantity <= $4::numeric
    AND e.valid_during @> $5::timestamptz
    AND a.valid_during @> $5::timestamptz
    AND (a.customer_id IS NULL OR a.customer_id = $6)
    AND (a.segment_id IS NULL OR a.segment_id = ANY ($7::uuid[]))
    AND (a.channel IS NULL OR a.channel = $8)
    AND (a.region IS NULL OR a.region = $9)
  ORDER BY l.id, e.min_quantity DESC
)
SELECT price_list_id, kind, price_entry_id, min_quantity, unit_amount,
       row_number() OVER (ORDER BY rank, unit_amount, price_list_id) = 1 AS selected
FROM candidates
ORDER BY rank, unit_amount, price_list_id;
```

It returns every candidate with the winner marked, so the explanation can be stored from the same result. No rows means no price. An accepted quote never gets this far: its order copies the quote's lines.

Acceptance is one conditional update, in the transaction that creates the order. If it returns nothing, the version changed, expired or was already accepted, and the customer sees the current one:

```sql
UPDATE quote_versions
SET status = 'accepted', accepted_at = now(), accepted_by = $3
WHERE id = $1
  AND content_hash = $2
  AND status = 'sent'
  AND expires_at > now()
RETURNING id, quote_id, total_amount, currency;
```

A handful of customers and one list don't need all of this. Start with `price_list_entries`, effective dates and copied amounts on the order. Those are the parts you can't add later, because the history won't exist.

## Test a Price Change Against History

Pricing changes are easy to review and hard to predict. Before a new list or rule goes live, replay real orders through it:

1. **Reprice a recent period with the current rules.** The results should match what was charged. If they don't, fix the replay (or the bug it found) first, because the comparison means nothing until they do.
2. **Reprice the same orders with the proposed rules,** as of the date the change takes effect.
3. **Read the differences:** total change, the largest increases and decreases by customer and by item, lines now below their floor, and lines with no price at all.
4. **Have the owner approve the report,** not the rule. "412 customers pay more, the largest by 18%" gets a better decision than a diff of tier tables.

A replay assumes customers would have bought the same things, so it shows exposure, not a revenue forecast.

Keep a permanent set of cases as well: one unit below, at and above every break; the instant before and after each effective date; a tie; a contract above the public price; discounts that hit the floor; a customer with no price. [Testing Rules](/docs/building-blocks/rules-as-data#testing-rules) covers running them in CI.

## Checklist

- **One resolver** takes item, customer, quantity, date, place, channel and currency, and every surface calls it.
- **Lists and assignments are separate,** every row has an effective period, and a change is a new row.
- **Tier mode is stored and printed:** volume or graduated, and which quantity counts.
- **The precedence rule is written down,** ends in a deterministic tie-break, and records the list that won.
- **Discounts run in one fixed sequence,** with combination rules, caps, and a floor checked last in code.
- **Authority limits apply to the quote and the line,** and an approval covers one exact version.
- **Order discounts are allocated to lines,** sum exactly, and are stored for refunds.
- **Rounding happens at the price the customer sees,** and the document multiplies out.
- **Markup and margin are named fields,** with cost recorded at pricing time and never sent to customers.
- **Every line stores its steps,** including the candidates that lost.
- **Sent quotes are frozen,** versioned and dated, with scope, assumptions and a required expiry.
- **Acceptance names a version and its hash,** and creates the order once.
- **Orders, invoices and credit notes copy amounts** and never call the resolver.
- **Changes after acceptance are change orders,** accepted before the work.
- **Price changes are replayed against real orders** and approved from the report.

## References

**Law**

- [UCC 2-205: Firm Offers](https://www.law.cornell.edu/ucc/2/2-205), when a merchant's signed offer can't be revoked, and the three-month limit
- [UCC 2-209: Modification, Rescission and Waiver](https://www.law.cornell.edu/ucc/2/2-209), modifications without consideration and signed-writing clauses

**Reference**

- [PostgreSQL: CREATE TABLE](https://www.postgresql.org/docs/current/sql-createtable.html), `WITHOUT OVERLAPS` in a unique constraint

**In practice**

- [Adobe Commerce: Negotiate a quote](https://experienceleague.adobe.com/en/docs/commerce-admin/b2b/quotes/quote-price-negotiation), the 30-day default expiration and quotes with no date
- [commercetools: Pricing and discounts overview](https://docs.commercetools.com/api/pricing-and-discounts-overview), price selection by scope, and tiers applied per line item
- [Microsoft: Record special sales prices and discounts](https://learn.microsoft.com/en-us/dynamics365/business-central/sales-how-record-sales-price-discount-payment-agreements), best price calculation, pricing dates, draft lists and duplicate checks in Business Central
- [Salesforce Trailhead: Approval rules, conditions and variables](https://trailhead.salesforce.com/content/learn/modules/advanced-approvals-for-admins/manage-approval-logic-with-approval-rules-conditions-and-variables), approval conditions on data aggregated from lines
- [Salesforce Trailhead: Override volume-based discounts](https://trailhead.salesforce.com/content/learn/modules/discounting-tools-in-salesforce-cpq/override-volume-based-discounts), range and slab schedules worked for the same quantity
- [Shopify: B2B catalogs with markets](https://help.shopify.com/en/manual/b2b/markets/catalogs), specificity first, then the lower price
- [Stripe: Renegotiate a quote](https://docs.stripe.com/quotes/clone), revisions, one open version and automatic cancellation
- [Stripe: Tiered pricing](https://docs.stripe.com/subscriptions/pricing-models/tiered-pricing), volume and graduated tiers on one table
