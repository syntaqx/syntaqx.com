+++
title = "Unclaimed Property & Escheatment"
nav_title = "Unclaimed Property"
description = "Unclaimed property: what counts, dormancy and owner activity, which state, gift card exemptions, due diligence, NAUPA reports, audits and the data model."
category = "Money"
order = 1911
tags = ["payments", "unclaimed-property", "escheat", "compliance", "ledger"]
+++

Any business that owes money to someone it can't reach will eventually owe it to a state. A refund check nobody cashed, a credit balance on a closed account, a seller's payout balance, a paycheck, a gift card, a deposit refund: each is property the business holds for an owner. After a dormancy period with no sign of the owner, US state law presumes it abandoned. The business must then try to reach the owner, report the property, and deliver it to the state, which holds it until the owner claims it. Every state has an unclaimed property law, and they reach businesses, nonprofits and government bodies alike ([ULC: RUUPA summary](https://www.ndlegis.gov/files/committees/66-2019/21_9394_01000appendixd.pdf)).

This page is the shared layer: what the rules have in common and what a product must record to follow them. Ledger mechanics are in [Payment States & Ledgers](/docs/money/payment-states); why escheatable balances are never revenue is in [Breakage](/docs/money/accounting#breakage); letters go through [Notifications & Consent](/docs/building-blocks/notifications); retention is [Data Retention](/docs/building-blocks/data-retention). Industry detail lives in the books: deposit accounts in [Dormancy, Escheat & Closing Accounts](/books/banking-and-lending/dormancy-and-escheat), life insurance in [Unclaimed Property and Escheat](/books/insurance/death-claims-and-unclaimed-benefits#unclaimed-property-and-escheat), securities and crypto in [Unclaimed Property](/books/investing-and-digital-assets/conversions-and-shutdowns#unclaimed-property), wages in [Uncashed Paychecks and Unclaimed Wages](/books/workforce/paying-employees#uncashed-paychecks-and-unclaimed-wages). The examples below are US state law as of December 2026. I'm not a lawyer, and this isn't legal advice: which states' rules reach your balances, and how, is a question for counsel.

## The Vocabulary

The Revised Uniform Unclaimed Property Act (RUUPA, 2016) names three parties, and most state laws use the same roles ([ULC: RUUPA summary](https://www.ndlegis.gov/files/committees/66-2019/21_9394_01000appendixd.pdf)):

- **Apparent owner:** the person the holder's records show as the owner.
- **Holder:** whoever is obligated to hold the property for the owner or pay it to them.
- **Administrator:** the state official who receives reports and property, usually the treasurer or comptroller.

**Escheat** is the delivery to the state. It's custodial: the owner keeps the right to claim, now from the state. Stripe tells its connected accounts that "there is no deadline" to recover funds from a US state ([Stripe: Unclaimed Balances FAQs for connected accounts](https://support.stripe.com/questions/unclaimed-balances-faqs-for-connected-accounts)).

## What Counts as Property

Almost any fixed amount the business owes someone outside it. NAUPA, the state administrators' association, lists refunds, customer overpayments, uncashed dividends and payroll checks, utility deposits, and gift certificates "(in some states)" among the common forms ([NAUPA: What Is Unclaimed Property](https://www.unclaimed.org/what-is-unclaimed-property/)). Delaware's definition is typical and broad: checks, deposits, credit balances, customer overpayments, gift cards, stored-value cards, security deposits, refunds, credit memos, unpaid wages, refundable unused tickets and virtual currency ([12 Del. C. 1130(21)](https://delcode.delaware.gov/title12/c011/sc02/index.html)).

What's excluded varies by state, so these are rows in a table, not assumptions:

- **Loyalty and game currency.** Delaware excludes loyalty cards given without payment that can't be redeemed for money, and game-related digital content that exists only inside a game and can't be redeemed for outside value ([12 Del. C. 1130(8), (13), (21)(c)](https://delcode.delaware.gov/title12/c011/sc02/index.html)).
- **Business-to-business balances.** North Carolina exempts credit balances owed to a North Carolina business by another business ([NC: Credit Balances and Credit Memorandum](https://www.nccash.gov/documents/forms-and-guides/guide-unclaimed-property-credit-balances-and-credit-memorandum/open)). New York's law "does not provide an exemption for business-to-business transactions" ([NY OSC: Handbook for Reporters](https://www.osc.ny.gov/files/unclaimed-funds/reporters/pdf/handbook.pdf)). Delaware says outright that nothing in its definition creates one ([12 Del. C. 1130(21)(c)](https://delcode.delaware.gov/title12/c011/sc02/index.html)).
- **Gift cards** are their own section below, because the exemptions differ most there.

A useful taxonomy already exists. The NAUPA reporting format assigns every kind of property a four-character code: `MS01` wages, payroll, salary; `MS05` customer overpayments; `MS09` credit balance, accounts receivable; `MS11` refunds due; `MS12` unredeemed gift certificates; `CK13` vendor checks; `AC01` checking accounts ([NAUPA II Standard Electronic File Format](https://unclaimed.org/wp-content/uploads/NAUPAIIStandardElectronicFileFormat-1.29.25.pdf)). My default is to tag each owed balance with its NAUPA code when it's created, so the report is a query and not a year-end classification project.

### Canceling Isn't Paying

The most common bug is treating an uncashed check or an old credit as income. Voiding a stale check returns the cash to the business's bank account, but the debt to the payee remains. New York says a holder "cannot write off open customer credit balances" without written evidence the credit was issued in error or a written disclaimer from the customer ([NY OSC: Handbook for Reporters](https://www.osc.ny.gov/files/unclaimed-funds/reporters/pdf/handbook.pdf)). North Carolina says nothing in its law permits writing off small credit balances to income or using them to offset another customer's debt ([NC: Credit Balances and Credit Memorandum](https://www.nccash.gov/documents/forms-and-guides/guide-unclaimed-property-credit-balances-and-credit-memorandum/open)).

So a void moves the amount from "check outstanding" to an unclaimed liability in the ledger, never to revenue or back to whoever funded it. Property managers, payroll providers and payout platforms all hit this: see [Unclaimed Property](/books/property-tech/trust-accounting#unclaimed-property) and [Checks Are Still Here](/books/payments/vendor-payouts#checks-are-still-here).

## Dormancy and Owner Activity

Each state sets a **dormancy period** per property type. The clock starts when the owner could first claim the money, or at the owner's last activity, whichever is later. Periods differ widely for the same property:

| Property | Delaware | Texas | California | New York |
| --- | --- | --- | --- | --- |
| Wages | 5 years after payable | 1 year | More than 1 year | |
| Customer credits and overpayments | 5 years (retail credits) | 3 years (general rule) | | 3 years from the credit's issue |
| Gift and stored-value cards | 5 years after the latest purchase, load, balance check or other owner interest | Earlier of expiry, or 3 years after issue, last use or last load (1 year if the card carries wages) | Exempt if covered by the no-expiry gift certificate law | |
| Anything not listed | Generally 5 years after the owner could demand it | 3 years | | |

Sources: [12 Del. C. 1133](https://delcode.delaware.gov/title12/c011/sc02/index.html); [Tex. Prop. Code 72.101, 72.1015, 72.1016](https://tcss.legis.texas.gov/resources/PR/htm/PR.72.htm); [Cal. CCP 1513](https://california.public.law/codes/code_of_civil_procedure_section_1513) and [1520.5](https://california.public.law/codes/code_of_civil_procedure_section_1520.5); [NY OSC: Handbook for Reporters](https://www.osc.ny.gov/files/unclaimed-funds/reporters/pdf/handbook.pdf). Blank cells are periods I didn't source for this page, not periods that don't exist.

What resets the clock matters as much as its length, and it must come from the owner:

- **Owner-directed activity counts.** Delaware lists a record the owner sends about the property, an oral communication the holder records at the time, presenting a check, and owner-directed activity in the account, including accessing the account or information about it ([12 Del. C. 1136(b)](https://delcode.delaware.gov/title12/c011/sc02/index.html)).
- **Electronic contact can count.** New York accepts an email from the owner's registered address or "a verifiable login by the owner" ([NY OSC: Handbook for Reporters](https://www.osc.ny.gov/files/unclaimed-funds/reporters/pdf/handbook.pdf)).
- **Things that happen automatically don't.** Delaware says an automatic premium loan on an insurance policy isn't owner interest, and treats an automatically renewing deposit as matured at its first maturity unless the owner agreed to the renewal ([12 Del. C. 1133(5), 1136(d)](https://delcode.delaware.gov/title12/c011/sc02/index.html)). New York counts recurring external deposits as contact only if the owner isn't lost or deceased, and tells holders to verify periodically that the customer knows about the account when those deposits are the only activity ([NY OSC](https://www.osc.ny.gov/files/unclaimed-funds/reporters/pdf/handbook.pdf)).
- **One account can keep another alive.** In Delaware, owner interest in one account counts for all of that owner's accounts with the holder ([12 Del. C. 1136(g)](https://delcode.delaware.gov/title12/c011/sc02/index.html)); California has a narrower related-account rule for deposits ([Cal. CCP 1513](https://california.public.law/codes/code_of_civil_procedure_section_1513)).
- **Returned mail is evidence.** Texas presumes abandonment only when the owner's location is also unknown to the holder ([Tex. Prop. Code 72.101](https://tcss.legis.texas.gov/resources/PR/htm/PR.72.htm)).
- **Death can start the clock.** In New York, a confirmed date of death begins the dormancy period if it hasn't otherwise started, and a holder that learns of a death in the ordinary course must try to confirm it within 90 days ([NY OSC](https://www.osc.ny.gov/files/unclaimed-funds/reporters/pdf/handbook.pdf)). Life insurance has its own death-based rules ([Death Claims & Unclaimed Benefits](/books/insurance/death-claims-and-unclaimed-benefits#unclaimed-property-and-escheat)).

The design consequence: **owner activity is a stream of typed events, not a `last_activity_at` column.** Each state's rule picks which event kinds count, and a column can't answer "was that a login or an interest credit". A product-side "dormant" status (stop statements, add friction before withdrawal) is a separate thing with its own clock; don't let it drive escheat.

## Which State Gets It

The holder doesn't choose. In *Texas v. New Jersey* (1965), the Supreme Court held that an intangible debt is "subject to escheat only by the State of the last known address of the creditor, as shown by the debtor's books and records." If there's no address, or that state's law doesn't take the property, the debtor's state of incorporation takes it, subject to a later claim by a state that proves a better right ([379 U.S. 674](https://www.law.cornell.edu/supremecourt/text/379/674)).

Three refinements:

- **Intermediaries are the debtor.** In *Delaware v. New York* (1993), brokers and other intermediaries holding unclaimed securities distributions in their own name were the relevant debtors, so unlocatable owners' funds go to the intermediary's state of incorporation ([507 U.S. 490](https://www.law.cornell.edu/supremecourt/text/507/490)). The entity whose books owe the money is the one that counts.
- **Money orders and similar instruments go to the state of purchase.** A federal statute, 12 U.S.C. 2503, gives the state where a money order, traveler's check or "similar written instrument" was bought the exclusive right to it when the issuer's records show that state ([12 U.S.C. 2503](https://www.law.cornell.edu/uscode/text/12/2503)). In *Delaware v. Pennsylvania* (February 28, 2023), the Court held MoneyGram's agent checks and teller's checks were similar enough to money orders that they "should generally escheat to the State of purchase" ([FindLaw: Delaware v. Pennsylvania](https://caselaw.findlaw.com/court/us-supreme-court/145orig.html)).
- **Some states add a third rule.** RUUPA lets the state where the transaction happened take property when the owner's address is unknown or in a non-taking state and the holder's home state doesn't take it either ([ULC: RUUPA summary](https://www.ndlegis.gov/files/committees/66-2019/21_9394_01000appendixd.pdf)). Whether a state enacted it is a row in the rules table.

The consequences for data:

- **The owner's address on the date the property became reportable is a legal record.** Keep address history with effective dates ([Effective Dating & History](/docs/database/temporal-data)), and record on each item which address you relied on.
- **Collect an address even for small balances.** With no address, everything defaults to the state of incorporation and stays open to claims from any state that later proves an address.
- **The legal entity on each balance must be explicit.** A business with several entities incorporated in different states has several fallback states.
- **For money orders and similar checks, record the state of purchase.** MoneyGram kept no records of creditor addresses for those checks ([FindLaw: Delaware v. Pennsylvania](https://caselaw.findlaw.com/court/us-supreme-court/145orig.html)), so the state of purchase was the only location on file.

## Who Holds It

The holder is whoever owes the money, which isn't always the company that runs the product:

- **A fintech's deposit account** is the sponsor bank's liability, so the bank reports ([Which State Gets It](/books/banking-and-lending/dormancy-and-escheat#which-state-gets-it)).
- **A connected account's balance at a payment provider** can be the provider's to report. Stripe reviews last contact before each cycle, treats an account as inactive after no "login, balance transactions, or contact with support" for the state's period, mails the account owner, and remits unclaimed balances to the state of the connected account's last known address. It tells platforms to reactivate or pay out those accounts first ([Stripe: Unclaimed Balances FAQs for platforms](https://support.stripe.com/questions/unclaimed-balances-faqs-for-platforms)).
- **Your own ledger balances** (store credit, wallet balances, refunds you owe, payouts you issued by check) are yours.

Outsourcing the filing doesn't move the liability. RUUPA lets holders contract with third parties to report, but the holder "remains liable" for a late, incomplete or inaccurate report ([ULC: RUUPA summary](https://www.ndlegis.gov/files/committees/66-2019/21_9394_01000appendixd.pdf)).

## Gift Cards and Stored Value

States split three ways on unredeemed gift cards:

- **Exempt.** California exempts gift certificates covered by its gift certificate law (which bans expiry dates and most fees); certificates with an expiration date bought for value are not exempt ([Cal. CCP 1520.5](https://california.public.law/codes/code_of_civil_procedure_section_1520.5)). Florida doesn't require reporting unredeemed gift certificates or credit memos at all, with a narrow exception, and says the consideration "is the property of the issuer" ([Fla. Stat. 717.1045](http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0700-0799/0717/Sections/0717.1045.html)).
- **Covered on a dormancy clock.** Delaware presumes a gift or stored-value card abandoned 5 years after the latest purchase, load, owner balance check or other owner interest, and the amount due is the issuer's maximum cost of what the card buys, not its face value ([12 Del. C. 1133(14)](https://delcode.delaware.gov/title12/c011/sc02/index.html)). Texas covers stored value cards for their unredeemed value, on the timing in the table above, and bars fees once a card is presumed abandoned ([Tex. Prop. Code 72.1016](https://tcss.legis.texas.gov/resources/PR/htm/PR.72.htm)).
- **Covered with thresholds.** Delaware doesn't require a report solely for unredeemed gift cards totaling under $5,000 face value for the period ([12 Del. C. 1143(d)](https://delcode.delaware.gov/title12/c011/sc02/index.html)).

Because the owner's address decides the state and gift card buyers are often anonymous, many card balances fall to the issuer's state of incorporation. That makes the issuing entity's domicile a design decision with money attached. States push back: Texas deems the owner of a card sold in Texas to live at the comptroller's Austin address when the seller didn't record the owner's name and address ([Tex. Prop. Code 72.1016(c)](https://tcss.legis.texas.gov/resources/PR/htm/PR.72.htm)). The data a card needs is the same either way: issue date, issuing entity, purchaser address if collected, every load, redemption and balance check, and its jurisdiction. Expiry and fee rules for the cards themselves are in [Gift Cards and Store Credit](/books/commerce/promotions-and-gift-cards#gift-cards-and-store-credit); the accounting is [Breakage](/docs/money/accounting#breakage).

## Due Diligence Letters

Before reporting, the holder must try to reach the owner. A response is owner activity: the clock restarts and the item leaves the report. Each state sets the window, the threshold and the channel:

| State | Value threshold | When | Channel |
| --- | --- | --- | --- |
| Delaware | $50 or more (any value for securities) | Not more than 120 nor less than 60 days before filing | First-class mail |
| Texas | More than $250 | At least 60 days before delivery | Mail to the last known address or email; none needed if the holder has neither |
| New York | Every owner on the report with a usable address | At least 90 days before the final report | First-class mail |
| New York | More than $1,000 | At least 60 days before the final report | Certified mail, return receipt, unless contact was made, the first-class letter came back or the address is abroad |

Sources: [12 Del. C. 1148](https://delcode.delaware.gov/title12/c011/sc02/index.html); [Tex. Prop. Code 74.1011](https://tcss.legis.texas.gov/resources/PR/htm/PR.74.htm); [NY OSC: Handbook for Reporters](https://www.osc.ny.gov/files/unclaimed-funds/reporters/pdf/handbook.pdf).

RUUPA permits electronic notices and requires the notice to identify the property, its value, how to keep it from going to the state, and the deadline to act ([ULC: RUUPA summary](https://www.ndlegis.gov/files/committees/66-2019/21_9394_01000appendixd.pdf)). Stripe publishes a sample of its letter to inactive connected accounts, which covers the inactivity, the balance and how to respond ([Stripe: Sample due diligence letter](https://support.stripe.com/questions/sample-due-diligence-letter-sent-to-inactive-connected-accounts-with-unclaimed-balances)).

These letters are legal notices, not marketing: they go on the transactional path and ignore marketing unsubscribes ([Purpose Decides Everything](/docs/building-blocks/notifications#purpose-decides-everything)). Each one is a stored record with the content as sent, the address used, the delivery result and any response, because the audit will ask for all four. A returned letter is itself evidence that the owner can't be located.

My default: make the letter easy to answer. A link to log in and confirm, or to choose a payout method, turns a response into both owner activity and a payment, and paying the money out is better than reporting it.

## The Reporting Cycle

Each state has an as-of date, a due date and a format. A product that holds balances for owners nationwide files in many states on different calendars:

| State | Reports property as of | Due | Records kept |
| --- | --- | --- | --- |
| Delaware | The 12 months before January 1 | March 1 (banks November 10, insurers December 20) | 10 years after filing |
| Texas | March 1 | July 1, delivered with the report | 10 years after the later of reportable or filed |
| California | June 30 or fiscal year end | Before November 1 | |
| New York | Varies by property | March 10 for credit balances and refunds under section 1315; October 10 for some other articles | 5 years after December 31 of the report year |

Sources: [12 Del. C. 1144, 1145](https://delcode.delaware.gov/title12/c011/sc02/index.html); [Tex. Prop. Code 74.101, 74.103, 74.301](https://tcss.legis.texas.gov/resources/PR/htm/PR.74.htm); [Cal. CCP 1530](https://california.public.law/codes/code_of_civil_procedure_section_1530); [NY OSC: Handbook for Reporters](https://www.osc.ny.gov/files/unclaimed-funds/reporters/pdf/handbook.pdf).

Common features:

- **Small items can be aggregated.** Texas and California let holders report items under $25 in aggregate without owner detail ([Tex. Prop. Code 74.101(d)](https://tcss.legis.texas.gov/resources/PR/htm/PR.74.htm); [Cal. CCP 1530(b)](https://california.public.law/codes/code_of_civil_procedure_section_1530)).
- **The format is shared.** All 50 states have used the NAUPA standard electronic file format since 2004; NAUPA II is current and NAUPA III is in development ([NAUPA: Standard Electronic File Format](https://www.unclaimed.org/reporting/naupa-standard-electronic-file-format/)). It's a fixed-width file of 625-byte records: a holder record, one property record per item, additional-owner, securities and tangible records, and a summary ([NAUPA II format](https://unclaimed.org/wp-content/uploads/NAUPAIIStandardElectronicFileFormat-1.29.25.pdf)).
- **The property record says what you must have kept.** The owner's name, last known address ("even if the mail has been returned"), SSN or EIN, date of birth, the property type code, the amount before deductions, and a starting transaction date: the last deposit or withdrawal, the date mail was returned, or the date the property became payable ([NAUPA II format](https://unclaimed.org/wp-content/uploads/NAUPAIIStandardElectronicFileFormat-1.29.25.pdf)). If the product can't produce those fields per item, it can't file.
- **Filing is electronic.** RUUPA bars states from requiring paper reports ([ULC: RUUPA summary](https://www.ndlegis.gov/files/committees/66-2019/21_9394_01000appendixd.pdf)), and in Texas the property is delivered with the report ([Tex. Prop. Code 74.301](https://tcss.legis.texas.gov/resources/PR/htm/PR.74.htm)).

Remitting is a ledger event: debit the unclaimed liability, credit cash, and record the state, report and item IDs on the entry. The customer-facing record stays. An escheated balance shows as "sent to [state] on [date]" with a link to that state's claim site, because support will get the call.

## Audits and Voluntary Disclosure

States audit holders, and the audits look far back:

- **Ten years or more.** Delaware bars examinations of duties that arose more than 10 years before the examination notice, except for fraud or willful misrepresentation ([12 Del. C. 1172(h)](https://delcode.delaware.gov/title12/c011/sc02/index.html)). New York reaches back 10 years plus the dormancy period: 13 years for uncashed wage, refund and payables checks ([NY OSC](https://www.osc.ny.gov/files/unclaimed-funds/reporters/pdf/handbook.pdf)).
- **Missing records get estimated.** If a holder didn't keep the required records, Delaware's administrator "may determine the amount of property due using a reasonable method of estimation" ([12 Del. C. 1176](https://delcode.delaware.gov/title12/c011/sc02/index.html)). Gaps in old data turn into extrapolated liabilities.
- **Interest and penalties.** Delaware charges interest at 0.5% a month on unpaid amounts, capped at 50%. A late report adds a penalty of up to 50% of the amount or $100 a day capped at $5,000, whichever is less, and willful evasion adds $1,000 a day up to $25,000 plus 25% of the unreported property ([12 Del. C. 1183, 1184](https://delcode.delaware.gov/title12/c011/sc02/index.html)).

Coming forward first costs less. Delaware's voluntary disclosure agreements, run by the Secretary of State, waive interest and penalties for holders that disclose in good faith, and the State Escheator generally can't open a new examination until the Secretary of State has invited the holder into that program ([12 Del. C. 1172(a), 1173](https://delcode.delaware.gov/title12/c011/sc02/index.html)). New York has run a voluntary compliance program since 1985 that lets holders report "free of interest and penalties," but a holder becomes ineligible once contacted about an audit ([NY OSC](https://www.osc.ny.gov/files/unclaimed-funds/reporters/pdf/handbook.pdf)).

What an auditor asks for is what the system should already hold: every outstanding check and credit with its dates, the owner and address relied on, each due diligence letter and response, each report as filed and each remittance. That includes items that were never reported: Delaware requires records of them sufficient to show why, and once a holder is under examination or enters voluntary disclosure, it must keep records reaching back 10 years plus the dormancy period ([12 Del. C. 1145](https://delcode.delaware.gov/title12/c011/sc02/index.html)). Texas lets the comptroller set the liability from "the best information available" when records are incomplete ([Tex. Prop. Code 74.103(d)](https://tcss.legis.texas.gov/resources/PR/htm/PR.74.htm)). Retention for these records follows the longest rule ([Retention Schedules by Record Type](/docs/building-blocks/data-retention#retention-schedules-by-record-type)), so plan for 10 years plus dormancy, not the filing-based minimums in the table above.

## Modeling It

Four pieces: the rules as versioned data ([Rules as Data](/docs/building-blocks/rules-as-data)), every owed balance with its owner and type, owner activity as typed events, and one row per item per escheat cycle. Amounts are integer minor units ([Money & Amounts](/docs/money/amounts)); the balance itself lives in the ledger.

```sql
-- State law per jurisdiction and property type, effective-dated.
CREATE TABLE unclaimed_property_rules (
  id                   UUID PRIMARY KEY DEFAULT uuidv7(),
  jurisdiction         TEXT NOT NULL,          -- 'US-DE', 'US-TX', ...
  property_type        TEXT NOT NULL,          -- NAUPA code: 'MS01', 'MS05', 'MS12', 'CK13'
  dormancy_years       INTEGER,                -- NULL when exempt
  exempt               BOOLEAN NOT NULL DEFAULT FALSE,
  activity_kinds       TEXT[] NOT NULL,        -- owner_activity kinds that reset the clock
  requires_location_unknown BOOLEAN NOT NULL DEFAULT FALSE,
  as_of                TEXT NOT NULL,          -- 'MM-DD'
  report_due           TEXT NOT NULL,          -- 'MM-DD'
  notice_min_amount    BIGINT,                 -- minor units
  notice_window_days   INT4RANGE,              -- days before filing or delivery
  notice_channels      TEXT[] NOT NULL,        -- 'mail', 'email', 'certified_mail'
  aggregate_below      BIGINT,
  statute_ref          TEXT NOT NULL,
  valid_during         DATERANGE NOT NULL,
  EXCLUDE USING gist (jurisdiction WITH =, property_type WITH =, valid_during WITH &&)
);

-- Anything owed to someone outside the business.
CREATE TABLE owed_balances (
  id                   UUID PRIMARY KEY DEFAULT uuidv7(),
  holder_entity_id     UUID NOT NULL REFERENCES legal_entities (id),  -- whose books owe it
  owner_party_id       UUID NOT NULL REFERENCES parties (id),
  property_type        TEXT NOT NULL,          -- NAUPA code, set at creation
  ledger_account_id    UUID NOT NULL REFERENCES ledger_accounts (id),
  source_ref           TEXT NOT NULL,          -- the check, credit memo, card or payout
  purchase_jurisdiction TEXT,                  -- money orders and similar instruments
  payable_on           DATE NOT NULL,          -- when the owner could first demand it
  currency             TEXT NOT NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- What the owner did, typed, so each state's definition can be applied.
CREATE TABLE owner_activity (
  id                   UUID PRIMARY KEY DEFAULT uuidv7(),
  owner_party_id       UUID NOT NULL REFERENCES parties (id),
  owed_balance_id      UUID REFERENCES owed_balances (id),  -- NULL: applies to the owner
  kind                 TEXT NOT NULL CHECK (kind IN ('login', 'owner_transaction',
                         'written_contact', 'email_from_registered_address',
                         'recorded_call', 'balance_check', 'check_presented',
                         'due_diligence_response', 'returned_mail', 'death_confirmed')),
  occurred_at          TIMESTAMPTZ NOT NULL,
  source_ref           TEXT NOT NULL
);

-- One balance through one escheat cycle.
CREATE TABLE escheat_items (
  id                   UUID PRIMARY KEY DEFAULT uuidv7(),
  owed_balance_id      UUID NOT NULL REFERENCES owed_balances (id),
  rule_id              UUID NOT NULL REFERENCES unclaimed_property_rules (id),
  jurisdiction         TEXT NOT NULL,
  jurisdiction_basis   TEXT NOT NULL CHECK (jurisdiction_basis IN ('owner_address',
                         'holder_domicile', 'purchase_state', 'transaction_state')),
  address_id           UUID REFERENCES party_addresses (id),  -- the address relied on
  last_activity_id     UUID REFERENCES owner_activity (id),
  presumed_abandoned_on DATE NOT NULL,
  report_due_on        DATE NOT NULL,
  notice_message_id    UUID REFERENCES messages (id),
  amount               BIGINT,                 -- set when the report is built
  report_id            UUID,                   -- the filing, archived as sent
  remittance_txn_id    UUID REFERENCES ledger_transactions (id),
  status               TEXT NOT NULL CHECK (status IN ('candidate', 'noticed',
                         'owner_responded', 'paid_to_owner', 'reported', 'remitted',
                         'claimed_from_state')),
  UNIQUE (owed_balance_id, report_due_on)
);
```

The dates follow from a rule: the dormancy period runs from the later of payable and last owner activity, and the item lands in the first report whose as-of date falls on or after that. With Texas's rule, a balance whose owner last acted on March 15, 2023 is presumed abandoned March 15, 2026, misses the March 1, 2026 cut-off, and is due July 1, 2027, the same result as the banking volume's [worked example](/books/banking-and-lending/dormancy-and-escheat#worked-numbers-one-quiet-account).

```go tab="Go"
type Rule struct {
	DormancyYears int
	AsOf, Due     MonthDay // e.g. Texas: AsOf {3, 1}, Due {7, 1}
}

type MonthDay struct {
	Month time.Month
	Day   int
}

func (md MonthDay) In(year int) time.Time {
	return time.Date(year, md.Month, md.Day, 0, 0, 0, 0, time.UTC)
}

// PresumedAbandoned starts the clock at the later of payable and the last
// qualifying owner activity (zero if none). States differ on "after" versus
// "more than"; pin each in tests. A Feb 29 start rolls to Mar 1 here.
func (r Rule) PresumedAbandoned(payableOn, lastOwnerActivity time.Time) time.Time {
	start := payableOn
	if lastOwnerActivity.After(start) {
		start = lastOwnerActivity
	}
	return start.AddDate(r.DormancyYears, 0, 0)
}

// ReportDue is the deadline of the first report whose as-of date is on or
// after the presumption.
func (r Rule) ReportDue(presumed time.Time) time.Time {
	asOf := r.AsOf.In(presumed.Year())
	if asOf.Before(presumed) {
		asOf = r.AsOf.In(presumed.Year() + 1)
	}
	due := r.Due.In(asOf.Year())
	if !due.After(asOf) {
		due = r.Due.In(asOf.Year() + 1) // Delaware: as of Dec 31, due Mar 1
	}
	return due
}
```

```rust tab="Rust"
use chrono::{Datelike, Months, NaiveDate};

pub struct Rule {
    pub dormancy_years: u32,
    pub as_of: (u32, u32), // (month, day); Texas: (3, 1)
    pub due: (u32, u32),   // Texas: (7, 1)
}

fn on(year: i32, (month, day): (u32, u32)) -> NaiveDate {
    NaiveDate::from_ymd_opt(year, month, day).expect("valid rule date")
}

impl Rule {
    /// Starts the clock at the later of payable and the last qualifying owner
    /// activity. States differ on "after" versus "more than"; pin each in
    /// tests. A Feb 29 start clamps to Feb 28 here.
    pub fn presumed_abandoned(&self, payable_on: NaiveDate, last_owner_activity: Option<NaiveDate>) -> NaiveDate {
        let start = last_owner_activity.map_or(payable_on, |a| a.max(payable_on));
        start + Months::new(12 * self.dormancy_years)
    }

    /// The deadline of the first report whose as-of date is on or after the presumption.
    pub fn report_due(&self, presumed: NaiveDate) -> NaiveDate {
        let mut as_of = on(presumed.year(), self.as_of);
        if as_of < presumed {
            as_of = on(presumed.year() + 1, self.as_of);
        }
        let mut due = on(as_of.year(), self.due);
        if due <= as_of {
            due = on(as_of.year() + 1, self.due); // Delaware: as of Dec 31, due Mar 1
        }
        due
    }
}
```

How it runs:

1. **Every owed balance is created with its owner, entity, NAUPA type and payable date,** including voided checks, which become balances rather than disappearing.
2. **Every owner action writes `owner_activity`;** actions the business takes on its own never do.
3. **A nightly job** resolves each balance's jurisdiction from the address in force, picks the rule version, and opens `escheat_items` as candidates ahead of each report.
4. **The due diligence run** sends letters by each rule's window and threshold through the notification system and records responses as owner activity. A response, or paying the owner, closes the item.
5. **The report** is generated per state in NAUPA format from the items, archived as filed, and remitted with one ledger transaction per report that references each item.
6. **An owner who turns up later** is sent to the state's claim process; the item's history says which state, when and how much.

## My Default

- **Pay it back before it's unclaimed.** Refund to the original payment method where possible, and push small credit balances back to customers on account closure. Money that moves electronically rarely sits for years; a mailed check often does.
- **Tag at creation, not at year end.** Owner, entity, address, NAUPA type and payable date on every balance from day one.
- **Treat the rules as data you don't own.** Counsel or a filing vendor supplies them; the product applies them and records which version decided.
- **Report even when it hurts.** If a past gap turns up, voluntary disclosure costs less than an audit's estimation, interest and penalties.

## Checklist

- **Every amount owed to an outsider is an owed balance** with holder entity, owner, NAUPA property type, payable date and a ledger account; voids move it to an unclaimed liability, never to revenue.
- **Owner activity is typed events,** separate from product-side dormancy and from anything the business does to the account.
- **Address history is effective-dated,** and each escheat item records the address and the priority rule that decided its state.
- **Rules are versioned per jurisdiction and property type,** with exemptions (gift cards, loyalty, business-to-business) as rows.
- **Due diligence letters are transactional notices,** stored as sent, with delivery results and responses, and a response restarts the clock or pays the owner.
- **Reports are generated per state in NAUPA format,** archived as filed, and remitted with ledger transactions that reference each item.
- **Escheated balances stay visible to support,** with the state and date and a pointer to the state's claim process.
- **Records cover the audit lookback,** 10 years plus dormancy, not just the statutory retention minimum.

## References

**Regulation**

- [Texas v. New Jersey, 379 U.S. 674 (1965)](https://www.law.cornell.edu/supremecourt/text/379/674), the last-known-address and state-of-incorporation priority rules
- [Delaware v. New York, 507 U.S. 490 (1993)](https://www.law.cornell.edu/supremecourt/text/507/490), intermediaries holding securities distributions as the relevant debtors
- [Delaware v. Pennsylvania (2023), via FindLaw](https://caselaw.findlaw.com/court/us-supreme-court/145orig.html), MoneyGram agent checks and teller's checks as similar written instruments that escheat to the state of purchase
- [12 U.S.C. 2503](https://www.law.cornell.edu/uscode/text/12/2503), money orders, traveler's checks and similar instruments escheat to the state of purchase
- [12 Del. C. Chapter 11, Subchapter II](https://delcode.delaware.gov/title12/c011/sc02/index.html), Delaware's definitions and exclusions, dormancy periods, owner interest, gift card threshold and valuation, report dates, owner notice, record retention, examinations and estimation, voluntary disclosure, interest and penalties
- [Tex. Prop. Code Chapter 72](https://tcss.legis.texas.gov/resources/PR/htm/PR.72.htm), Texas's three-year general rule, one-year wage rule and stored value card rule, including the deemed address for anonymous cards
- [Tex. Prop. Code Chapter 74](https://tcss.legis.texas.gov/resources/PR/htm/PR.74.htm), the July 1 report and delivery, aggregation under $25, owner notice over $250, 10-year record retention and liability from incomplete records
- [Cal. Code Civ. Proc. 1513](https://california.public.law/codes/code_of_civil_procedure_section_1513), California's one-year wage rule and related-account rule
- [Cal. Code Civ. Proc. 1520.5](https://california.public.law/codes/code_of_civil_procedure_section_1520.5), the gift certificate exemption
- [Cal. Code Civ. Proc. 1530](https://california.public.law/codes/code_of_civil_procedure_section_1530), the November 1 report as of June 30 and aggregation under $25
- [Fla. Stat. 717.1045](http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0700-0799/0717/Sections/0717.1045.html), Florida's exemption for unredeemed gift certificates and credit memos

**Reference**

- [NAUPA: What Is Unclaimed Property](https://www.unclaimed.org/what-is-unclaimed-property/), common forms of unclaimed property
- [Uniform Law Commission: The Revised Uniform Unclaimed Property Act (2016), a summary](https://www.ndlegis.gov/files/committees/66-2019/21_9394_01000appendixd.pdf), owner, holder and administrator, the three priority rules, notice contents, electronic reporting and holder liability for third-party filers
- [NY Office of the State Comptroller: Handbook for Reporters of Unclaimed Funds](https://www.osc.ny.gov/files/unclaimed-funds/reporters/pdf/handbook.pdf), no business-to-business exemption, credit balance write-offs, electronic contact, deceased owners, due diligence mailings, report dates, record retention, reach back and voluntary compliance
- [NC Department of State Treasurer: Credit Balances and Credit Memorandum](https://www.nccash.gov/documents/forms-and-guides/guide-unclaimed-property-credit-balances-and-credit-memorandum/open), the business-to-business exemption and no small-balance write-offs

**Specifications**

- [NAUPA: Standard Electronic File Format](https://www.unclaimed.org/reporting/naupa-standard-electronic-file-format/), adoption by all 50 states since 2004, NAUPA II and NAUPA III
- [NAUPA II Standard Electronic File Format](https://unclaimed.org/wp-content/uploads/NAUPAIIStandardElectronicFileFormat-1.29.25.pdf), record types, the 625-byte layout, property record fields and property type codes

**In practice**

- [Stripe: Unclaimed Balances FAQs for platforms](https://support.stripe.com/questions/unclaimed-balances-faqs-for-platforms), inactivity, outreach, remittance to the connected account's state and what platforms can do first
- [Stripe: Unclaimed Balances FAQs for connected accounts](https://support.stripe.com/questions/unclaimed-balances-faqs-for-connected-accounts), claiming from the state after remittance, with no deadline
- [Stripe: Sample due diligence letter](https://support.stripe.com/questions/sample-due-diligence-letter-sent-to-inactive-connected-accounts-with-unclaimed-balances), the letter sent to inactive connected accounts
