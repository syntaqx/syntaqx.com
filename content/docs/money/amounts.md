+++
title = "Money & Amounts"
description = "How monetary amounts are represented: integer minor units, an explicit ISO 4217 currency on every amount, and rounding rules that never lose a cent."
category = "Money"
order = 1901
tags = ["payments", "money", "currency", "standards"]
aliases = ["payments/money", "payments"]
+++

Any system that handles money, whether it charges cards, pays invoices or keeps a balance, rests on how it writes down an amount. Money is never a float: every amount is an integer count of the currency's smallest unit, and travels with its currency. You can't cheaply change this later: by the time it's wrong, it's wrong in every row, API response, report and client that ever parsed one.

## Integer Minor Units

Amounts are integers in the currency's **minor unit**: cents for USD, pence for GBP, whole yen for JPY.

```json
{
  "amount": 1999,
  "currency": "USD"
}
```

That's $19.99. Not `19.99`, not `"19.99"`, not `1999.0`.

### Why Not Floats

Binary floating point can't represent most decimal fractions. `0.1 + 0.2` is `0.30000000000000004` in every language using IEEE 754 doubles, nearly all of them. One line item off by a billionth of a cent is invisible; a million summed into a settlement report is a reconciliation break nobody can explain. Nothing crashes, every number "looks right", totals are occasionally a cent off, and the cause is spread across the codebase.

### Why Not Decimal Strings

`"19.99"` as a string is exact, and some well-known APIs use it. It's reasonable; I still don't:

- **It invites the bug it avoids.** The first client to write `parseFloat(amount)` is back to floats, and JSON makes that the easy path. [RFC 8259](https://datatracker.ietf.org/doc/html/rfc8259#section-6) leaves number precision to each parser, so a bare JSON number with a decimal point has the same problem.
- **It hides the exponent.** `"1000"` could mean ¥1,000 or $1,000.00 depending on who wrote it. Minor units force everyone to look up the currency's exponent, once, in one place.
- **Integers compare exactly.** Reconciliation is equality, sums are exact in any language with 64-bit integers, and trailing zeros don't arise.

## Currency Is Always Explicit

Every amount has a `currency` next to it, as an uppercase [ISO 4217](https://www.six-group.com/en/products-services/financial-information/data-standards.html) alphabetic code. There's no default currency, and no amount is ever sent alone.

```json
{
  "amount": 5000,
  "currency": "JPY",
  "fee": { "amount": 150, "currency": "JPY" }
}
```

A default currency works until the first non-default customer; then every amount stored without one is ambiguous. Pairing them also stops the other classic bug, adding amounts in different currencies: the function fails instead of returning a meaningless number. [Fowler's Money pattern](https://martinfowler.com/eaaCatalog/money.html) makes amount and currency one value, never two loose fields.

## Exponents Come From a Table

Not every currency has two decimal places, and `1000` means very different things:

| Currency | ISO 4217 exponent | `1000` means |
| -------- | ----------------- | ------------ |
| `USD` | 2 | $10.00 |
| `EUR` | 2 | €10.00 |
| `JPY` | 0 | ¥1,000 |
| `KRW` | 0 | ₩1,000 |
| `KWD` | 3 | 1.000 KWD |
| `BHD` | 3 | 1.000 BHD |

Keep the exponent table in one place, and convert to display values only at the edges: UI, receipts, exports.

The table must be per integration, not just ISO, because processors sometimes disagree with the standard. [Stripe](https://docs.stripe.com/currencies) represents Icelandic króna and Ugandan shilling as two-decimal amounts for backward compatibility, though ISO 4217 gives both an exponent of 0. Code that sends whole units because ISO says 0 charges a hundredth of the intended amount. Map to each provider's representation at the boundary, and test the conversion for every currency you enable.

## Rounding

Round once, at a defined point, with a defined rule. Rounding at every step is how 3 × 33.33 becomes 99.99 in one place and 100.00 in another.

- **Calculate in higher precision, round once.** Fees, tax and FX are computed with an exact decimal type (never a float) and rounded to minor units only at the end.
- **Use banker's rounding (half-even)** unless a regulation or network rule says otherwise. Half-up rounds every `.5` the same way, so over millions of transactions the error accumulates in one direction; half-even sends half each way and the bias cancels.
- **Allocate remainders explicitly.** Splitting $10.00 three ways is `334 + 333 + 333`, never three times `333` with a cent quietly lost. The remainder goes to a deterministic recipient, so the same split always gives the same result.

```text
split(1000, 3) = [334, 333, 333]   # sums to 1000
```

The test for any money calculation: do the parts sum exactly to the whole? If not, an auditor will eventually ask where the cent went.

## Storage

| Data | Column type |
| ---- | ----------- |
| Amount | `BIGINT` (minor units) |
| Currency | `CHAR(3)` |
| Intermediate rates (FX, percentages) | `NUMERIC` with explicit precision |

`BIGINT` because `INTEGER` tops out around 21 million dollars in cents, which one large invoice or a platform's daily volume will exceed. Name columns in pairs: `amount` and `currency`, or `fee_amount` and `fee_currency` (see [Database Naming Conventions](/docs/database/naming-conventions)).

## Negative Amounts

Amounts in requests are always positive; the operation gives direction: a refund, a payout, a fee. A `POST /refunds` with `"amount": -500` is ambiguous (refund 500, or reverse a refund?), and a sign is easy to drop or double. Signed amounts appear only in ledger entries, where debits and credits must balance to zero. [Payment States & Ledgers](/docs/money/payment-states) covers that ledger, where amounts go once they start moving; [Idempotency](/docs/requests/idempotency) covers making sure an amount moves only once.

## References

**Specifications**

- [SIX: ISO 4217 currency codes](https://www.six-group.com/en/products-services/financial-information/data-standards.html), the maintenance agency's current code and exponent lists
- [RFC 8259: The JSON Data Interchange Format](https://datatracker.ietf.org/doc/html/rfc8259), section 6 on number precision

**Reference**

- [PostgreSQL: Numeric types](https://www.postgresql.org/docs/current/datatype-numeric.html), `BIGINT` range and exact `NUMERIC`
- [The Floating-Point Guide](https://floating-point-gui.de/), why `0.1 + 0.2` isn't `0.3`

**In practice**

- [Stripe: Supported currencies](https://docs.stripe.com/currencies), minor units, zero-decimal currencies, and provider exceptions like ISK and UGX
- [Martin Fowler: Money](https://martinfowler.com/eaaCatalog/money.html), amount and currency as one value, and allocation
