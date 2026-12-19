+++
title = "Multi-Currency & FX"
description = "Charging in one currency and settling in another: who takes the FX risk, locking a quoted rate, storing both amounts, refunds, and checkout conversion."
category = "Money"
order = 1904
tags = ["payments", "currency", "fx", "money"]
aliases = ["payments/multi-currency"]
+++

Selling in the customer's own currency raises conversion and approval rates, and customers expect it. But a payment now has two amounts, a rate between them, and a new question: when the rate moves between the charge and the refund, whose money is that? This builds on [Money & Amounts](/docs/money/amounts); what card networks, banks and FX providers charge and require is in [Cross-Border Payments & FX](/books/payments/cross-border-and-fx).

## Two Currencies, Two Names

| Currency | Whose | Example |
| -------- | ----- | ------- |
| **Presentment** | The customer's: what they see and are charged | €49.00 |
| **Settlement** | Yours: what lands in your bank account | $53.12 |

Often there's a third, the cardholder's billing currency. Charge in euros to a card billed in Swiss francs and the issuer converts again; that conversion and its fee are between the cardholder and their bank ([Stripe](https://docs.stripe.com/currencies) describes all three). Presenting in the card's billing currency avoids that second conversion and the statement surprise.

## Who Takes the Exchange Risk

Rates move between showing a price and settlement, and someone absorbs the difference. Decide who:

| When the rate is fixed | Who takes the risk | Tradeoff |
| ---------------------- | ------------------ | -------- |
| **At checkout, with a locked quote** | You, until settlement | The customer pays exactly what they saw; you need a margin or hedging to cover movement |
| **At settlement, at that day's rate** | You, with no control | Simple, but your revenue per sale drifts with the market |
| **By the cardholder's bank** (you charge in your own currency) | The customer | Zero FX work for you; the customer sees a foreign charge, a conversion fee, and an amount that isn't what they expected |

Most businesses presenting local prices want the first: the customer pays exactly what's displayed, so the rate is fixed when the price is shown.

## Locking a Quoted Rate

A displayed local price is a promise. Back it with a quote that has an identity and an expiry:

```json
{
  "id": "0194a7f3-2b11-7e80-9c3d-4e8f1a2b5c70",
  "from_currency": "EUR",
  "to_currency": "USD",
  "rate": "1.08400000",
  "source": "provider_quote",
  "created_at": "2026-10-22T14:23:45Z",
  "expires_at": "2026-10-22T14:53:45Z"
}
```

- **The checkout references the quote,** and the payment records which quote it used, so anyone can explain the conversion later.
- **Quotes expire.** A rate held open indefinitely is a free option for anyone who waits for the market to move their way. On expiry, fetch a new one and show the new price.
- **The rate source is a real, tradeable rate.** Reference rates aren't: the ECB publishes its euro reference rates for information only and explicitly discourages using them for transactions ([ECB](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html)). Use the rate your payment or FX provider will settle at, plus your margin.

## Storing Both Amounts

The payment stores both sides, each an integer in its currency's minor units, plus the rate between them:

```json
{
  "id": "01932c6c-7616-7590-a8db-cb4b0e4d1c8a",
  "amount": 4900,
  "currency": "EUR",
  "settlement_amount": 5312,
  "settlement_currency": "USD",
  "exchange_rate": "1.08400000",
  "fx_quote_id": "0194a7f3-2b11-7e80-9c3d-4e8f1a2b5c70"
}
```

- **Both amounts are facts.** Recomputing one from the other drifts from what settled and breaks reconciliation against bank statements.
- **The rate is a decimal string,** because most clients parse JSON numbers as floats; parse it into a decimal type before using it.
- **Convert in minor units with the exponents.** Converting €49.00 to yen is `4900 × rate ÷ 100` (EUR's exponent), not `4900 × rate`: a factor-of-100 error that tests with only two-decimal currencies never catch.
- **Round once,** at the end, with half-even. Rounding the rate, then the amount, compounds two errors into one visible cent.

In the ledger, a conversion is a balanced transaction in each currency: entries in EUR that sum to zero, entries in USD that sum to zero, linked by the same transaction ID ([Payment States & Ledgers](/docs/money/payment-states)). Never add EUR and USD in one account.

## Refunds and FX Gains and Losses

Refund in the **presentment** currency, for the original amount: the customer paid €49.00, so they get €49.00 back whatever the dollar did. "The equivalent of $53.12 at today's rate" differs from what they paid, reads as an error and invites a dispute.

So the settlement side moves instead: if the euro strengthened, returning €49.00 costs more than the $53.12 you received, and the difference lands somewhere:

- **Record it explicitly** as an FX gain or loss entry in its own ledger account, not hidden in the refund amount.
- **Store the refund's own rate and settlement amount,** like the payment, so it's as explainable as the charge.
- **Check what your provider does.** Providers convert refunds at different points and some pass the difference to you; find out before your first refund at scale.

Disputes behave the same, except you don't choose when they happen, so the rate gap can be months wide.

## Dynamic Currency Conversion

Dynamic currency conversion (DCC) is the offer at a foreign terminal or checkout to "pay in your home currency". The merchant's provider converts at a rate it chooses plus a markup, often shared with the merchant, and the customer has seconds to choose with no easy comparison against their bank. So it's regulated:

- **Card networks require an active choice.** DCC can't be applied by default; the customer must see both prices, the rate and the markup, and choose ([Visa Acceptance](https://developer.visaacceptance.com/docs/vas/en-us/dcc/developer/all/rest/dcc-merchant.html) covers the choice, disclosure and receipt requirements).
- **The EU requires the markup in plain numbers.** Conversion charges must be a percentage markup over the latest ECB reference rate, disclosed before payment starts, and whoever offers conversion at the point of sale must tell the payer they can pay in the merchant's currency ([Regulation (EU) 2021/1230, Article 4](https://eur-lex.europa.eu/eli/reg/2021/1230/oj/eng), which carries over the rule Regulation (EU) 2019/518 introduced).

If you offer it, make the cheaper option easy to pick and the markup impossible to miss. Revenue that depends on customers misunderstanding a choice turns into complaints, disputes and regulatory attention.

## Reporting in One Currency

Finance needs one number for "revenue this month". Derive it in a **functional currency** (usually where the company reports); don't store it:

- **Keep every amount in its original currency** in the ledger, the source of truth.
- **Convert for reporting** at a documented rate per period (the transaction-date rate for revenue, the period-end rate for balances, or whatever your accounting policy states).
- **Never sum across currencies** without converting first. A dashboard adding JPY and USD minor units is off by orders of magnitude and looks plausible.

## References

**Specifications**

- [SIX: ISO 4217 currency code lists](https://www.six-group.com/en/products-services/financial-information/data-standards.html), currency codes and their minor-unit exponents
- [Regulation (EU) 2021/1230, Article 4](https://eur-lex.europa.eu/eli/reg/2021/1230/oj/eng), disclosure of currency conversion markups over ECB reference rates, codifying the rule from Regulation (EU) 2019/518

**Reference**

- [ECB: Euro foreign exchange reference rates](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html), published for information only, not for transactions
- [Stripe: Supported currencies](https://docs.stripe.com/currencies), presentment vs settlement currency and minor-unit handling
- [Visa Acceptance: Dynamic Currency Conversion guide](https://developer.visaacceptance.com/docs/vas/en-us/dcc/developer/all/rest/dcc-merchant.html), cardholder choice, rate and markup disclosure, receipts
