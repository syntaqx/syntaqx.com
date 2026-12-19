+++
title = "Tax Information Reporting"
nav_title = "Tax Reporting"
description = "What a product that pays people owes tax authorities: W-9 and W-8 forms, TIN matching, backup withholding, the right 1099, IRIS and state filing, and DAC7."
category = "Money"
order = 1910
tags = ["payments", "tax", "form-1099", "backup-withholding", "tin-matching", "dac7", "payouts"]
+++

A product that pays people becomes an information reporter. A marketplace paying hosts, a SaaS company paying affiliates, a property manager paying plumbers, a creator platform sharing ad revenue and a broker paying interest all owe the same things: collect the payee's tax identity before paying, withhold when it's missing or wrong, and tell the tax authority and the payee what was paid each year. The money movement is the easy part. The reporting is what audits and penalties look at.

This page is the shared, industry-neutral layer. Sales tax and VAT charged to buyers are in [Sales Tax & VAT](/docs/money/sales-tax); payroll W-2s are in the Workforce volume's [Year-End & W-2s](/books/workforce/year-end-and-w2s). Payouts sit on [Payment States & Ledgers](/docs/money/payment-states), withholding posts through [Accounting & Revenue Recognition](/docs/money/accounting), and revenue shares that feed these forms are in [Commissions & Revenue Share](/docs/money/commissions-and-revenue-share). I'm not a tax adviser or a lawyer: which forms a business owes, and for whom, is a question for a tax professional, and the thresholds below changed twice in two years. The system's job is to make their answers configurable and every past answer reproducible.

## The Payment Decides the Form

Which US form a payee gets depends on what was paid, how, and in what capacity the platform paid it:

| Form | What it reports | 2026 threshold | To payee | To IRS (electronic) |
| --- | --- | --- | --- | --- |
| **1099-NEC** | Nonemployee compensation: contractors, freelancers, commissions | $2,000 | January 31 | January 31 |
| **1099-MISC** | Rents, royalties ($10), other income, medical payments, gross proceeds to attorneys ($600) | $2,000 unless noted | January 31 (February 15 for boxes 8 and 10) | March 31 |
| **1099-K** | Card payments settled by a merchant acquirer; marketplace and payment-app payments settled by a third party settlement organization | All amounts for cards; over $20,000 and over 200 transactions for networks | January 31 | March 31 |
| **1099-INT** | Interest paid, such as on balances or deposits | $10 | January 31 | March 31 |
| **1099-B, 1099-DA** | Broker proceeds from securities and digital assets | All amounts (1099-B); see the form's instructions (1099-DA) | February 15 | March 31 |
| **1042-S** | US-source income paid to foreign persons, and tax withheld | Any | March 15 | March 15 |

