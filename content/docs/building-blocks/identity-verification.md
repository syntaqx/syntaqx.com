+++
title = "Identity Verification (KYC & KYB)"
nav_title = "Identity Verification"
description = "Verifying people and businesses: legal triggers, data vs document checks, KYB owners, vendor sessions, tiers, review, failure UX, bias and fraud."
category = "Building Blocks"
part = "Trust & Abuse"
order = 473
tags = ["identity-verification", "kyc", "kyb", "onboarding", "fraud", "biometrics", "compliance"]
+++

Identity verification answers one question at one moment: is this applicant a real person (or business), and are they the one named on the application? A bank opening an account, a marketplace letting a host publish, a freight broker tendering to a carrier and a landlord screening an applicant all ask it. The rules behind each differ. The build is mostly the same: collect a few facts, match them against sources, step up to a document and selfie when the match is weak, send the unsure cases to a person, and keep a record of what was checked.

This page is that shared build. Other pages own the neighbors:

- Screening names against sanctions lists is [Sanctions & Export Controls](/docs/compliance/sanctions-and-export-controls#screening-customers-and-payees).
- Proving that the person logging in is the one who was verified is [Authentication & Sessions](/docs/security/authentication).
- Scoring, review bands and appeals in general are [Automated Risk Decisions](/docs/building-blocks/risk-scoring).
- Age checks are [Children's Privacy & Age Assurance](/docs/compliance/childrens-privacy#designing-age-assurance).
- Policing behavior after someone is verified is [Trust & Safety](/docs/building-blocks/trust-and-safety).

I'm not a lawyer, and this isn't legal advice. Whether a rule below reaches your product, and what it requires of you, is a question for counsel.

## Required by Law, or Chosen for Risk

Start by finding out whether a rule requires verification, because a rule fixes the fields, the timing and the records. Without one, every choice is yours to tune.

| Situation | Where the duty comes from | What it fixes |
| --- | --- | --- |
| **Bank accounts** | The Customer Identification Program (CIP) rule, [31 CFR 1020.220](https://www.law.cornell.edu/cfr/text/31/1020.220) | Four data elements before opening, verification within a reasonable time, failure procedures, list checks, notice, records |
| **Brokerage accounts** | The broker-dealer CIP rule, [31 CFR 1023.220](https://www.law.cornell.edu/cfr/text/31/1023.220) | The same shape; verification "within a reasonable time before or after" opening |
| **Money transmitters and crypto custodians** | The MSB program rule, [31 CFR 1022.210](https://www.law.cornell.edu/cfr/text/31/1022.210), which requires procedures for "verifying customer identification" without listing fields | Not much by itself; licenses and banking partners fill the gap ([Crypto Platforms](/books/investing-and-digital-assets/opening-accounts#crypto-platforms)) |
| **Business customers of financial institutions** | The beneficial ownership rule, [31 CFR 1010.230](https://www.law.cornell.edu/cfr/text/31/1010.230) | Who owns and controls the business, verified as individuals |
| **Platforms that pay people out** | The payment provider's or sponsor bank's program, passed down by contract | Whatever the provider's requirements list says, with deadlines ([Merchant Onboarding](/books/payments/merchant-onboarding#know-who-you-re-paying)) |
| **US online marketplaces** | The INFORM Consumers Act, [15 USC 45f](https://www.law.cornell.edu/uscode/text/15/45f) | For sellers with 200+ sales and $5,000+ in a 12-month period: bank account, tax ID and contact details, verified within 10 days |
| **EU online marketplaces** | Digital Services Act Article 30 ([text](https://www.springlex.eu/en/packages/dsa/dsa-regulation/article-30/)) | Traders' identity, payment and registration details, verified on a best-efforts basis |

The Article 30 details here come from a reproduction of the Official Journal text, and I haven't checked them against EUR-Lex. <!-- source-gap: dsa-art30-eurlex | secondary | DSA Article 30 trader data, best-efforts verification and six-month retention, read from a reproduction of the Official Journal text | closes with: EUR-Lex text of Regulation (EU) 2022/2065 opened directly (EUR-Lex returned empty pages to automated fetches) | checked: 2026-12-18 -->

Everything else is chosen for risk: a gig platform verifying couriers, a rental marketplace verifying hosts and guests, an ad platform verifying advertisers, a broker vetting carriers. There, verification is a fraud and safety control, and its cost (lost sign-ups, vendor fees, sensitive data held) has to be weighed against the harm it prevents.

Even where no rule applies, I borrow the CIP's structure because it's the most complete public specification of a verification program: what to collect, how to verify it, what to do when verification fails, and what to keep.

### The CIP Rule as a Template

The bank rule (1020.220) sets the baseline:

- **Collect before opening:** name, date of birth for a person, an address, and an identification number (a taxpayer ID for a US person; a passport or similar number otherwise).
- **Verify within a reasonable time**, by documents, by non-documentary methods (matching against a credit bureau, a public database or another source), or both. The program must say when it uses non-documentary methods, including when the customer opens the account without appearing in person or can't present an unexpired photo ID.
- **Write down what happens when verification fails:** when not to open, what the customer may do while verification is pending, when to close, and when to file a suspicious activity report.
- **Keep records** of the information collected, each document relied on, each method and result, and how each substantive discrepancy was resolved. Identifying information is kept five years after the account closes.
- **Check government lists** of known or suspected terrorists, and give notice before opening that identity information is being requested.

Two 2025 to 2026 changes matter to builders. Since June 27, 2025, banks supervised by the OCC, FDIC and NCUA may [obtain the TIN from a third party](https://www.fincen.gov/news/news-releases/fincen-permits-banks-use-alternative-collection-method-obtaining-tin-information) instead of the customer (Federal Reserve-supervised banks followed on July 31, 2025), provided the CIP still lets them get it before opening. That lets a form ask for the last four digits of an SSN and complete the rest from a source. And beneficial owners no longer have to be collected at every account (below). The bank-side detail is in [KYC & Account Opening](/books/banking-and-lending/kyc-and-account-opening#the-cip-rule).

### Beneficial Owners, as of December 2026

Under 1010.230, a financial institution identifies and verifies, for a legal entity customer:

- **Every individual who owns 25% or more** of the equity, directly or indirectly (the ownership prong).
- **One individual with significant responsibility to control** the entity, such as a CEO, CFO, managing member or general partner (the control prong).

Each prong covers the other's gap. A business can have no 25% owner, and FinCEN said that without the control prong "this would create a loophole"; one control person guarantees a record of "at least one natural person" behind every entity ([CDD final rule, 81 FR 29397](https://www.federalregister.gov/documents/2016/05/11/2016-10567/customer-due-diligence-requirements-for-financial-institutions)). So every business yields one to five people: up to four owners, plus a controller who may be one of them.

The institution may rely on what the customer supplies about its owners unless it knows facts that call that into question. Identification records are kept five years after the account closes, and verification records five years after they're made.

Three dates change how that's built:

- **February 13, 2026:** FinCEN [excepted institutions](https://www.fincen.gov/news/news-releases/fincen-issues-exceptive-relief-streamline-customer-due-diligence-requirements) from re-identifying and re-verifying owners each time the same customer opens a new account. Owners are collected at the first account, when facts call them into question, and when risk-based due diligence calls for it. So ownership belongs to the business, with a last-verified date, not to each account.
- **August 14, 2026:** a [final rule](https://www.federalregister.gov/api/v1/documents/2026-16576.json) means companies no longer report US-person beneficial owners to FinCEN under the Corporate Transparency Act. That registry is not a substitute for your own collection.
- **November 19, 2026:** FinCEN [proposed amendments](https://www.federalregister.gov/documents/2026/11/19/2026-23614/customer-due-diligence-requirements-for-covered-financial-institutions) to the rule (docket FINCEN-2026-0298, comments due January 19, 2027), including letting institutions ask about owners' immigration status and work authorization where risk warrants. It's a proposal; build to the current rule and keep owner fields extensible.

## Two Ways to Verify a Person

There are two established families of check, and most flows use both. A third, digital IDs, is arriving.

**Data checks** (non-documentary) match what the applicant typed against records: credit bureau headers, public records, phone carrier and email tenure, and for US financial institutions the Social Security Administration's eCBSV. eCBSV exists by statute ([42 USC 405b](https://www.law.cornell.edu/uscode/text/42/405b)) to "reduce the prevalence of synthetic identity fraud": with the person's written consent (electronic is allowed), a permitted entity submits a name, SSN and full date of birth and gets back a confirmation or nonconfirmation. Data checks are invisible to the applicant, quick and cheap. Their weakness is that they prove a record exists, not that the person typing is the person it describes.

**Document and selfie checks** (documentary) photograph a government ID, check its security features and data, and match a live selfie to the ID's portrait. A **liveness** check, called presentation attack detection (PAD) in the standards, tests that the selfie is a live person rather than a photo, a screen or a mask. These cost the applicant a few minutes and lose some of them. Their weakness is that the document and the face can both be forged.

**Digital IDs** are a third route that's still filling in. A mobile driver's license or ID in a phone wallet hands over issuer-signed attributes the person approves one by one, with no photo of a card to forge. Apple's [Verify with Wallet](https://developer.apple.com/wallet/get-started-with-verify-with-wallet/) lets an app request name, address, date of birth or just an age flag, using the ISO/IEC 18013-5 data model, but only for IDs from a list of US states, Japan's My Number Card and US passports, and only after Apple grants an entitlement. Coverage that partial makes it an option to offer first, not a replacement for the other two.

**Knowledge questions don't verify identity.** "Which of these streets have you lived on?" tests data a fraudster can often look up or buy. NIST's identity proofing guideline says knowledge-based verification "SHALL NOT be used for identity verification," though it may be part of a fraud program ([SP 800-63A-4](https://pages.nist.gov/800-63-4/sp800-63a.html)).

NIST's three identity assurance levels give a useful vocabulary for how far to go ([SP 800-63A-4](https://csrc.nist.gov/pubs/sp/800/63/a/4/final), final July 2025):

| Level | What it adds | Built to resist |
| --- | --- | --- |
| **IAL1** | Core attributes validated against evidence or sources | Scaled attacks and synthetic identities |
| **IAL2** | Stronger evidence and verification, typically a document and a biometric match, remote or in person | Targeted attacks, basic forgery, social engineering |
| **IAL3** | On-site attended proofing (in person, or at a kiosk with a live remote agent), with a biometric sample collected | Advanced forgery and theft |

These levels are written for government services, but they map well onto commercial tiers.

## Tiers and Step-Up

Ask for the least that covers what the person can do next, and ask for more as their reach grows. A verification tier unlocks capabilities:

| Tier | Checks | Typically unlocks |
| --- | --- | --- |
| **0** | Email and phone confirmed | Browsing, saving, messaging with limits |
| **1** | Data match on name, date of birth, address, ID number | Small transactions, a first listing, low payout limits |
| **2** | Document, selfie and liveness | Full payouts, high-value listings, raising limits |
| **3** | Review by a person, or an attended video session | Exceptions, appeals, the highest limits |

Step-up triggers are either fixed (a threshold, a new capability) or risk-driven (a failed data match, a device seen on other accounts, a score from [Automated Risk Decisions](/docs/building-blocks/risk-scoring#scores-bands-and-the-human-middle)). Payments does this as [progressive onboarding](/books/payments/merchant-onboarding#progressive-onboarding), with requirements that come due as volume grows; crypto exchanges tie [withdrawal limits](/books/investing-and-digital-assets/opening-accounts#crypto-platforms) to verification level.

My rule, borrowed from marketplace onboarding: **gate the act, not the account.** Publishing, paying out, raising a limit and sending to a new destination each check the verifications in force at that moment ([The Onboarding Gates](/books/user-generated-platforms/supply-onboarding#the-onboarding-gates)). A cached `is_verified` flag goes stale the day a document expires or a name changes.

## Verifying a Business (KYB)

A business adds three checks to the person's flow:

1. **The entity exists and is in good standing.** Legal name, formation state, status with the Secretary of State or the national company register, registered address, and tax ID. In the US, payers that file information returns can check a name and TIN pair with [IRS TIN Matching](https://www.irs.gov/tax-professionals/taxpayer-identification-number-tin-matching); vendors run the same check for others. A KYB vendor's task list shows the scope: Middesk reports [tasks](https://docs.middesk.com/reference/business-review-tasks.md) for name, address, TIN, Secretary of State status, people, watchlist, industry, web presence and adverse media, each `success`, `warning`, `failure` or `neutral`.
2. **The people are verified as people.** Beneficial owners, the control person and anyone authorized to act for the business go through the person flow. A company is easy to create; a person isn't.
3. **The structure is understood.** A business owned by another business means following the chain until individuals appear. Sanctions apply their own aggregate ownership test to the same chain ([Sanctions & Export Controls](/docs/compliance/sanctions-and-export-controls#screening-customers-and-payees)). A sole proprietor is a person with a trade name, not an entity.

Model owners as parties related to the business, with the stake, the role, the source (a certification, a registry, documents) and when it was last verified. Never model them as columns on the business row. Industries add their own registries on top: FMCSA authority for carriers ([The Checks](/books/logistics/carrier-onboarding#the-checks)), licenses for regulated advertisers ([Onboarding and Advertiser Verification](/books/advertising/self-serve-ad-platforms#onboarding-and-advertiser-verification)).

## The Vendor Integration

Buy this. Document forensics, liveness and data access are specialist work, and every serious vendor exposes the same shape: you create a session on your server, the applicant completes it in the vendor's SDK or hosted page, and the vendor tells your server the outcome by webhook.

- **Create the session server-side, with an idempotency key** tied to your user, so a double tap doesn't create two sessions. Stripe Identity [recommends](https://docs.stripe.com/identity/verification-sessions) reusing one session across interruptions, because it tracks failed attempts.
- **Trust the webhook, not the redirect.** The browser returning to your page means nothing; the signed event from the vendor is the result ([Receiving Their Webhooks](/docs/building-blocks/integrations#receiving-their-webhooks)). Sessions also expire: a Persona inquiry expires [24 hours](https://docs.withpersona.com/docs/model-lifecycle) after creation by default.
- **Keep the vendor's outcome apart from your decision.** Vendors separate the check from the verdict. A Persona inquiry can be `completed` and still move to `needs_review`; Plaid lets a reviewer [override a failed step](https://plaid.com/docs/identity-verification/) in its dashboard, but not a passed one. Store what the vendor returned, then record what you decided and under which policy version ([The Decision Record](/docs/building-blocks/risk-scoring#the-decision-record)).
- **Record the template version.** Vendors version their flows, and a retry may run a newer one (Plaid's retries use the latest template). When a decision is questioned a year later, you need to know which checks ran.

### Store Results, Not Images

The images are the most dangerous thing in the flow, and you rarely need them. Store the outcome (verified or not, at which tier), the checks and their results, the verified attributes you actually use, the vendor and its reference, and timestamps. Leave the ID images and selfies with the vendor, and delete them there when their purpose is done.

Stripe's documentation shows the controls a vendor should give you. Its document and face images need a restricted key; a plain restricted key reads sensitive results only for verifications from the [last 48 hours](https://docs.stripe.com/identity/access-verification-results), and longer access needs an IP-restricted key. Links to images must expire within 30 seconds, and its guidance is not to make copies. A session can be [redacted](https://docs.stripe.com/identity/verification-sessions) on a deletion request, which takes up to 7 days and doesn't delete copies in your own systems.

Every other path that can receive an ID needs the same rules: support tickets, email attachments, a review contractor's queue. [Vendor Risk](/books/user-generated-platforms/minors-and-age-assurance#vendor-risk) describes a breach of ID photos that came through an appeals path, not the primary check. If your own staff must see an image, show it from the vendor through a short-lived link, log the access ([Log Access, Not Just Changes](/docs/building-blocks/audit-trails#log-access-not-just-changes)), and treat ID numbers as the most sensitive class of field ([Classify Every Field](/docs/security/sensitive-data#classify-every-field)): encrypted in the application, with a blind index if you must look them up ([Encryption at Rest](/docs/security/encryption-at-rest#looking-things-up-without-decrypting)). The vendor itself is a high-access vendor to review ([Vendor Security Reviews](/docs/security/vendor-security#tier-by-access-not-by-vendor)).

### A Data Model

One row per verification run, one per decision, and verification as a record with a validity range rather than a flag:

```sql
-- One run: a vendor session, a data check or a manual review.
CREATE TABLE identity_checks (
  id               UUID PRIMARY KEY,
  subject_id       UUID NOT NULL,                -- a person or a business party
  kind             TEXT NOT NULL CHECK (kind IN ('data_match', 'document_selfie',
                     'business_registry', 'manual_review', 'attended_video')),
  vendor           TEXT NOT NULL,                -- 'persona', 'plaid', 'stripe', 'middesk', 'internal'
  vendor_ref       TEXT,                         -- session, inquiry or business ID
  template_version TEXT,
  trigger          TEXT NOT NULL,                -- 'signup', 'first_payout', 'limit_raise', 'name_change', 'risk'
  vendor_outcome   TEXT,                         -- as returned
  checks           JSONB NOT NULL DEFAULT '{}',  -- per check: result, matched fields, codes; never images
  consent_id       UUID,                         -- biometric or eCBSV consent shown
  started_at       TIMESTAMPTZ NOT NULL,
  completed_at     TIMESTAMPTZ
);

-- What the business decided, and until when it holds.
CREATE TABLE identity_verifications (
  id             UUID PRIMARY KEY,
  subject_id     UUID NOT NULL,
  tier           SMALLINT NOT NULL,
  decision       TEXT NOT NULL CHECK (decision IN ('verified', 'rejected', 'needs_review')),
  check_ids      UUID[] NOT NULL,                -- the runs relied on
  policy_version TEXT NOT NULL,
  decided_by     TEXT NOT NULL,                  -- 'auto' or a reviewer
  reason         TEXT,                           -- required when a person decides
  discrepancies  JSONB NOT NULL DEFAULT '[]',    -- field, what differed, how resolved
  valid_during   TSTZRANGE NOT NULL,             -- ends at document expiry, revocation or re-verification
  retain_until   DATE                            -- set from the record type's schedule
);
```

A gate is then a query: does the subject have a `verified` row at the required tier whose `valid_during` contains now? Emit an event when that answer changes, so limits, payouts and listings follow it.

## Manual Review

A review queue is a designed state, not an exception: every vendor above has one. The thin files, recent movers, name changes, new immigrants and near-matches land there. Build it as a [human step in a workflow](/docs/building-blocks/workflows#human-steps), with a deadline and an escalation.

- **Show the evidence, not a verdict.** The reviewer sees which checks failed and why, the images through a short-lived vendor link, and the applicant's other attempts, with the same layout every time.
- **Require a reason from a fixed list** for every approve or reject. A CIP program must record how each substantive discrepancy was resolved, and a reviewer who clicks "approve" without a reason leaves no such record. The same rule makes non-bank reviews auditable.
- **Measure reviewers like a model:** agreement rates, overturns on appeal, time in queue. A queue that grows past its deadline turns into rubber-stamping.

## Re-Verification Triggers

Verification is a moment; the person keeps changing. Re-open verification on:

- **A change to who they are:** legal name, date of birth correction, a new owner or control person of a business.
- **A change to where money goes:** a new payout account, which is the most common takeover target ([Ongoing Monitoring](/books/payments/merchant-onboarding#ongoing-monitoring)).
- **Expiry:** a document or license reaching its date.
- **New reach:** a limit increase, a new capability, a new listing where the policy requires it.
- **Risk signals:** a login anomaly, a device shared with banned accounts, a report from a counterparty.
- **Account sharing:** a selfie re-check proves the verified person is the one working today, which is why gig platforms run them during shifts ([Worker Identity and Account Renting](/books/user-generated-platforms/gig-work-and-worker-law#worker-identity-and-account-renting)).

Under the February 2026 FinCEN relief, financial institutions re-collect beneficial owners when facts or risk call for it, not at each new account. Outside that rule, a periodic refresh is a choice, and I make it only where documents expire or the counterparty's exposure grows.

## When Verification Fails

Most failures are honest: a glare on the ID, a name the bureau spells differently, a camera that won't focus. Design for them first.

- **Say what to fix.** "The document is expired" or "We couldn't read the barcode, try in better light" is fixable. Vendors return codes for this: Stripe's `last_error.reason` is written to be shown to the user. Don't explain fraud signals, though; "we couldn't verify your identity" is the right message when the reason is a deepfake score.
- **Cap retries.** Plaid recommends [no more than two retries](https://plaid.com/docs/identity-verification/) per user; each one is a new billed session. After the cap, route to review rather than blocking forever.
- **Offer another route.** No camera, no smartphone, a document the vendor doesn't support, a disability that defeats the selfie: each needs a path, such as a manual document review, an attended video call or an in-person check. NIST [calls for](https://pages.nist.gov/800-63-4/sp800-63a.html) redress procedures for people who fail fraud checks, says providers should make the availability of alternative methods clear, and recommends trusted referees for applicants who fail fraud checks in unattended remote proofing.
- **Hold, don't reject, where you can.** A bank may open an account with restrictions while verification is pending, within its written CIP ([When Verification Fails](/books/banking-and-lending/kyc-and-account-opening#when-verification-fails)). A marketplace can let a seller list while payouts wait. Restrict the risky capability, not the whole account.
- **Have an appeal path** with a person on the other end, a deadline, and the same deletion rules for whatever the applicant sends in ([Explanations and Appeals](/docs/building-blocks/risk-scoring#explanations-and-appeals)).
- **Check whether a consumer report was involved.** If a denial rests even partly on a consumer report, such as a checking-account report or a background check, [15 USC 1681m](https://www.law.cornell.edu/uscode/text/15/1681m) requires an adverse action notice naming the agency, stating that it didn't make the decision, and explaining the right to a free copy within 60 days and to dispute. Which identity data sources count as consumer reports is a question for counsel. Worked examples are in [Deposit Screening](/books/banking-and-lending/kyc-and-account-opening#deposit-screening-chexsystems-and-early-warning) and [Vetting: Background Checks](/books/user-generated-platforms/services-marketplaces#vetting-background-checks).

## Bias and Accessibility

Face matching doesn't perform equally for everyone. NIST's 2019 study of face recognition algorithms ([NISTIR 8280](https://nvlpubs.nist.gov/nistpubs/ir/2019/NIST.IR.8280.pdf)) found demographic differentials across many, but not all, of the algorithms it tested. False positive rates often varied by factors of 10 to beyond 100 across demographic groups, and false negatives usually by factors below 3. False positives were higher for women, the elderly and children. NIST expected the most accurate algorithms to have the smallest differentials. In a verification flow, a false negative locks out a real person; a false positive lets an impostor through.

NIST's current proofing guideline turns that into a requirement for the systems it covers: biometric verification must perform for each demographic group "no more than 25 % worse" than for the overall population at one fixed threshold, considering at least sex, age and skin tone, and test results must be published ([SP 800-63A-4](https://pages.nist.gov/800-63-4/sp800-63a.html)). My rules:

- **Ask vendors for their demographic test results,** at the threshold you'll actually run, for both error types.
- **Track pass rates by step and by retry** in your own funnel, and investigate a step whose failure rate differs sharply by country, document type or device.
- **Never make the biometric path the only path.** The alternative route above is also the accessibility answer. The capture screens themselves meet the [accessibility baseline](/docs/frontend/accessibility): labeled controls, instructions that don't rely on color or sight alone, and time limits that can be extended.
- **Accept real names and addresses.** Single names, long names, non-Latin scripts and addresses without a street number fail naive matching ([Personal Names](/docs/fundamentals/personal-names), [Addresses](/docs/fundamentals/addresses)). Match tolerantly, and send near-misses to review rather than rejecting them.

## Fraud: Synthetic Identities, Deepfakes and Injection

Three attacks target the checks themselves.

**Synthetic identities** combine real and invented data to "fabricate a person or entity," in the [Federal Reserve's definition](https://fedpaymentsimprovement.org/strategic-initiatives/payments-security/synthetic-identity-payments-fraud/): often a real SSN with an invented name, built into a credit file over months. A bureau match proves the file exists, which the fraudster built, so data checks alone pass it. Signals that work look at history and neighbors: an SSN that eCBSV won't confirm with the name and date of birth, a phone or email with no history before the application, and many applications sharing a device, address or payout account. That last one is a linkage problem ([Match Before Create](/docs/building-blocks/record-linkage#match-before-create)). [Synthetic Identities](/books/banking-and-lending/kyc-and-account-opening#synthetic-identities) covers the banking version.

**Deepfakes** are generated faces, voices and documents. FinCEN's November 13, 2024 alert ([FIN-2024-Alert004](https://fincen.gov/system/files/shared/FinCEN-Alert-DeepFakes-Alert508FINAL.pdf)) reported a rise in suspicious activity reports describing deepfake media since 2023. Its red flags read like a checklist for a verification flow:

- a photo that is internally inconsistent, or inconsistent with other details (a date of birth far from the face's apparent age);
- identity documents that are inconsistent with each other;
- a third-party webcam plugin during a live check, or an applicant who asks to switch channels because of repeated "glitches";
- a refusal to use multifactor authentication;
- a reverse image search that finds the photo in a gallery of generated faces;
- geographic or device data that doesn't fit the documents.

**Injection attacks** skip the camera entirely: the attacker feeds pre-recorded or generated video into the capture stream through a virtual camera, an emulator or a modified app. NIST notes that emerging attacks pair "digital injection attacks with increasingly effective and available generative AI tools." It requires proofing services to check that media comes from a genuine sensor (detecting a virtual camera, device emulator or jailbroken device) and to analyze all submitted media for signs of manipulation. Remote PAD must meet an impostor attack presentation accept rate below 0.07 and be tested to ISO/IEC 30107-3:2023 ([SP 800-63A-4](https://pages.nist.gov/800-63-4/sp800-63a.html)).

You won't build these defenses; you'll choose a vendor that has them. Ask for injection detection, for PAD test results against that standard, and for device signals you can feed into your own scoring. Then treat a verified identity as one input: verification says who opened the account, not who is using it next month ([Account Takeover](/books/banking-and-lending/account-takeover-and-scams#account-takeover)).

## Biometrics and Retention

A selfie match creates biometric data, and biometric laws apply to it on top of the general privacy laws.

- **The EU and UK:** under GDPR Article 9, biometric data processed "for the purpose of uniquely identifying a natural person" is a special category, generally prohibited unless an exception applies, such as explicit consent ([Article 9](https://gdpr-info.eu/art-9-gdpr/); [GDPR & Privacy](/docs/compliance/gdpr)).
- **Illinois:** the Biometric Information Privacy Act requires a written release before collecting a biometric identifier, a public retention policy, and destruction when the purpose is satisfied or within 3 years of the person's last interaction, whichever comes first. It gives a private right of action with liquidated damages of $1,000 per negligent violation and $5,000 per intentional or reckless one ([740 ILCS 14](https://www.akingump.com/a/web/101105/Biometric-Information-Privacy-Act-740-ILCS-14-1-et-seq..pdf)). A 2024 amendment, in effect since August 2, 2024, made repeated collection of the same identifier from the same person by the same method a single violation with "at most, one recovery," and added "electronic signature" to what counts as a written release ([Public Act 103-0769](https://www.ilga.gov/Legislation/publicacts/view/103-0769)). [Biometric Clocks and Illinois BIPA](/books/workforce/time-clocks-and-biometrics#biometric-clocks-and-illinois-bipa) covers it in more depth.
- **Washington:** [RCW 19.375.020](https://app.leg.wa.gov/RCW/default.aspx?cite=19.375.020) bars enrolling a biometric identifier for a commercial purpose without notice and consent (or a mechanism to prevent later commercial use), and allows retention "no longer than is reasonably necessary."
- **Texas:** [Bus. & Com. Code 503.001](https://tcss.legis.texas.gov/resources/BC/htm/BC.503.htm) requires notice and consent before capturing a biometric identifier for a commercial purpose, limits selling or disclosing it, and requires destruction within a reasonable time, at the latest a year after the purpose for collecting it expires. The attorney general enforces it, with civil penalties of up to $25,000 per violation.

The design that satisfies the strictest of these works everywhere: a separate biometric consent before the camera opens, naming the vendor and the retention period; the vendor holds the template; you store the outcome; and a destroy-by date is set at capture ([Biometric Privacy](/books/property-tech/applications-and-screening#biometric-privacy) applies it to rental applications).

Retention has two clocks. **Regulated verification records** keep their legal schedule, which for the CIP is five years after the account closes, and must survive migrations and vendor changes. **Raw images and biometric templates** are deleted as soon as their purpose is done, which is usually right after the decision or the appeal window. Put both on the schedule by record type ([Retention Schedules by Record Type](/docs/building-blocks/data-retention#retention-schedules-by-record-type)). The decision record outlives the selfie.

## My Default

- **Verify at the act that creates risk,** not at sign-up: the first payout, the first listing, the first transfer out, a limit increase.
- **Run data checks first and documents as step-up.** Most legitimate applicants pass the invisible check; documents and selfies go to the rest.
- **Buy the vendor; own the decision.** The vendor runs checks and returns evidence; my system applies a versioned policy and records why.
- **Store outcomes, never images,** and redact at the vendor when the purpose is done.
- **Every failure has a fix, a retry cap, another route and an appeal.**

## Checklist

- It's known which rules (CIP, CDD, INFORM, DSA, a provider's contract) require verification, and which checks are risk choices.
- Required fields, timing, failure procedures and records follow the rule's text, written down as a versioned policy.
- Verification tiers map to capabilities; gates query verifications in force rather than a flag.
- Data checks run first; document, selfie and liveness are a step-up; a wallet ID is offered where supported; knowledge questions aren't used as verification.
- Businesses are verified as entities, with owners and control persons verified as people and stored as related parties with a last-verified date.
- Vendor sessions are created server-side with an idempotency key; results arrive by signed webhook; template versions are recorded.
- The vendor's outcome and the business's decision are stored separately, with policy version, reviewer and reason.
- No ID images or selfies are stored outside the vendor; support and appeals paths follow the same rule; image access is logged.
- Review queues have deadlines, reasons from a fixed list, and measured overturn rates.
- Re-verification fires on name, ownership or payout changes, document expiry, new reach and risk signals.
- Failure messages say what to fix without revealing fraud signals; retries are capped; a non-biometric route and an appeal exist.
- Adverse action notices go out when a consumer report contributed to a denial.
- Vendor demographic performance is known, and own pass rates are tracked by step, document type and country.
- The vendor detects injection and presentation attacks; device and linkage signals feed fraud scoring.
- Biometric consent is separate and comes before capture; destroy-by dates are set; regulated records keep their own retention clock.

## References

**Regulation**

- [31 CFR 1020.220: Customer identification programs for banks](https://www.law.cornell.edu/cfr/text/31/1020.220), the minimum information, documentary and non-documentary verification, failure procedures, records, list checks and notice
- [31 CFR 1023.220: Customer identification programs for broker-dealers](https://www.law.cornell.edu/cfr/text/31/1023.220), the same program for securities accounts, with verification before or after opening
- [31 CFR 1022.210: AML programs for money services businesses](https://www.law.cornell.edu/cfr/text/31/1022.210), the requirement to verify customer identification
- [31 CFR 1010.230: Beneficial ownership requirements for legal entity customers](https://www.law.cornell.edu/cfr/text/31/1010.230), the 25% ownership and control prongs, reliance on customer information and record periods
- [Federal Register: Customer Due Diligence Requirements for Financial Institutions (May 11, 2016)](https://www.federalregister.gov/documents/2016/05/11/2016-10567/customer-due-diligence-requirements-for-financial-institutions), the CDD final rule, 81 FR 29397, and why the control prong exists
- [FinCEN: Exceptive relief to streamline customer due diligence (February 13, 2026)](https://www.fincen.gov/news/news-releases/fincen-issues-exceptive-relief-streamline-customer-due-diligence-requirements), beneficial owners at the first account, on doubt and on risk-based review
- [FinCEN: Alternative collection method for TIN information (June 27, 2025, updated July 31, 2025)](https://www.fincen.gov/news/news-releases/fincen-permits-banks-use-alternative-collection-method-obtaining-tin-information), obtaining the TIN from a third party
- [Federal Register: Beneficial Ownership Information Reporting Requirement Revision (August 14, 2026)](https://www.federalregister.gov/api/v1/documents/2026-16576.json), the final rule exempting US persons from CTA reporting
- [Federal Register: Customer Due Diligence Requirements for Covered Financial Institutions (November 19, 2026)](https://www.federalregister.gov/documents/2026/11/19/2026-23614/customer-due-diligence-requirements-for-covered-financial-institutions), FinCEN's proposed CDD amendments, docket FINCEN-2026-0298, comments due January 19, 2027
- [15 USC 45f: INFORM Consumers Act](https://www.law.cornell.edu/uscode/text/15/45f), the high-volume seller threshold, collection, 10-day verification and annual certification
- [Digital Services Act Article 30 (reproduction of the Official Journal text)](https://www.springlex.eu/en/packages/dsa/dsa-regulation/article-30/), trader information, best-efforts verification and six-month retention
- [42 USC 405b: Reduction of synthetic identity fraud](https://www.law.cornell.edu/uscode/text/42/405b), eCBSV's purpose, inputs, consent and confirmation
- [15 USC 1681m: Requirements on users of consumer reports](https://www.law.cornell.edu/uscode/text/15/1681m), adverse action notices based on a consumer report
- [GDPR Article 9 (gdpr-info.eu)](https://gdpr-info.eu/art-9-gdpr/), biometric data for unique identification as a special category, and explicit consent
- [Illinois Biometric Information Privacy Act, 740 ILCS 14 (annotated text, Akin Gump)](https://www.akingump.com/a/web/101105/Biometric-Information-Privacy-Act-740-ILCS-14-1-et-seq..pdf), written release, retention schedule, three-year destruction limit and damages
- [Illinois Public Act 103-0769 (SB 2979)](https://www.ilga.gov/Legislation/publicacts/view/103-0769), BIPA's 2024 amendment: one violation and one recovery for repeated collection, electronic signatures as written releases, effective August 2, 2024
- [RCW 19.375.020: Biometric identifiers](https://app.leg.wa.gov/RCW/default.aspx?cite=19.375.020), Washington's notice, consent and retention rules
- [Texas Business and Commerce Code 503.001: Capture or use of biometric identifier](https://tcss.legis.texas.gov/resources/BC/htm/BC.503.htm), notice and consent, limits on disclosure, destruction within a year of the purpose expiring, and the $25,000 civil penalty

**Specifications**

- [NIST SP 800-63A-4: Identity Proofing and Enrollment](https://pages.nist.gov/800-63-4/sp800-63a.html), identity assurance levels, the ban on knowledge-based verification, PAD and injection controls, the 25% demographic requirement, trusted referees and redress
- [NIST CSRC: SP 800-63A-4 final](https://csrc.nist.gov/pubs/sp/800/63/a/4/final), publication date and abstract
- [NISTIR 8280: Face Recognition Vendor Test, Part 3: Demographic Effects (December 2019)](https://nvlpubs.nist.gov/nistpubs/ir/2019/NIST.IR.8280.pdf), false positive and false negative differentials by demographic group

**Reference**

- [FinCEN Alert FIN-2024-Alert004 on deepfake media (November 13, 2024)](https://fincen.gov/system/files/shared/FinCEN-Alert-DeepFakes-Alert508FINAL.pdf), deepfakes against identity verification and the red flag indicators
- [Federal Reserve FedPayments Improvement: Synthetic Identity Payments Fraud](https://fedpaymentsimprovement.org/strategic-initiatives/payments-security/synthetic-identity-payments-fraud/), the definition of synthetic identity fraud
- [IRS: Taxpayer Identification Number (TIN) Matching](https://www.irs.gov/tax-professionals/taxpayer-identification-number-tin-matching), checking name and TIN pairs before filing information returns

**In practice**

- [Stripe: The Verification Sessions API](https://docs.stripe.com/identity/verification-sessions), session reuse, idempotency keys, statuses, events, `last_error` and redaction
- [Stripe: Access verification results](https://docs.stripe.com/identity/access-verification-results), restricted keys, the 48-hour window, 30-second file links and not copying images
- [Persona: Model lifecycle](https://docs.withpersona.com/docs/model-lifecycle), inquiry statuses, the 24-hour expiry and review decisions
- [Plaid: Identity Verification](https://plaid.com/docs/identity-verification/), data, document and selfie steps, retries as new sessions, the two-retry recommendation and overrides of failed steps
- [Apple: Get started with Verify with Wallet](https://developer.apple.com/wallet/get-started-with-verify-with-wallet/), requesting identity or age attributes from an ID in Apple Wallet, the ISO/IEC 18013-5 data model and supported regions
- [Middesk: Business review tasks](https://docs.middesk.com/reference/business-review-tasks.md), the KYB task list and task statuses
