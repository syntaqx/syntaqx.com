+++
title = "Fees, Prices & Dark Patterns"
nav_title = "Fees & Dark Patterns"
description = "Showing prices and fees lawfully: the FTC fees rule, state all-in pricing laws, drip pricing, EU price rules, checkout dark patterns and the fee model."
category = "Compliance"
order = 2105
tags = ["compliance", "pricing", "fees", "junk-fees", "dark-patterns", "consumer-protection"]
+++

A concert ticket, a vacation rental, a grocery delivery and an apartment listing all advertise a number, and the law increasingly says that number has to be the price. US federal law requires it for tickets and short-term lodging, a growing list of states require it for nearly everything, and the EU has required a tax-inclusive total for years. The same laws and regulators also police the checkout around the number: pre-checked add-ons, fake countdowns and a "no" button that's hard to find.

This page covers how to show prices and fees lawfully and how to build a system that can prove it did. Automatic renewal, trials and cancellation are in [The Law of Automatic Renewal](/docs/money/subscriptions#the-law-of-automatic-renewal); computing tax is [Sales Tax & VAT](/docs/money/sales-tax); privacy choices beyond the consent rules below are [US State Privacy Laws](/docs/compliance/us-state-privacy) and [Consent & Privacy](/docs/product-analytics/consent-and-privacy). Card surcharges have their own network rules, in the Payments volume's [Surcharging & Fees](/books/payments/surcharging-and-fees). I'm not a lawyer, and this isn't legal advice: which rules reach your prices depends on what you sell and where, and the area is moving fast, so involve counsel.

## One Rule Under Many Laws

The laws differ in scope and detail but share one shape: **the first price a buyer sees includes every charge they can't avoid. Taxes, shipping, optional extras and charges that depend on later conduct may sit outside it, and they get disclosed before payment.** Every charge falls into one of five classes:

| Class | Examples | In the advertised price? |
| --- | --- | --- |
| **Mandatory** | Base price, service fee, cleaning fee, resort fee, handling fee, a required protection plan, a card fee when cards are the only way to pay | Yes |
| **Government** | Sales tax, VAT (in the EU, inside the price), occupancy tax, a fee a government imposes on the transaction | US: may be excluded, then disclosed before payment. EU: included |
| **Shipping** | Carrier cost of sending physical goods | May be excluded, then disclosed before payment |
| **Optional** | Add-ons the buyer chooses: seat selection, insurance, priority delivery, a tip | No, but the price shows once chosen |
| **Contingent** | Late return, damage, overage, a returned-payment fee | No, but the terms are disclosed before purchase |

Most mistakes are misclassifications: a fee called "optional" that nobody can decline, a "regulatory recovery fee" the business keeps, or a handling fee treated as shipping. The [mandatory fee tests](#what-counts-as-mandatory) below settle most of them.

## Drip Pricing

Drip pricing means advertising part of the price and adding mandatory charges late in the purchase. The FTC's staff report [*Bringing Dark Patterns to Light*](https://www.ftc.gov/reports/bringing-dark-patterns-light) explains why regulators care: it "interferes with consumers' ability to price-compare," and it penalizes honest sellers who quote the whole price. The report cites a study of a ticketing site where "users who weren't shown the ticket fees upfront ended up spending about 20% more money and were 14% more likely to complete" the purchase. The report's conclusion: "companies should include any unavoidable and mandatory fees in the upfront, advertised price."

That conclusion is the baseline under the FTC Act's ban on deception, rule or no rule. The FTC brings drip pricing cases case by case in industries no fee rule covers: [Instacart](https://www.ftc.gov/news-events/news/press-releases/2025/12/instacart-pay-60-million-consumer-refunds-settle-ftc-lawsuit-over-allegations-it-engaged-deceptive) agreed in December 2025 to pay $60 million in refunds over "free delivery" claims alongside a mandatory service fee that added up to 15% to an order, and [Greystar](https://www.ftc.gov/news-events/news/press-releases/2025/12/greystar-agrees-pay-24-million-stop-deceptive-advertising-practices-result-ftc-colorado-lawsuit) agreed the same month to pay $24 million over advertised rents that left out fixed mandatory monthly fees.

## The FTC Fees Rule

The [Rule on Unfair or Deceptive Fees](https://www.federalregister.gov/documents/2025/01/10/2024-30293/trade-regulation-rule-on-unfair-or-deceptive-fees) (16 CFR Part 464) took effect on May 12, 2025. It covers **live-event tickets and short-term lodging**, and per the FTC's [FAQ](https://www.ftc.gov/business-guidance/resources/rule-unfair-or-deceptive-fees-frequently-asked-questions) it reaches any business that offers, displays or advertises them, including "third-party platforms, resellers, and travel agents", online, in apps and in person. What [Part 464](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-464) requires:

- **Show the total price.** Any price display must clearly and conspicuously disclose the total price: the maximum amount the consumer must pay, including any mandatory ancillary good or service (464.1, 464.2(a)). The FAQ puts it as "all charges or fees the business knows about and can calculate upfront."
- **Make it the most prominent price.** The total must be shown more prominently than other pricing information. Only the final payment amount may match or exceed it (464.2(b)). Itemizing is allowed, but per the FAQ "itemization must not overshadow the total price."
- **Three exclusions only.** Government charges, shipping charges and optional ancillary goods or services may stay out of the total (464.1). Before the consumer agrees to pay, the business discloses each excluded charge's nature, purpose and amount, and the final amount (464.2(c)). Handling isn't shipping: per the FAQ, it goes in the total.
- **Don't misrepresent fees.** Misstating any fee's nature, purpose, amount or refundability is a separate violation (464.3). The FAQ warns off vague labels like "convenience fee."
- **Platforms carry it too.** Marketplaces must give sellers what they need to calculate the total, and a platform that displays a seller's price must display the total.
- **Later charges.** A charge incurred after purchase can stay out only if it couldn't be known at purchase or isn't part of the same transaction. Damage to a room is the FAQ's example.
- **States can go further.** The rule doesn't displace state law that gives consumers greater protection (464.4).

The rule is already enforced. On April 9, 2026, the FTC announced that [StubHub](https://www.ftc.gov/news-events/news/press-releases/2026/04/stubhub-refunding-10-million-fees-consumers-after-deceptive-ticket-pricing) agreed to pay $10 million under a proposed order, over ticket prices advertised without mandatory fees between May 12 and 14, 2025, the rule's first days. Per the FTC's release, StubHub left the total out of "the first three pricing displays on its website," after the FTC had sent it a warning letter that May.

The FTC has asked whether to extend the approach. It published advance notices of proposed rulemaking on [rental housing fees](https://www.federalregister.gov/documents/2026/03/13/2026-04907/rule-on-unfair-or-deceptive-rental-housing-fee-practices) (March 13, 2026) and [online food delivery fees](https://www.federalregister.gov/documents/2026/04/16/2026-07473/rule-on-unfair-or-deceptive-fees-in-online-food-delivery-services) (April 16, 2026). As of December 18, 2026, a Federal Register search shows no proposed rule following either. <!-- source-gap: ftc-fee-rules-2026-status | status | no proposed rule yet after the FTC's 2026 rental housing and food delivery fee ANPRMs | closes with: an NPRM or final rule in the Federal Register, or an FTC release | checked: 2026-12-18 --> The industry detail is in the Property Tech volume's [Fee Transparency and All-In Pricing](/books/property-tech/listings-and-marketing#fee-transparency-and-all-in-pricing) and the Commerce volume's [Consumer Fees and All-In Prices](/books/commerce/delivery-fees-and-the-law#consumer-fees-and-all-in-prices).

## State All-In Pricing Laws

State laws aren't limited to tickets and lodging. The general ones I've read against their primary sources, as of December 2026:

| State | Law | In effect | What it covers | Notable carve-outs |
| --- | --- | --- | --- | --- |
| **California** | Honest Pricing Law, SB 478 ([Civil Code 1770(a)(29)](https://www.oag.ca.gov/hiddenfees)) | July 1, 2024 | Advertising, displaying or offering a price for most goods and services for personal use without all mandatory fees | Government taxes and fees; reasonable shipping actually incurred; optional and conduct-based fees; restaurant fees displayed wherever prices are shown (SB 1524) |
| **Minnesota** | [Minn. Stat. 325D.44, subd. 1a](https://www.revisor.mn.gov/statutes/cite/325D.44) | [January 1, 2025](https://www.revisor.mn.gov/laws/2024/0/Session+Law/Chapter/111/) | Advertising, displaying or offering a price without all mandatory fees or surcharges | Government taxes; actual shipping; variable-price services that disclose their pricing factors; compliance paths for delivery platforms and automatic gratuities |
| **Massachusetts** | [940 CMR 38.04](https://www.law.cornell.edu/regulations/massachusetts/940-CMR-38-04) | March 14, 2025 | Total price at the first presentation of a price, and before requiring a consumer's personal information; optional fees labeled as optional, with how to avoid them | Personal information collected only as needed for underwriting, availability, legality of the sale or regulator-approved pricing; delivery platforms may show seller-set menu prices with maximum mandatory charges; rent may be stated per period |
| **Virginia** | [Va. Code 59.1-607 to 59.1-610](https://law.lis.virginia.gov/vacodefull/title59.1/chapter58/) (2025 Acts, chapters 685 and 686) | July 1, 2025, the default date for a regular-session law ([Va. Const. art. IV, §13](https://law.lis.virginia.gov/constitution/article4/section13/)) | Advertising or displaying a price without the total, including all mandatory fees or surcharges | Government fees; reasonable shipping; auctions and variable-price sellers that disclose; utilities, air travel and others excluded |
| **Oregon** | [SB 430 (2025)](https://olis.oregonlegislature.gov/liz/2025R1/Measures/Overview/SB430) | January 1, 2026, the default date for an act with no other ([ORS 171.022](https://www.oregonlegislature.gov/bills_laws/ors/ors171.html)) | Online sellers advertising, displaying or offering a price without every fee a purchaser must pay to complete the transaction | Government taxes and fees; reasonable shipping actually incurred; service fees set by distance or the buyer's selections, disclosed prominently before payment; some financial institutions and broadband providers |
| **Colorado** | [HB25-1090](https://leg.colorado.gov/bills/HB25-1090) | January 1, 2026 | Clear and conspicuous disclosure of the total price, the maximum total a person may pay; nature and purpose of any component outside it | Government and shipping charges; safe harbors for restaurants, delivery network companies and indeterminate pricing; landlord fee rules |
| **Connecticut** | [Public Act 25-44, section 1](https://www.cga.ct.gov/2025/ACT/PA/PDF/2025PA-00044-R00SB-00003-PA.PDF) | July 1, 2026 | Offering a good or service at a price that excludes any fee the buyer must pay, or charging a fee that was left out or "intentionally obscured" | Government taxes and fees disclosed before purchase; mandatory gratuities disclosed before selection; fees that depend on the buyer's selections, location or quantity (such as shipping), if their existence shows with the price and their amount before purchase |

Illinois is next: [Public Act 104-0472](https://www.ilga.gov/Documents/legislation/publicacts/104/PDF/104-0472.pdf) adds a hidden fees section to its Consumer Fraud Act (815 ILCS 505/2MMMM), with Minnesota's three-part mandatory fee test and safe harbors for delivery platforms, auctions and variable-price services. The act text sets no date, and only secondary sources put its start in January 2027. <!-- source-gap: illinois-junk-fee-effective-date | secondary | Illinois Public Act 104-0472 takes effect in January 2027 | closes with: the ILGA bill status page for HB 228 showing the effective date | checked: 2026-12-18 -->

California's Attorney General reads its law strictly. Per the [AG's guidance](https://www.oag.ca.gov/hiddenfees), disclosing fees early and adding them at checkout doesn't comply, and neither does listing a price plus a separate percentage fee. Mandatory fees that cover business costs (security, rent, salaries) belong in the price, and businesses that don't know what they'll charge at the start of a transaction "should wait to display a price until they know how much they will charge."

Cities add their own rules, mostly in housing; the Property Tech volume tracks them in [State and city laws](/books/property-tech/listings-and-marketing#state-and-city-laws).

**My default: one all-in rule everywhere, at the strictest common denominator.** That means California's reading for what's mandatory, the FTC rule's prominence for the total, and Massachusetts' timing (the total before asking for personal information). Jurisdiction rules can add requirements, never remove them. Keeping per-state display logic costs more than it saves, and buyers rarely sit in one jurisdiction anyway.

## What Counts as Mandatory

The tests the laws use, combined:

- **The buyer can't complete the purchase without paying it.** Minnesota's definition covers a fee that "must be paid in order to purchase," that "is not reasonably avoidable," or that "a reasonable person would expect to be included" ([325D.44](https://www.revisor.mn.gov/statutes/cite/325D.44)). Its name doesn't matter.
- **The business knows the amount when it shows the price.** The FTC's total covers every charge the business "knows about and can calculate upfront." Once the buyer picks a feature that raises the rate, the total updates to include it, and a price advertised to a region shows the maximum total for that area ([FTC FAQ](https://www.ftc.gov/business-guidance/resources/rule-unfair-or-deceptive-fees-frequently-asked-questions)). My rule follows: once the buyer has entered dates, quantity or a location, every price on the page, search results included, is the total for those inputs.
- **A government charge is one a government imposes on the transaction.** The FTC's definition is "fees or charges imposed on the transaction by a Federal, State, Tribal, or local government agency" ([464.1](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-464)). A fee the business keeps to cover its own compliance costs isn't one.
- **Shipping means carriage, not handling.** The FTC excludes shipping charges that "reasonably reflect" what the business pays to send goods (flat rates and averages are fine, per the FAQ), and California excludes carriage "reasonably and actually incurred." Handling charges go in the price under both.
- **A card fee is mandatory if cards are the only way to pay.** California's AG treats a card processing fee as avoidable, and so excludable, only when the buyer can pay another way ([AG guidance](https://www.oag.ca.gov/hiddenfees)). The network rules are in [Surcharging & Fees](/books/payments/surcharging-and-fees).
- **A required choice is mandatory.** If a buyer must pick one of several protection plans or delivery tiers, my rule is to put the cheapest in the total and label the others as upgrades.
- **Contingent means caused by the buyer's later conduct,** such as a late return or damage. California's AG gives a late return fee as its example. A fee every buyer ends up paying isn't contingent, whatever it's called.

**Variable prices** get their own treatment. Minnesota, Virginia, Colorado and Illinois let a seller whose total depends on the buyer's choices, distance or time disclose the factors that set the price, the mandatory fees, and that the total may vary. Oregon lets such service fees sit outside the first price if they're disclosed prominently before payment; Connecticut wants their existence shown with the price and their amount before purchase. California prefers that the seller show no price until it can show the real one.

## Europe and the UK

EU law has required tax-inclusive totals since long before the US junk-fee wave:

- **Prices include tax.** The Price Indication Directive defines both the selling price (per unit or given quantity of a product) and the unit price (per kilogram, litre or other unit) as final prices "including VAT and all other taxes" ([98/6/EC, Article 2](https://www.legislation.gov.uk/eudr/1998/6/article/2)). Unit pricing rules are in the Commerce volume's [Unit Pricing and Price Display Law](/books/commerce/pricing#unit-pricing-and-price-display-law).
- **The total before the contract.** For distance and online sales, the trader must give the "total price of the goods or services inclusive of taxes," plus delivery and other charges. Where charges can't be calculated in advance, the trader says they may apply or explains how the price is calculated ([2011/83/EU, Article 6(1)(e)](https://www.legislation.gov.uk/eudr/2011/83/article/6)). A consumer who wasn't told about a charge doesn't have to pay it (Article 6(6)).
- **Personalized prices are disclosed.** Since the Omnibus Directive, the trader must say where applicable "that the price was personalised on the basis of automated decision-making" ([2019/2161, Article 4](https://www.legislation.gov.uk/eudr/2019/2161/article/4)). Personalization itself is the Commerce volume's [Dynamic and Personalized Pricing](/books/commerce/pricing#dynamic-and-personalized-pricing).
- **The pay button says so.** The order button must be labeled "order with obligation to pay" or equivalent unambiguous wording. If it isn't, "the consumer shall not be bound by the contract or order" ([Article 8(2)](https://www.legislation.gov.uk/eudr/2011/83/article/8)).
- **No pre-ticked extras.** The trader must get express consent to any payment beyond the main price. Consent inferred from default options the consumer had to reject entitles the consumer to a refund of that payment ([Article 22](https://www.legislation.gov.uk/eudr/2011/83/article/22)).
- **"Was" prices are the 30-day low.** Any announced price reduction must show the prior price, meaning "the lowest price applied by the trader during a period of time not shorter than 30 days" before the reduction, with member-state options for perishables, new products and progressive reductions ([Price Indication Directive Article 6a, inserted by 2019/2161](https://www.legislation.gov.uk/eudr/2019/2161/article/2)). Member states have applied it since May 28, 2022 ([Article 7](https://www.legislation.gov.uk/eudr/2019/2161/article/7)). The US standard for former prices is in [Price Comparisons](/books/commerce/online-consumer-protection#price-comparisons).

**The UK** writes the total price into its invitation-to-purchase rules: from April 6, 2025, the total price "includes any fees, taxes, charges or other payments" the consumer will necessarily incur. Where it can't be calculated in advance, the trader explains how it will be, with equal prominence ([DMCC Act 2024, section 230](https://www.legislation.gov.uk/ukpga/2024/13/section/230)).

**What's coming.** On November 11, 2026, the Commission proposed a [Digital Fairness Act](https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=2026/0356(COD)) (COM(2026) 1100), now in Parliament's preparatory phase. The Commission [describes it](https://commission.europa.eu/news-and-media/news/making-your-online-experience-fairer-2026-11-11_en) as targeting hidden fees, banning manipulative design such as "fake claims that a product is almost sold out," and requiring real-time prices in virtual queues. It isn't law yet, and the text will change.

## Dark Patterns at Checkout

A dark pattern is an interface that gets a decision the user wouldn't otherwise make. The FTC's 2022 staff report sorts them into four groups: "misleading consumers and disguising ads," "making it difficult to cancel subscriptions or charges," "burying key terms and junk fees," and "tricking consumers into sharing data" ([FTC press release](https://www.ftc.gov/news-events/news/press-releases/2022/09/ftc-report-shows-rise-sophisticated-dark-patterns-designed-trick-trap-consumers)). This page is mostly the third. For pricing, the FTC report's catalogue names the ones that show up at checkout ([*Bringing Dark Patterns to Light*](https://www.ftc.gov/reports/bringing-dark-patterns-light), Appendix A):

- **Sneak-into-basket:** adding items to the cart without permission, or through "a pre-checked box."
- **Hidden costs and drip pricing:** for example, "a 'convenience fee' that appears only when a shopper reaches the check-out screen."
- **Misdirection:** the report's example presents "the subtotal price in a bright green highlighted box," with mandatory taxes and fees listed below it.
- **Preselection:** "add-on products such as trip insurance or an extended warranty are automatically tacked on to a purchase unless the customer notices and opts out."
- **Confirmshaming:** "No, I don't want to save money" as the decline.
- **False scarcity and urgency:** "Only 1 left in stock" when it isn't true, or a "baseless countdown timer" that "just goes away or resets."
- **Price comparison prevention:** showing a price per payment without the number of payments or the total.

Enforcement turns these into orders. In September 2025, [Amazon](https://www.ftc.gov/news-events/news/press-releases/2025/09/ftc-secures-historic-25-billion-settlement-against-amazon) agreed to a $1 billion civil penalty and $1.5 billion in refunds over Prime enrollment. The order requires a clear button to decline Prime and retires the decline button labeled "No, I don't want Free Shipping." In 2023, [Epic Games](https://www.ftc.gov/news-events/news/press-releases/2023/03/ftc-finalizes-order-requiring-fortnite-maker-epic-games-pay-245-million-tricking-users-making) was ordered to pay $245 million over button layouts that let one press trigger unwanted charges. The order bars charging through dark patterns and requires affirmative consent before a charge. The game industry's side is in [The FTC's Orders](/books/gaming/consumer-law-and-loot-boxes#the-ftc-s-orders).

Two laws regulate interface design directly:

- **The EU Digital Services Act, Article 25.** Since February 17, 2024, online platforms must not design their interfaces "in a way that deceives or manipulates the recipients of their service" or otherwise "materially distorts or impairs" their free and informed decisions ([Regulation (EU) 2022/2065](https://publications.europa.eu/resource/celex/32022R2065), Articles 25 and 93). It doesn't apply to practices already covered by the Unfair Commercial Practices Directive (2005/29/EC) or the GDPR. My reading: a trader's checkout tricks are mostly the directive's business, so Article 25 matters most for a platform's own design. The Commission may issue guidelines on giving some choices more prominence, nagging users to re-decide, and making termination harder than signing up.
- **California's privacy law.** Under the CPRA, "agreement obtained through use of dark patterns does not constitute consent" (Civil Code 1798.140(h), quoted in the [CPPA's Enforcement Advisory 2024-02](https://www.cppa.ca.gov/pdf/enfadvisory202402.pdf)). The regulations require "symmetry in choice": the more privacy-protective path can't be longer or harder. A choice between "Yes" and "Ask me later" isn't symmetrical, and neither is a "yes" button larger or brighter than the "no"; "Accept All" and "Decline All" is ([11 CCR 7004](https://cppa.ca.gov/regulations/pdf/ccpa_regs_coic.pdf), in the regulations effective October 29, 2026). A business's intent "is not determinative," and the advisory sums it up: dark patterns "are about effect, not intent." This reaches the "share my data" checkbox at checkout as much as the cookie banner. The privacy side is in [US State Privacy Laws](/docs/compliance/us-state-privacy).

My rules for any screen that changes money or consent:

- **Nothing is in the cart that the buyer didn't put there.** No pre-checked insurance, donation, warranty or membership trial.
- **Decline is as easy as accept.** Same size, same weight, same number of steps, with a neutral label. [Interface Writing](/docs/frontend/interface-writing#buttons-say-what-they-do) covers labels that say what they do.
- **Urgency and scarcity come from data.** A countdown reads a real deadline and a stock badge reads inventory. If the data isn't there, the badge isn't either.
- **The total is the visual anchor.** No subtotal styled louder than the total, and no fees in a tooltip.
- **Experiments can't win by confusing people.** Test checkout and consent variants with a guardrail for complaints, refunds and chargebacks, and keep the variants ([Experimentation](/docs/product-analytics/experimentation#ethics-and-consent)). The FTC report's example is Credit Karma, which per the FTC's complaint chose an allegedly false "pre-approved" claim because A/B testing showed it got more clicks.

## Fees as Data

A system shows lawful prices when one model of charges feeds every surface: search, listing, cart, checkout, receipt, ad feed and partner API. Fee rules then live in data, versioned, and no surface computes its own total. Each fee carries what the laws ask to be disclosed: its class, purpose and refundability.

```sql
CREATE TABLE fee_definitions (           -- every charge the business can add, versioned
  id            UUID PRIMARY KEY DEFAULT uuidv7(),
  code          TEXT NOT NULL,           -- 'service_fee', 'cleaning', 'handling'
  version       INT NOT NULL,
  label         TEXT NOT NULL,           -- what the buyer reads
  purpose       TEXT NOT NULL,           -- nature and purpose, shown with the fee
  class         TEXT NOT NULL CHECK (class IN ('mandatory', 'government', 'shipping',
                  'optional', 'contingent')),
  calc          TEXT NOT NULL CHECK (calc IN ('flat', 'percent', 'per_unit')),
  amount        BIGINT,                  -- minor units, for flat and per_unit
  rate_bp       INT,                     -- basis points, for percent
  base          TEXT[] NOT NULL DEFAULT '{}',  -- line codes a percent applies to
  refundable    BOOLEAN NOT NULL,
  scope         JSONB NOT NULL DEFAULT '{}',   -- product categories, jurisdictions
  valid_during  TSTZRANGE NOT NULL,
  UNIQUE (code, version),
  CHECK ((calc = 'percent') = (rate_bp IS NOT NULL)),
  CHECK (class <> 'government' OR scope ? 'authority')  -- who imposes it
);

CREATE TABLE quote_lines (               -- one priced quote, as computed and shown
  id            UUID PRIMARY KEY DEFAULT uuidv7(),
  quote_id      UUID NOT NULL REFERENCES quotes (id),
  code          TEXT NOT NULL,           -- 'base', or a fee code
  fee_definition_id UUID REFERENCES fee_definitions (id),  -- null for the base price
  class         TEXT NOT NULL,           -- copied from the definition at quote time
  label         TEXT NOT NULL,
  amount        BIGINT NOT NULL,
  currency      CHAR(3) NOT NULL,
  chosen        BOOLEAN NOT NULL DEFAULT TRUE  -- false: an optional line offered, not taken
);
```

Design notes:

- **Classification is reviewed, not typed.** Adding a fee or changing its class goes through the same review as a price change, because one wrong class reprices every listing. A government class requires naming the authority, which keeps self-imposed "regulatory" fees out of it.
- **Quotes copy, never reference.** A quote line copies the class, label and amount from the definition. A later fee change then never rewrites what a buyer was shown ([Snapshot What Changes Underneath You](/docs/building-blocks/audit-trails#snapshot-what-changes-underneath-you)).
- **Jurisdiction picks the rule, not the fee.** Which display rule applies (the FTC rule, a state law, the EU total) is a [rules-as-data](/docs/building-blocks/rules-as-data) lookup from the product category, the seller's and the buyer's location, and the date. With the strictest-everywhere default, the lookup mostly adds EU tax inclusion and labels.
- **Amounts are integers in minor units,** with percentages computed and rounded once, on the server ([Money & Amounts](/docs/money/amounts)).

Industry versions of this model, with their own line kinds, are in the User-Generated Platforms volume's [All-In Prices](/books/user-generated-platforms/pricing-and-fees#all-in-prices) and the Property Tech volume's [The model: classifying every charge](/books/property-tech/listings-and-marketing#the-model-classifying-every-charge).

## Computing the Displayed Price

One function turns quote lines into what every surface displays: the total price (the headline), the excluded charges to disclose before payment, and the final amount to charge. Surfaces format its output; they never add.

```go tab="Go"
type Class string

const (
	Mandatory  Class = "mandatory"
	Government Class = "government"
	Shipping   Class = "shipping"
	Optional   Class = "optional"
	Contingent Class = "contingent"
)

type Line struct {
	Code   string
	Label  string
	Class  Class
	Amount int64 // minor units
	Chosen bool  // optional lines: did the buyer add it
}

type Display struct {
	TotalPrice  int64  // base plus mandatory fees: the most prominent number
	Disclosed   []Line // government, shipping and chosen optional lines
	FinalAmount int64  // what the buyer will be charged
}

func PriceDisplay(lines []Line) Display {
	var d Display
	for _, l := range lines {
		switch l.Class {
		case Mandatory:
			d.TotalPrice += l.Amount
			d.FinalAmount += l.Amount
		case Government, Shipping:
			d.Disclosed = append(d.Disclosed, l)
			d.FinalAmount += l.Amount
		case Optional:
			if l.Chosen {
				d.Disclosed = append(d.Disclosed, l)
				d.FinalAmount += l.Amount
			}
		case Contingent:
			// Disclosed in the terms; never part of today's amounts.
		}
	}
	return d
}
```

```rust tab="Rust"
#[derive(Clone, Copy, PartialEq)]
pub enum Class { Mandatory, Government, Shipping, Optional, Contingent }

#[derive(Clone)]
pub struct Line {
    pub code: String,
    pub label: String,
    pub class: Class,
    pub amount: i64, // minor units
    pub chosen: bool, // optional lines: did the buyer add it
}

#[derive(Default)]
pub struct Display {
    pub total_price: i64,     // base plus mandatory fees: the most prominent number
    pub disclosed: Vec<Line>, // government, shipping and chosen optional lines
    pub final_amount: i64,    // what the buyer will be charged
}

pub fn price_display(lines: &[Line]) -> Display {
    let mut d = Display::default();
    for l in lines {
        match l.class {
            Class::Mandatory => {
                d.total_price += l.amount;
                d.final_amount += l.amount;
            }
            Class::Government | Class::Shipping => {
                d.disclosed.push(l.clone());
                d.final_amount += l.amount;
            }
            Class::Optional if l.chosen => {
                d.disclosed.push(l.clone());
                d.final_amount += l.amount;
            }
            // Unchosen optional and contingent lines: in the terms, not the amounts.
            Class::Optional | Class::Contingent => {}
        }
    }
    d
}
```

For EU buyers, the same function runs with VAT classed as mandatory, since the EU total includes tax. That's a rule lookup, not a second code path.

The rendering side is one shared price component that takes a `Display` and enforces the order and prominence: total first and largest, itemization beneath it, disclosed charges with their purpose before the pay button, and the final amount at least as prominent as the total. When every page uses that component, a designer can't style a subtotal louder than the total, and a review of the component covers every surface. If prices change while a buyer is mid-checkout, the component shows the new total before payment rather than silently charging a different amount.

## Recording What Was Shown

Every drip pricing case asks what the buyer saw before paying. The answer should be a record you can query, not a reconstruction:

```sql
CREATE TABLE price_displays (            -- what a buyer was shown, per surface
  id            UUID PRIMARY KEY DEFAULT uuidv7(),
  session_ref   TEXT NOT NULL,
  quote_id      UUID REFERENCES quotes (id),
  surface       TEXT NOT NULL CHECK (surface IN ('search', 'listing', 'cart', 'checkout',
                  'receipt', 'feed', 'api')),
  rule_applied  TEXT NOT NULL,           -- 'all_in_default', 'eu_vat_inclusive', ...
  total_price   BIGINT NOT NULL,
  final_amount  BIGINT,                  -- null before the buyer reaches payment
  currency      CHAR(3) NOT NULL,
  lines         JSONB NOT NULL,          -- {"inputs": dates, quantity, place; "lines": [...]}
  component_version TEXT NOT NULL,       -- the price component build that rendered it
  shown_at      TIMESTAMPTZ NOT NULL
);

-- Drift: sessions where checkout showed a higher total than the first surface,
-- for the same quote inputs. Each row is a possible drip.
SELECT first.session_ref, first.total_price AS first_total, co.total_price AS checkout_total
FROM price_displays first
JOIN price_displays co
  ON co.session_ref = first.session_ref AND co.surface = 'checkout'
WHERE first.surface IN ('search', 'listing')
  AND co.total_price > first.total_price
  AND co.lines -> 'inputs' = first.lines -> 'inputs';
```

Keep every checkout and receipt record. Sample search and listing records at high volume, and always keep them for sessions that reach checkout. Feeds and partner APIs are surfaces too: a price sent to a listing site or ad feed without the mandatory fees is a drip the platform made. The drift query belongs in CI against a test catalogue as well as in production monitoring. Records go to the [audit trail](/docs/building-blocks/audit-trails), with the same retention as the orders they explain.

## Checklist

| Obligation | Engineering practice |
| --- | --- |
| Total price upfront (FTC rule, state laws) | One price function over classified lines; every surface shows its total, including search and feeds |
| Total most prominent | One shared price component that enforces order and size; no surface renders prices itself |
| Excluded charges disclosed before payment | Government, shipping and chosen optional lines listed with purpose and amount before the pay button |
| Fees described truthfully | Every fee definition carries a label, purpose and refundability, reviewed on change |
| Mandatory means unavoidable | Classification reviewed against the tests above; required choices priced at the cheapest option |
| Strictest common denominator | All-in everywhere by default; jurisdiction rules from data that add requirements, never remove them |
| EU totals and buttons | VAT-inclusive totals, "order with obligation to pay" wording, express consent for every extra |
| Reduction claims | Price history kept, and the 30-day prior low computed for EU reductions |
| No sneaking or preselection | No pre-checked add-ons; optional lines start unchosen |
| Symmetric choices | Decline as easy as accept for upsells and privacy choices; tested with a keyboard and a screen reader ([Accessibility](/docs/frontend/accessibility)) |
| True urgency | Timers and stock badges rendered only from real deadlines and inventory |
| Proof | `price_displays` records per surface, a drift query in monitoring, interface variants versioned |

## References

**Regulation**

- [Federal Register: Trade Regulation Rule on Unfair or Deceptive Fees](https://www.federalregister.gov/documents/2025/01/10/2024-30293/trade-regulation-rule-on-unfair-or-deceptive-fees), the final rule (90 FR 2066), published January 10, 2025 and effective May 12, 2025
- [eCFR: 16 CFR Part 464](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-464), definitions of total price, government and shipping charges; hidden and misleading fees; relation to state law
- [Federal Register: Rule on Unfair or Deceptive Rental Housing Fee Practices](https://www.federalregister.gov/documents/2026/03/13/2026-04907/rule-on-unfair-or-deceptive-rental-housing-fee-practices), the March 13, 2026 advance notice
- [Federal Register: Rule on Unfair or Deceptive Fees in Online Food Delivery Services](https://www.federalregister.gov/documents/2026/04/16/2026-07473/rule-on-unfair-or-deceptive-fees-in-online-food-delivery-services), the April 16, 2026 advance notice
- [California Attorney General: SB 478, hidden fees](https://www.oag.ca.gov/hiddenfees), Civil Code 1770(a)(29), the July 1, 2024 effective date, exclusions, card fees, percentage fees and business-cost fees
- [Minn. Stat. 325D.44](https://www.revisor.mn.gov/statutes/cite/325D.44), subdivision 1a: mandatory fee definition, shipping, variable prices, delivery platforms and gratuities
- [Minnesota Session Laws 2024, chapter 111](https://www.revisor.mn.gov/laws/2024/0/Session+Law/Chapter/111/), the January 1, 2025 effective date
- [Cornell LII: 940 CMR 38.04](https://www.law.cornell.edu/regulations/massachusetts/940-CMR-38-04), Massachusetts total price at first presentation and before collecting personal information, optional fees, effective March 14, 2025
- [Code of Virginia, Title 59.1, Chapter 58](https://law.lis.virginia.gov/vacodefull/title59.1/chapter58/), mandatory fee disclosure, its exceptions and exclusions
- [Constitution of Virginia, Article IV, Section 13](https://law.lis.virginia.gov/constitution/article4/section13/), laws from a regular session take effect the following July 1
- [Oregon Legislature: SB 430 (2025)](https://olis.oregonlegislature.gov/liz/2025R1/Measures/Overview/SB430), all fees in online prices, exclusions and exempt entities
- [ORS 171.022](https://www.oregonlegislature.gov/bills_laws/ors/ors171.html), acts take effect January 1 of the year after passage unless they say otherwise
- [Colorado General Assembly: HB25-1090](https://leg.colorado.gov/bills/HB25-1090), total price, safe harbors, signed April 21, 2025 and effective January 1, 2026
- [Connecticut Public Act 25-44 (PDF)](https://www.cga.ct.gov/2025/ACT/PA/PDF/2025PA-00044-R00SB-00003-PA.PDF), section 1: fees in advertised prices, effective July 1, 2026, and its exceptions
- [Illinois Public Act 104-0472 (PDF)](https://www.ilga.gov/Documents/legislation/publicacts/104/PDF/104-0472.pdf), 815 ILCS 505/2MMMM: hidden and misleading fees, safe harbors and exclusions
- [CPPA: CCPA Regulations, effective October 29, 2026 (PDF)](https://cppa.ca.gov/regulations/pdf/ccpa_regs_coic.pdf), 11 CCR 7004: symmetry in choice, button prominence, dark patterns and consent
- [Directive 98/6/EC, Article 2](https://www.legislation.gov.uk/eudr/1998/6/article/2), selling price and tax-inclusive unit price
- [Directive 2011/83/EU, Article 6](https://www.legislation.gov.uk/eudr/2011/83/article/6), the tax-inclusive total price and unpaid undisclosed charges
- [Directive 2011/83/EU, Article 8](https://www.legislation.gov.uk/eudr/2011/83/article/8), the "order with obligation to pay" button
- [Directive 2011/83/EU, Article 22](https://www.legislation.gov.uk/eudr/2011/83/article/22), express consent to extra payments and default options
- [Directive (EU) 2019/2161, Article 2](https://www.legislation.gov.uk/eudr/2019/2161/article/2), Article 6a of the Price Indication Directive: the 30-day prior price
- [Directive (EU) 2019/2161, Article 4](https://www.legislation.gov.uk/eudr/2019/2161/article/4), disclosure of personalized prices
- [Directive (EU) 2019/2161, Article 7](https://www.legislation.gov.uk/eudr/2019/2161/article/7), application from May 28, 2022
- [Regulation (EU) 2022/2065 (Digital Services Act)](https://publications.europa.eu/resource/celex/32022R2065), Article 25 on interface design and Article 93 on application from February 17, 2024
- [Digital Markets, Competition and Consumers Act 2024, section 230](https://www.legislation.gov.uk/ukpga/2024/13/section/230), the UK total price in invitations to purchase, in force April 6, 2025
- [Legislative Observatory: Digital Fairness Act, 2026/0356(COD)](https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=2026/0356(COD)), the November 11, 2026 proposal and its stage

**Reference**

- [FTC: Rule on Unfair or Deceptive Fees, frequently asked questions](https://www.ftc.gov/business-guidance/resources/rule-unfair-or-deceptive-fees-frequently-asked-questions), scope, total price, exclusions, handling, platforms, post-purchase charges and fee labels
- [FTC: Bringing Dark Patterns to Light (September 2022)](https://www.ftc.gov/reports/bringing-dark-patterns-light), drip pricing, the ticketing study and the catalogue of dark patterns
- [FTC: Report shows rise in sophisticated dark patterns (September 15, 2022)](https://www.ftc.gov/news-events/news/press-releases/2022/09/ftc-report-shows-rise-sophisticated-dark-patterns-designed-trick-trap-consumers), the report's four groups of dark patterns
- [CPPA: Enforcement Advisory 2024-02 (PDF)](https://www.cppa.ca.gov/pdf/enfadvisory202402.pdf), dark patterns as effect, not intent, and the CPRA's consent definition
- [European Commission: Making your online experience fairer](https://commission.europa.eu/news-and-media/news/making-your-online-experience-fairer-2026-11-11_en), what the proposed Digital Fairness Act targets

**In practice**

- [FTC: StubHub refunding $10 million in fees (April 9, 2026)](https://www.ftc.gov/news-events/news/press-releases/2026/04/stubhub-refunding-10-million-fees-consumers-after-deceptive-ticket-pricing), ticket prices without mandatory fees in the rule's first days
- [FTC: Instacart to pay $60 million in refunds (December 18, 2025)](https://www.ftc.gov/news-events/news/press-releases/2025/12/instacart-pay-60-million-consumer-refunds-settle-ftc-lawsuit-over-allegations-it-engaged-deceptive), "free delivery" with a mandatory service fee
- [FTC: Greystar agrees to pay $24 million (December 2, 2025)](https://www.ftc.gov/news-events/news/press-releases/2025/12/greystar-agrees-pay-24-million-stop-deceptive-advertising-practices-result-ftc-colorado-lawsuit), advertised rents without mandatory fees, and the order's disclosure duties
- [FTC: Historic $2.5 billion settlement against Amazon (September 25, 2025)](https://www.ftc.gov/news-events/news/press-releases/2025/09/ftc-secures-historic-25-billion-settlement-against-amazon), the decline button and enrollment disclosures
- [FTC: Epic Games order finalized (March 14, 2023)](https://www.ftc.gov/news-events/news/press-releases/2023/03/ftc-finalizes-order-requiring-fortnite-maker-epic-games-pay-245-million-tricking-users-making), dark patterns in billing and affirmative consent before charges