The thresholds and dates are from IRS [Publication 1099](https://www.irs.gov/publications/p1099) and the due date table in [Publication 5718](https://www.irs.gov/pub/irs-pdf/p5718.pdf); the February 15 recipient date for 1099-B, 1099-DA and 1099-MISC boxes 8 and 10 is in the [General Instructions for Certain Information Returns](https://www.irs.gov/instructions/i1099gi). A date on a weekend or holiday moves to the next business day: for tax year 2025, the 1099-NEC was due February 2, 2026, and those February 15 statements February 17, 2026 (same instructions). Brokers' composite 1099s are in the Investing volume's [The 1099 Composite](/books/investing-and-digital-assets/statements-and-tax-forms#the-1099-composite).

Three rules decide most cases:

- **The method can move the form to someone else.** Payments by card or through a third party network "must be reported on Form 1099-K by the payment settlement entity" and "are not subject to reporting on Form 1099-MISC or Form 1099-NEC" ([Instructions for Forms 1099-MISC and 1099-NEC](https://www.irs.gov/instructions/i1099mec)). That holds even when the payee is under the 1099-K threshold: the threshold "is disregarded" when deciding which section a payment falls under ([Instructions for Form 1099-K](https://www.irs.gov/instructions/i1099k)). A vendor paid partly by ACH and partly by card gets a 1099-NEC for the ACH part only. Card payouts are in the Payments volume's [Vendor Payouts](/books/payments/vendor-payouts#tax-w-9s-tin-matching-and-1099s).
- **The payee's classification can remove it.** Payments to corporations generally aren't reported on 1099-NEC or 1099-MISC, but the exemption "does not apply to payments for legal services" or "for medical or health care services" (same instructions).
- **The capacity can add a second form.** A platform that settles fans' payments to a creator as a third party settlement organization files a 1099-K, and the ad share it pays as its own payer goes on a 1099-MISC. One payee, two forms ([Information Returns: 1099-K, 1099-MISC and 1042-S](/books/user-generated-platforms/paying-creators-and-sellers#information-returns-1099-k-1099-misc-and-1042-s)).

Each form is filed by one legal entity, the **payer of record**, and its name and TIN go on the form. A property manager paying a vendor from an owner's trust account has to record which entity paid ([Paying Vendors](/books/property-tech/vendors-and-payables#paying-vendors)). My rule: every payment row carries the payer entity, the form and box it counts toward, and the method, decided when the payment is created, not reconstructed in January.

## Thresholds Are Dated Data

Thresholds change by tax year, sometimes retroactively, so they live in a table keyed by form, box and tax year, never in code.

**The $600 to $2,000 change.** For tax years beginning after 2025, the threshold for 1099-NEC, most 1099-MISC boxes and the backup withholding that goes with them "increased to $2,000 and may be adjusted for inflation beginning in calendar year 2027" ([Instructions for Forms 1099-MISC and 1099-NEC](https://www.irs.gov/instructions/i1099mec)). Royalties stay at $10 and gross proceeds paid to attorneys at $600.

**The 1099-K threshold history.** Third party settlement organizations (marketplaces, payment apps) have seen the threshold change on paper four times since 2021:

| Tax year | Threshold as announced at the time | Source |
| --- | --- | --- |
| 2023 and earlier | Over $20,000 and over 200 transactions; the American Rescue Plan's $600 was delayed | [FS-2023-27](https://www.irs.gov/newsroom/irs-announces-2023-form-1099-k-reporting-threshold-delay-for-third-party-platform-payments-plans-for-a-5000-threshold-in-2024-to-phase-in-implementation), [IR-2024-33](https://www.irs.gov/newsroom/irs-revises-and-updates-frequently-asked-questions-about-form-1099-k) |
| 2024 | More than $5,000 | [Notice 2024-85](https://www.irs.gov/irb/2024-51_IRB) |
| 2025 | More than $2,500 | Notice 2024-85 |
| 2026 and after | More than $600 | Notice 2024-85 |
| All of the above, as of October 23, 2025 | Over $20,000 and over 200 transactions, "retroactively reinstated" by the One Big Beautiful Bill Act | [IR-2025-107](https://www.irs.gov/newsroom/irs-issues-faqs-on-form-1099-k-threshold-under-the-one-big-beautiful-bill-dollar-limit-reverts-to-20000) |

Platforms that built for $600 had to switch back. Card transactions settled by a merchant acquirer are reported in "all amounts," with no threshold ([Publication 1099](https://www.irs.gov/publications/p1099)), and the 1099-K reports the gross "without regard to any adjustments for credits, cash equivalents, discount amounts, fees, refunded amounts," with a box per month ([Instructions for Form 1099-K](https://www.irs.gov/instructions/i1099k)).

**States set their own.** Stripe's state table for 2026 lists 1099-K thresholds of $600 in Maryland, Massachusetts, Montana, Virginia and the District of Columbia, $1,000 and 4 transactions in Illinois, $1,000 in New Jersey, $2,000 in Vermont and $2,500 in Arkansas, and a $0 threshold in states that want the form only when state tax was withheld ([Stripe: 1099-K state requirements](https://docs.stripe.com/connect/1099-k)). A payee can be below the federal threshold and still owe a state-only form. So the threshold table has a jurisdiction column, and each form is decided per jurisdiction.

**Withholding overrides thresholds.** A form is due for every payee with backup withholding "regardless of the amount of the payment" ([Instructions for Forms 1099-MISC and 1099-NEC](https://www.irs.gov/instructions/i1099mec)).

## Collect the Form Before the First Payment

Every payee gives a tax certification before they're payable: a **Form W-9** from a US person, a **Form W-8** from a foreign one. The certification is the gate. A payee without it is either not payable or paid with backup withholding, never paid as if it had arrived.

**The W-9.** Under penalties of perjury, the payee certifies that "the payee's TIN is correct," that they're not subject to backup withholding for underreporting, that they're a US person, and that any FATCA code is correct ([Instructions for the Requester of Form W-9](https://www.irs.gov/instructions/iw9)). A payer may rely on an exempt payee code unless it knows the code is wrong. Store every field, not only the TIN:

- **The name line exactly as written.** That's the name the IRS matches against the TIN.
- **Business name, federal tax classification, exempt payee code, FATCA code, address,** the form revision and the signature date. The classification decides reportability (a corporation is generally exempt).
- **The TIN, vaulted.** A sole proprietor's TIN is often their Social Security number, so it gets the classification, encryption and masking of the most sensitive field you hold ([Classify Every Field](/docs/security/sensitive-data#classify-every-field)).

**An onboarding form is a substitute W-9.** It's allowed if it's substantially similar to the official form and carries the same certifications. An electronic one must ensure "the information received is the information sent," produce a hard copy if the IRS asks, and take an electronic signature under penalties of perjury as the final entry (same instructions). It may not bundle the certification with unrelated terms. The signature ceremony is the one in [Electronic Signatures & Records](/docs/compliance/electronic-signatures).

**The W-8.** A foreign individual gives a W-8BEN, an entity a W-8BEN-E, to the payer, never to the IRS ([About Form W-8BEN](https://www.irs.gov/forms-pubs/about-form-w-8-ben)). Unlike a W-9, it expires: it stays in effect through "the last day of the third succeeding calendar year," and the payee must report a change in circumstances "within 30 days" ([Instructions for Form W-8BEN](https://www.irs.gov/instructions/iw8ben)). A form signed March 10, 2026 expires December 31, 2029. Payees receiving income reportable on Form 1042-S generally must also give a foreign TIN.

**Profiles are effective-dated.** A payee moves countries, converts from sole proprietor to LLC, or lets a W-8 lapse. Each certification is a new row with a validity range, never an update, and each payment records which profile applied on its date ([Effective Dating & History](/docs/database/temporal-data)). An expiry sweep asks for a new W-8 before it lapses.

## TIN Matching

The IRS's TIN Matching program checks a name and TIN pair before you file. It "is only for payers and their authorized agents that submit information returns," and needs an IRS account and a listing in the Payer Account File ([IRS: TIN Matching](https://www.irs.gov/tax-professionals/taxpayer-identification-number-tin-matching)). [Publication 2108](https://www.irs.gov/pub/irs-pdf/p2108.pdf) (Rev. 11-2024) sets the limits:

- **Interactive:** groups of up to 25 pairs, with a limit of 9,999 requests per user ID per 24 hours.
- **Bulk:** a text file of up to 100,000 pairs, answered within 24 hours to a secure mailbox, downloadable for 30 days and purged 3 days after access.
- **Results:** a code per pair, from 0 (match) through 3 (doesn't match) to 8, with codes for missing, unissued, invalid and duplicate requests.
- **Abuse guard:** the same TIN with various names, or the reverse, suspends access for 96 hours after four attempts.

My default is to match at onboarding, before the first payment, and again whenever the name or TIN changes. A mismatch then costs an email to the payee instead of an IRS notice a year later. The result is a status on the tax profile (pending, matched, mismatched), and a mismatch asks the payee to correct the W-9.

## Backup Withholding

Backup withholding is the payer withholding income tax from a payee who can't be identified. The payer withholds "at the current rate of 24 percent" when the payee hasn't given a correct TIN, or has underreported interest and dividends, and it applies to "most kinds of payments reported on Forms 1099 and W-2G" ([IRS: Backup Withholding](https://www.irs.gov/businesses/small-businesses-self-employed/backup-withholding)). A payment by a third party settlement organization is "potentially subject to section 3406 backup withholding" too ([Instructions for Form 1099-K](https://www.irs.gov/instructions/i1099k)).

The triggers, each with its own clock:

- **No TIN, or an obviously wrong one.** The payer "must begin backup withholding on all reportable payments immediately," and makes up to three solicitations for the TIN: initial, first annual and second annual ([Backup Withholding "B" Program](https://www.irs.gov/businesses/small-businesses-self-employed/backup-withholding-b-program)). The initial one comes when the account opens. The first annual one is due by December 31 of that year, or January 31 of the next for an account opened in December, and the second by December 31 of the following year ([Publication 1281](https://www.irs.gov/pub/irs-pdf/p1281.pdf), question 20).
- **An IRS notice of a mismatch.** After filing, the IRS sends a CP2100 (to payers with 50 or more erroneous returns) or a CP2100A (fewer). [Publication 1281](https://www.irs.gov/pub/irs-pdf/p1281.pdf) gives the payer 15 business days from the notice date or receipt, whichever is later, to send the payee a first "B" notice with a W-9. Withholding must start "no later than 30 business days" after receipt if no certified W-9 comes back, and stop within 30 calendar days after one does.
- **A second notice within three calendar years.** The second "B" notice goes without a W-9, because only validation from the Social Security Administration or the IRS (a copy of the Social Security card, or IRS Letter 147C for an EIN) cures it. Generally a payer doesn't send a "B" notice more than twice in three calendar years for one account.

Withheld amounts are a liability, not the payer's money. They're reported on Form 945, the annual return for withholding "from nonpayroll payments," due February 1, 2027 for 2026, with deposits that can't be combined with payroll's Form 941 deposits ([Instructions for Form 945](https://www.irs.gov/instructions/i945)). In the ledger, a withheld payout is three entries: the gross owed to the payee, the amount moved to a backup withholding liability account, and the net paid. The 1099 reports the gross in its income box and the withholding in box 4. The Workforce volume works the clocks through a real calendar in [B-Notices and Their Clocks](/books/workforce/contractors-and-1099s#b-notices-and-their-clocks).

My default is to treat each withholding episode as a dated case: why it started, the notice behind it, every Publication 1281 deadline computed on a business-day calendar, the cure document and the stop date ([Deadlines Are Computed and Stored](/docs/building-blocks/rules-as-data#deadlines-are-computed-and-stored)). A boolean `backup_withholding` on the payee can't answer "why did you withhold from my March payout?"

## The Data Model

Four tables carry the whole lifecycle. They extend whatever `payees` and ledger tables the product already has.

```sql
CREATE TABLE payee_tax_profiles (           -- every certification received, never updated
  id                  UUID PRIMARY KEY DEFAULT uuidv7(),
  payee_id            UUID NOT NULL REFERENCES payees (id),
  form_kind           TEXT NOT NULL CHECK (form_kind IN ('w9', 'w8ben', 'w8ben_e', 'w8_other')),
  name_line           TEXT NOT NULL,          -- exactly as certified: the name the IRS matches
  business_name       TEXT,
  tax_classification  TEXT NOT NULL,          -- 'individual', 'c_corporation', 'llc_p', ...
  exempt_payee_code   TEXT,
  tin_kind            TEXT NOT NULL CHECK (tin_kind IN ('ssn', 'ein', 'itin', 'foreign', 'none')),
  tin_token           TEXT,                   -- vaulted; never the raw TIN
  residence_country   TEXT NOT NULL,          -- ISO 3166-1 alpha-2
  treaty_claim        JSONB,                  -- article, income type, rate, from a W-8
  tin_match_status    TEXT NOT NULL DEFAULT 'pending'
                        CHECK (tin_match_status IN ('pending', 'matched', 'mismatched', 'not_applicable')),
  signed_at           TIMESTAMPTZ,            -- null: not certified, withhold
  expires_on          DATE,                   -- W-8: December 31 of the third succeeding year
  valid_during        TSTZRANGE NOT NULL,
  document_id         UUID NOT NULL REFERENCES documents (id),   -- the signed form as rendered
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE withholding_cases (            -- why withholding started, and when it stops
  id                  UUID PRIMARY KEY DEFAULT uuidv7(),
  payee_id            UUID NOT NULL REFERENCES payees (id),
  reason              TEXT NOT NULL CHECK (reason IN ('missing_tin', 'not_certified',
                        'b_notice_first', 'b_notice_second', 'underreporting')),
  rate_bps            INTEGER NOT NULL,       -- 2400 for US backup withholding
  notice_received_on  DATE,                   -- the CP2100 or CP2100A
  deadlines           JSONB NOT NULL DEFAULT '{}',  -- computed and stored, per Pub 1281
  withhold_during     DATERANGE NOT NULL,     -- open-ended until cured
  cure_document_id    UUID REFERENCES documents (id)
);

CREATE TABLE reportable_payments (          -- one row per payment that counts toward a form
  id                  UUID PRIMARY KEY DEFAULT uuidv7(),
  payer_entity_id     UUID NOT NULL REFERENCES legal_entities (id),
  payee_id            UUID NOT NULL REFERENCES payees (id),
  tax_profile_id      UUID REFERENCES payee_tax_profiles (id),  -- in force on paid_at
  paid_at             TIMESTAMPTZ NOT NULL,
  tax_year            SMALLINT NOT NULL,      -- from paid_at in the payer's zone
  form                TEXT NOT NULL,          -- '1099_nec', '1099_misc', '1099_k', '1042_s', 'none'
  box                 TEXT NOT NULL,          -- '1a', '1', '3', '10', ...
  gross_minor         BIGINT NOT NULL,
  withheld_minor      BIGINT NOT NULL DEFAULT 0,
  currency            TEXT NOT NULL,
  payment_method      TEXT NOT NULL,          -- 'ach', 'check', 'card', 'third_party_network', ...
  source_country      TEXT,                   -- where services were performed, for foreign payees
  ledger_entry_id     UUID NOT NULL REFERENCES ledger_entries (id)
);

CREATE TABLE tax_forms (                    -- one per payer, payee, form, year and version
  id                  UUID PRIMARY KEY DEFAULT uuidv7(),
  payer_entity_id     UUID NOT NULL REFERENCES legal_entities (id),
  payee_id            UUID NOT NULL REFERENCES payees (id),
  tax_year            SMALLINT NOT NULL,
  form                TEXT NOT NULL,
  tax_profile_id      UUID NOT NULL REFERENCES payee_tax_profiles (id),  -- name and TIN reported
  boxes               JSONB NOT NULL,         -- {"1a": 600000, "4": 0, "states": [...]}
  status              TEXT NOT NULL CHECK (status IN ('draft', 'final', 'filed', 'accepted',
                        'rejected', 'superseded')),
  corrects_form_id    UUID REFERENCES tax_forms (id),
  irs_record_id       TEXT,                   -- IRIS ReceiptID|SubmissionID|RecordID
  furnished_via       TEXT CHECK (furnished_via IN ('mail', 'electronic')),
  furnished_at        TIMESTAMPTZ,
  document_id         UUID REFERENCES documents (id)
);
```

- **The form, box and method are decided per payment,** so reportability is a query, and a payment by card lands in `form = 'none'` for the payer (the acquirer reports it).
- **Gross, not net.** The forms report what was paid before fees and withholding. Payouts net refunds, holds and fees, so build forms from `reportable_payments`, never from bank transfers.
- **The year is the payment's year.** The 1099-NEC counts payments "during the year," so a December commission paid in January belongs to the next year's form. Compute `tax_year` once, in the payer's zone, and store it.
- **Thresholds come from a table** keyed by form, box, jurisdiction and tax year, as above.

Year-end aggregation is then a grouped sum against that table:

```sql
SELECT p.payer_entity_id, p.payee_id, p.form, p.box,
       SUM(p.gross_minor)    AS gross_minor,
       SUM(p.withheld_minor) AS withheld_minor,
       COUNT(*)              AS payment_count
FROM reportable_payments p
WHERE p.tax_year = 2026 AND p.form <> 'none'
GROUP BY p.payer_entity_id, p.payee_id, p.form, p.box
HAVING SUM(p.withheld_minor) > 0           -- withholding: always reportable
    OR SUM(p.gross_minor) >= (SELECT t.min_amount_minor FROM reporting_thresholds t
                              WHERE t.form = p.form AND t.box = p.box
                                AND t.jurisdiction = 'US' AND t.tax_year = 2026);
```

Run it as a preview from October, so payees with missing or mismatched TINs are chased while there's time, and freeze it into `tax_forms` drafts in January. Each form is a rendered document kept exactly as sent ([What Was Sent Is What You Keep](/docs/building-blocks/generated-documents#what-was-sent-is-what-you-keep)).

## Filing: IRIS and the States

**IRIS is the only door.** The last day to file through FIRE, the IRS's bulk channel for decades, was "Nov. 19, 2026, at 3 p.m. ET" ([IR-2026-99](https://www.irs.gov/newsroom/irs-reminder-information-return-e-file-system-transitioning-to-a-new-platform)). "Beginning with Tax Year 2026, IRIS is the only system for electronically filing information returns," including corrections and prior years, and corrections to returns originally filed through FIRE go through IRIS too ([Publication 5718](https://www.irs.gov/pub/irs-pdf/p5718.pdf)). A FIRE TCC doesn't work in IRIS ([IRS: FIRE](https://www.irs.gov/e-file-providers/filing-information-returns-electronically-fire)). IRIS has two channels ([E-file information returns with IRIS](https://www.irs.gov/filing/e-file-information-returns-with-iris)):

- **The Taxpayer Portal,** free, up to 100 returns at a time by entry or CSV upload.
- **Application to Application (A2A),** XML transmissions of up to 100 MB, for software. It needs an IRIS Transmitter Control Code and testing in the Assurance Testing System on the current schema.

**Most payers must e-file.** "If you are required to file 10 or more information returns during the year, you must e-file" ([Publication 1099](https://www.irs.gov/publications/p1099)).

**Buy or build.** A payout provider (Stripe Connect, a payables platform, an embedded payroll API) may file for you; IRIS A2A is worth building only at volume or when the forms are the product. Either way the records above are yours: the duty and the penalties stay with the payer.

**States.** The Combined Federal/State Filing Program forwards original and corrected 1099-NEC, 1099-MISC, 1099-K, 1099-INT and seven other forms filed through IRIS to participating states, "free of charge for approved filers," and needs a test file to join ([IRS Topic 804](https://www.irs.gov/taxtopics/tc804)). Publication 5718 lists 33 participating jurisdictions for tax year 2026 and says "it's the filer's responsibility to contact the participating state(s) to verify their criteria." Three things follow:

- **Forwarding isn't always enough.** Some participating states also want a direct filing; Stripe's table marks which ones it files directly ([Stripe: 1099-K state requirements](https://docs.stripe.com/connect/1099-k)).
- **Some states want a form only when you withheld state tax,** and some want a form below the federal threshold (a state-only filing).
- **Multi-state payees are prorated.** A payment reportable to more than one state is split per state on the record (Publication 5718).

I keep state requirements as rule rows per state and tax year (filing channel, threshold, due date, registration number) rather than code, because they change every season ([Rules as Data](/docs/building-blocks/rules-as-data)).

## Recipient Copies and Electronic Delivery

The payee's copy has its own rules:

- **Truncate the TIN on the payee's copy,** which is allowed on most statements, but never on the copy filed with the IRS ([General Instructions](https://www.irs.gov/instructions/i1099gi)).
- **Electronic delivery needs affirmative consent.** "The recipient must consent in the affirmative and not have withdrawn the consent before the statement is furnished," given electronically in a way that shows they can open the format. Before consent, the payee is told that paper is the default, the scope and duration of the consent, how to withdraw it, and how to update their details. A change of hardware or software requirements needs a new consent. The statement stays posted "through October 15," and the payee is told it's there (same instructions).
- **No consent means paper.** The delivery decision reads the consent record valid on the furnishing date, the same way [Notifications & Consent](/docs/building-blocks/notifications#the-consent-ledger) reads purpose-keyed consent.
- **Keep copies.** At least 3 years from the due date, or 4 years "if backup withholding was imposed" (same instructions). Retention is a computed date on the form, per [Data Retention & Deletion](/docs/building-blocks/data-retention).

The consent capture works like any ESIGN consumer consent ([Consumer Consent Comes First](/docs/compliance/electronic-signatures#consumer-consent-comes-first)), recorded with the disclosure version shown.

## Corrections

Forms get corrected: a payee fixes their TIN in February, a refund reverses a December payment, an IRS notice flags a mismatch. In IRIS, a correction references the original by its `UniqueRecordId` (Receipt ID, Submission ID and Record ID joined by pipes), and "do not file an original again, as this may result in duplicate reporting" ([Publication 5718](https://www.irs.gov/pub/irs-pdf/p5718.pdf)). Most errors take a one-step correction, including a wrong name or TIN, wrong amounts, and a form that shouldn't have been filed (zero every amount). Filing the wrong form type (a 1099-MISC instead of a 1099-NEC) takes two steps. That's why `tax_forms` stores `irs_record_id` from the acknowledgment: without it, the form can't be corrected.

**The de minimis safe harbor.** A dollar amount within $100 of correct, or $25 for tax withheld, needn't be corrected, unless the payee "elects to receive a corrected statement," in which case the payer must file and furnish one ([General Instructions](https://www.irs.gov/instructions/i1099gi)). Record the election on the payee, so next year's small error is handled the same way.

A correction is a new `tax_forms` row pointing at the original, with the original marked `superseded` and a stored reason. The payee sees what changed and why; the original stays reproducible.

## Penalties

Penalties apply separately to the return filed with the IRS (section 6721) and the statement furnished to the payee (section 6722). For returns due in 2027, per [Rev. Proc. 2025-32](https://www.irs.gov/pub/irs-drop/rp-25-32.pdf):

| When corrected or filed | Per return | Annual maximum (gross receipts over $5 million) | Annual maximum ($5 million or less) |
| --- | --- | --- | --- |
| Within 30 days | $60 | $698,500 | $244,500 |
| After 30 days, by August 1 | $130 | $2,095,500 | $698,500 |
| Later, or never | $340 | $4,191,500 | $1,397,000 |
| Intentional disregard | The greater of $690 or 10% of the amounts required to be reported, no maximum | | |

A missing or wrong TIN is a penalty-bearing error, which is the case for TIN matching at onboarding: one $340 penalty on the return and another on the statement cost more than years of matching.

## Foreign Payees

A foreign payee changes the form and the withholding. "Most types of U.S. source income received by a foreign person are subject to U.S. tax of 30%," reduced or eliminated by a treaty claimed on the W-8, and reported on Form 1042-S with the annual Form 1042 ([IRS: NRA Withholding](https://www.irs.gov/individuals/international-taxpayers/nra-withholding)). Whether income is US-source depends on its type: pay for services is sourced "where services performed," and copyright royalties where the property is used ([IRS: Source of Income](https://www.irs.gov/individuals/international-taxpayers/nonresident-aliens-source-of-income)).

So a foreign contractor working entirely abroad usually has no US-source income from the payment, while a creator's earnings from US viewers can be. The design consequences:

- **Each payment records its source,** decided when it's earned: where the service was performed, or the viewer's or buyer's country. YouTube's split of US-viewer earnings is the worked example in [Tax Interviews and Withholding](/books/user-generated-platforms/paying-creators-and-sellers#tax-interviews-and-withholding).
- **Withholding reads the profile valid on the payment date,** with the treaty rate it claims, and stores both on the payment, because the 1042-S reports them a year later.
- **The 1042 stream is separate** from the 1099s and Form 945: different form, rate and due date.

Broker specifics (W-8BEN on accounts, 1042-S on dividends) are in [Tax Status: W-9 and W-8BEN](/books/investing-and-digital-assets/opening-accounts#tax-status-w-9-and-w-8ben).

## Platform Reporting Outside the US

Outside the US, platforms report their sellers to tax authorities under rules built on one OECD model.

**The OECD Model Rules.** The OECD/G20 Inclusive Framework approved the Model Rules for Reporting by Platform Operators with respect to Sellers in the Sharing and Gig Economy on 29 June 2020, covering accommodation, transport and personal services. In 2021 it added an optional module for the sale of goods and the rental of means of transport, and a multilateral agreement (the DPI MCAA) for exchanging the reports between countries ([OECD: Model Reporting Rules for Digital Platforms, 2021](https://revenue.ie/ga/companies-and-charities/documents/aeoi/model-digital-platforms.pdf)). In December 2026 the OECD consolidated them as a 2026 update that, per KPMG, raises the threshold for excluding low-value goods sellers and brings intermediary sellers into scope ([KPMG, December 4, 2026](https://kpmg.com/us/en/taxnewsflash/news/2026/12/tnf-oecd-updated-model-rules-for-reporting-by-digital-platforms.html)). <!-- source-gap: oecd-mrdp-2026-update | secondary | the OECD 2026 update to the digital platform model rules raises the goods-seller exclusion and adds intermediary sellers | closes with: the OECD publication itself (oecd.org returned 403), and the new threshold amount and effective date | checked: 2026-12-18 --> I couldn't open the OECD's own page for the update, so its new threshold and when countries adopt it are open.

**DAC7 in the EU.** [Council Directive (EU) 2021/514](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32021L0514) applies the model, with goods and transport included, from 1 January 2023. The Dutch tax administration's guidance sets out the operator's year ([Belastingdienst: DAC7](https://belastingdienst.nl/wps/wcm/connect/en/business/content/information-for-platform-operators-dac7)):

- **Four relevant activities:** rental of immovable property, personal services, sale of goods and rental of means of transport.
- **Excluded sellers:** entities with more than 2,000 rentals of the same property listing through the platform, and goods sellers with "fewer than 30 relevant activities with an equivalent value of less than € 2,000." The goods exclusion doesn't cover services or rentals. Government entities and listed companies are also excluded ([OECD, 2021](https://revenue.ie/ga/companies-and-charities/documents/aeoi/model-digital-platforms.pdf)).
- **Collect and verify** seller data by 31 December of the reporting year: name, primary address, date of birth (for individuals), VAT number, tax ID and the member state that issued it, business registration number (where there is one), financial account identifier, any EU permanent establishment, and for property rentals the property's address and land registration number, with consideration per quarter from the ledger.
- **Report by 31 January** of the next year to the member state where the operator is based (a non-EU operator elects one), and **tell each seller** what was reported by the same date. The first report was due 31 January 2024 for 2023.

A seller who doesn't provide the data loses access. "After two reminders following the initial request," and not before 60 days, the operator "shall close the account of the Seller and prevent the Seller from re-registering on the Platform or withhold the payment of the Consideration" until the data arrives (Directive 2021/514, Annex V, Section IV(A)(2)).

**The UK** applies the model through the Platform Operators (Due Diligence and Reporting Requirements) Regulations 2023, in force from 1 January 2024, with reports due by 31 January and sellers told by the same date ([SI 2023/817](https://www.legislation.gov.uk/uksi/2023/817/made)). Operators register with HMRC as reporting or excluded platform operators, and the goods exclusion (€2,000, about £1,700, for fewer than 30 sales) doesn't cover services or rentals ([GOV.UK: Reporting rules for digital platforms](https://www.gov.uk/guidance/reporting-rules-for-digital-platforms)).

The design point: **these regimes reach sellers who never cross a US threshold.** A host with one rental is reportable, and so is a goods seller with 31 sales of €5. The data is collected at onboarding ([DAC7 Data at Onboarding](/books/user-generated-platforms/supply-onboarding#dac7-data-at-onboarding)), the same tax profile holds it with the jurisdiction that asked for each field, and per-quarter consideration comes from `reportable_payments`. My default is to hold payouts for a seller whose required data is missing, so the gate closes before the report is due, not after.

## Checklist

- **A certified W-9 or W-8 before the first payment,** stored field by field as an effective-dated profile, with the TIN vaulted and the signed form kept.
- **TIN matching at onboarding** and on every name or TIN change, with mismatches sent back to the payee.
- **Backup withholding as a dated case** with every Publication 1281 deadline computed, withheld amounts in their own liability account, and Form 945 kept apart from payroll deposits.
- **Payer entity, form, box, method and source on every payment,** decided when the payment is created.
- **Thresholds in a table** by form, box, jurisdiction and tax year, with withholding always reportable.
- **Forms built from gross payments, not payouts,** previewed from October and frozen as rendered documents in January.
- **IRIS for filing,** with the record ID from each acknowledgment stored, CF/SF where it covers a state, and state rules as rows.
- **Electronic delivery only with affirmative consent,** paper otherwise, TINs truncated on payee copies, copies kept 3 or 4 years.
- **Corrections as linked versions** through IRIS, with the de minimis election recorded per payee.
- **Foreign payees on the 1042 stream** with source and treaty rate stored per payment, and W-8 expiry swept.
- **DAC7 and UK seller data collected at onboarding** for every seller in scope, verified by 31 December, reported and shared with sellers by 31 January.

## References

**Regulation**

- [Rev. Proc. 2025-32 (PDF)](https://www.irs.gov/pub/irs-drop/rp-25-32.pdf), sections 4.57 and 4.58, the section 6721 and 6722 penalty amounts for returns and statements due in 2027
- [IRS: Notice 2024-85, Internal Revenue Bulletin 2024-51](https://www.irs.gov/irb/2024-51_IRB), the 1099-K phase-in of $5,000 for 2024, $2,500 for 2025 and $600 for 2026 and after
- [IRS: IR-2025-107, Form 1099-K threshold under the One Big Beautiful Bill](https://www.irs.gov/newsroom/irs-issues-faqs-on-form-1099-k-threshold-under-the-one-big-beautiful-bill-dollar-limit-reverts-to-20000), the retroactive return to over $20,000 and over 200 transactions
- [IRS: FS-2023-27](https://www.irs.gov/newsroom/irs-announces-2023-form-1099-k-reporting-threshold-delay-for-third-party-platform-payments-plans-for-a-5000-threshold-in-2024-to-phase-in-implementation), the American Rescue Plan's $600 threshold, its delay for 2023 and the $20,000 and 200 rule before it
- [IRS: IR-2024-33](https://www.irs.gov/newsroom/irs-revises-and-updates-frequently-asked-questions-about-form-1099-k), 2023 as an additional transition year
- [EU: Council Directive (EU) 2021/514 (DAC7)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32021L0514), application from 1 January 2023, the excluded seller definition, the 31 January report and seller notice, and closing or withholding after two reminders (Annex V)
- [UK: The Platform Operators (Due Diligence and Reporting Requirements) Regulations 2023](https://www.legislation.gov.uk/uksi/2023/817/made), commencement on 1 January 2024, the 31 January report and seller notice, and the exclusion thresholds
- [OECD: Model Reporting Rules for Digital Platforms, International Exchange Framework and Optional Module for Sale of Goods (2021, PDF hosted by Revenue Ireland)](https://revenue.ie/ga/companies-and-charities/documents/aeoi/model-digital-platforms.pdf), the 2020 Model Rules, the DPI MCAA, the goods and transport module, and the excluded seller definition

**Reference**

- [IRS Publication 1099 (2026): General Instructions for Certain Information Returns](https://www.irs.gov/publications/p1099), the $2,000 threshold, IRIS as the only intake system, the 10-return e-file rule, electronic recipient statements, the de minimis safe harbor and the due date chart
- [IRS: General Instructions for Certain Information Returns (2025)](https://www.irs.gov/instructions/i1099gi), weekend due dates, TIN truncation, corrections, electronic statement consent, the de minimis safe harbor and record retention
- [IRS: Instructions for Forms 1099-MISC and 1099-NEC (December 2026)](https://www.irs.gov/instructions/i1099mec), boxes and thresholds, the corporate exemption and its legal and medical exceptions, card payments on 1099-K, withholding regardless of amount, and due dates
- [IRS: Instructions for Form 1099-K (December 2026)](https://www.irs.gov/instructions/i1099k), payment settlement entities, the TPSO threshold, gross reporting, monthly boxes and backup withholding on TPSO payments
- [IRS: Instructions for the Requester of Form W-9](https://www.irs.gov/instructions/iw9), the certifications, exempt payee codes, substitute and electronic W-9 requirements, and withholding when certification is missing
- [IRS: About Form W-8BEN](https://www.irs.gov/forms-pubs/about-form-w-8-ben), the certificate given to the payer, and the related W-8 forms
- [IRS: Instructions for Form W-8BEN](https://www.irs.gov/instructions/iw8ben), validity through the third succeeding calendar year, the 30-day change rule and the foreign TIN
- [IRS: Taxpayer Identification Number (TIN) Matching](https://www.irs.gov/tax-professionals/taxpayer-identification-number-tin-matching), eligibility, the Payer Account File and interactive and bulk options
- [IRS Publication 2108 (Rev. 11-2024) (PDF)](https://www.irs.gov/pub/irs-pdf/p2108.pdf), interactive and bulk limits, result codes and the 96-hour suspension
- [IRS: Backup withholding](https://www.irs.gov/businesses/small-businesses-self-employed/backup-withholding), the 24% rate, its triggers and the payments it covers
- [IRS: Backup withholding "B" program](https://www.irs.gov/businesses/small-businesses-self-employed/backup-withholding-b-program), CP2100 and CP2100A, first and second notices, immediate withholding for missing TINs and solicitations
- [IRS Publication 1281 (Rev. 12-2023) (PDF)](https://www.irs.gov/pub/irs-pdf/p1281.pdf), the 15 and 30 business-day clocks, stopping withholding, second-notice validation, the two-in-three-years limit, and the dates for annual solicitations of a missing TIN
- [IRS: Instructions for Form 945](https://www.irs.gov/instructions/i945), the return for nonpayroll withholding, its 2026 due date and separate deposits
- [IRS: NRA withholding](https://www.irs.gov/individuals/international-taxpayers/nra-withholding), 30% withholding on US-source income of foreign persons, treaties and Forms 1042 and 1042-S
- [IRS: Nonresident aliens, source of income](https://www.irs.gov/individuals/international-taxpayers/nonresident-aliens-source-of-income), services sourced where performed and royalties where used
- [IRS: E-file information returns with IRIS](https://www.irs.gov/filing/e-file-information-returns-with-iris), the Taxpayer Portal and A2A, limits, the IRIS TCC and the test schema
- [IRS: Filing Information Returns Electronically (FIRE)](https://www.irs.gov/e-file-providers/filing-information-returns-electronically-fire), IRIS required from January 2027, including corrections, and FIRE TCCs not usable in IRIS
- [IRS: IR-2026-99](https://www.irs.gov/newsroom/irs-reminder-information-return-e-file-system-transitioning-to-a-new-platform), the last FIRE filing on November 19, 2026
- [IRS Publication 5718 (Rev. 11-2026): IRIS A2A Specifications (PDF)](https://www.irs.gov/pub/irs-pdf/p5718.pdf), IRIS as the only system from tax year 2026, record identifiers, one- and two-step corrections, the CF/SF forms and 33 participating states, and due dates
- [IRS: Topic 804, IRIS ATS and the CF/SF program](https://www.irs.gov/taxtopics/tc804), forwarding to participating states, eligible forms and the test file
- [Belastingdienst: Information about DAC7 for platform operators](https://belastingdienst.nl/wps/wcm/connect/en/business/content/information-for-platform-operators-dac7), relevant activities, excluded sellers, the seller data fields, the 31 December and 31 January dates and informing sellers
- [GOV.UK: Reporting rules for digital platforms](https://www.gov.uk/guidance/reporting-rules-for-digital-platforms), registration with HMRC and the goods exclusion
- [KPMG: OECD updated model rules for reporting by digital platforms](https://kpmg.com/us/en/taxnewsflash/news/2026/12/tnf-oecd-updated-model-rules-for-reporting-by-digital-platforms.html), the December 2026 consolidated update

**In practice**

- [Stripe: 1099-K form state requirements](https://docs.stripe.com/connect/1099-k), state thresholds, CF/SF versus direct state filing and state-only forms for 2026
