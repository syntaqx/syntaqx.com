+++
title = "Subpoenas, Warrants & Legal Orders"
nav_title = "Legal Requests"
description = "Answering subpoenas, orders and warrants for user data or held funds: intake and verification, emergency and preservation requests, user notice and production."
category = "Compliance"
order = 2107
tags = ["compliance", "legal-process", "law-enforcement", "privacy", "subpoena", "data-retention"]
+++

Any company that holds user data or money will get legal process. A marketplace gets a subpoena for a seller's email and IP addresses, a chat app gets a warrant for a user's messages, a bank gets a levy on an account, a clinic gets a subpoena for records in a lawsuit, and a host gets a request naming an IP address and a time. Each arrives with a deadline, a legal type that decides what it can get, and sometimes an order forbidding you to tell the customer.

Errors cost in both directions. Disclose too much and you break the law that protects your users. Disclose too little, or too late, and you stall an investigation or miss an emergency. Criminals also send fake requests, so a forged warrant can be a data breach.

This page is the shared layer: intake, verification, what each kind of process can compel, preservation, notice, international orders, production and reporting. Neighbors own the adjacent parts. [Data Retention & Deletion](/docs/building-blocks/data-retention#retention-schedules-by-record-type) owns legal holds for litigation, [Audit Trails](/docs/building-blocks/audit-trails#producing-records) owns scoped exports and manifests, and [Social Engineering](/docs/security/social-engineering) owns the impersonation playbook fake requests borrow from. I'm not a lawyer, and this isn't legal advice: every real request goes to counsel, and the rules differ by country, state, industry and the kind of service you run.

## What Arrives

| Process | From | What it does | Clock |
| --- | --- | --- | --- |
| **Subpoena** (administrative, grand jury, trial) | An agency, prosecutor or court | Demands records; under the SCA, basic subscriber data | The return date on its face |
| **Civil subpoena** | A party to a lawsuit | Demands documents or testimony | Federal court: objections due within 14 days of service, or sooner |
| **Court order** (such as a 2703(d) order) | A judge, on a factual showing | Compels non-content records | As stated |
| **Search warrant** | A judge, on probable cause | Compels content | As stated, often short |
| **Pen register or trap and trace order** | A judge | Ongoing collection of addressing data | Up to 60 days, renewable |
| **Preservation request** | Law enforcement | Freezes existing records; discloses nothing | 90 days, renewable once (US) |
| **Emergency disclosure request** | Law enforcement | Asks for voluntary disclosure without process | Immediate |
| **Nondisclosure order** | A judge | Forbids telling the customer or anyone else | As set by the court |
| **Foreign order** (MLAT, CLOUD Act agreement, EU production order) | A foreign authority | Varies by route | EU: 10 days, 8 hours in an emergency |
| **Levy, garnishment, restraining notice** | The IRS, a state tax agency, a court or a creditor | Freezes and takes money | Statutory and state clocks |
| **Child support lien or levy** | A state child support agency | Encumbers or surrenders a parent's assets | State law; banks run a quarterly data match |
| **Court order freezing or turning over an account** | A court (divorce, estate, forfeiture) | As ordered | As ordered |

The sources for each row are in the sections below. The first job for all of them is the same: work out which legal type you hold, because the type, not the requester's tone, decides what you may hand over.

## What Each Can Compel

In the US, the Stored Communications Act (18 U.S.C. 2701 to 2713) governs providers of electronic communication or remote computing services to the public: email, chat, social apps, cloud storage, hosting. It works as a ladder, where more revealing data needs stronger process.

- **Basic subscriber information** comes with a subpoena: name, address, session times and durations, length and types of service, subscriber number or identity (including an assigned IP address), and the "means and source of payment" ([2703(c)(2)](https://www.law.cornell.edu/uscode/text/18/2703)).
- **Other non-content records** (login history, message headers, contacts) need a court order, issued on "specific and articulable facts" showing the records are "relevant and material to an ongoing criminal investigation" ([2703(d)](https://www.law.cornell.edu/uscode/text/18/2703)). The provider can move to quash an order that is unusually voluminous or unduly burdensome.
- **Content** needs a warrant for anything in storage 180 days or less ([2703(a)](https://www.law.cornell.edu/uscode/text/18/2703)). Older content can technically be reached by subpoena or court order with notice to the customer ([2703(b)](https://www.law.cornell.edu/uscode/text/18/2703)), but providers can insist on more: Google requires a search warrant for content such as email, documents and photos ([Google](https://policies.google.com/terms/information-requests?hl=en)).
- **Ongoing collection** of addressing data needs a pen register or trap and trace order, valid for up to 60 days, which also directs the provider not to disclose it ([18 U.S.C. 3123](https://www.law.cornell.edu/uscode/text/18/3123)).

Without process, disclosure is mostly forbidden. A public provider may not knowingly divulge contents, or give records to a government entity, except under listed exceptions such as user consent or an emergency ([2702](https://www.law.cornell.edu/uscode/text/18/2702)). A request on letterhead with no process is a request to break that rule. Doing it right protects you: good-faith reliance on a warrant, court order, grand jury subpoena or preservation request is "a complete defense" to claims under the Act ([2707(e)](https://www.law.cornell.edu/uscode/text/18/2707)).

**Civil litigants can't get content from a provider** without the user's consent. *O'Grady v. Superior Court* (2006) quashed civil subpoenas for a user's email because "the Act makes no exception for civil discovery" ([opinion](https://caselaw.findlaw.com/ca-court-of-appeal/1025400.html)). Records may go to non-government parties ([2702(c)(6)](https://www.law.cornell.edu/uscode/text/18/2702)), so a civil subpoena for subscriber data is a judgment call for counsel. In federal court, written objections are due before the earlier of the compliance date or 14 days after service, and electronic data is produced in the form "ordinarily maintained" or a reasonably usable form ([FRCP 45](https://www.law.cornell.edu/rules/frcp/rule_45)). The usual answer to a civil subpoena for a business customer's content is to send the requester to the customer, as [Who Answers the Subpoena](/books/workplace-and-collaboration/ediscovery-and-export#who-answers-the-subpoena) describes.

**Other businesses follow other statutes.** The ladder above is for communications and storage providers. A bank answers federal agencies under the Right to Financial Privacy Act ([Records: Subpoenas and the Right to Financial Privacy Act](/books/banking-and-lending/legal-process#records-subpoenas-and-the-right-to-financial-privacy-act)). A HIPAA covered entity may answer a subpoena that has no court order only with "satisfactory assurance" that reasonable efforts were made to notify the patient or to secure a qualified protective order ([45 CFR 164.512(e)](https://www.law.cornell.edu/cfr/text/45/164.512)); the broader rules are in [HIPAA](/docs/compliance/hipaa). The shape is the same everywhere: map process type to data type, per jurisdiction, and enforce the map in tooling.

National security letters and FISA orders sit on the same ladder but are a counsel-only path. They can be reported publicly only in bands, such as 0 to 249 for all national security process combined ([50 U.S.C. 1874](https://www.law.cornell.edu/uscode/text/50/1874)).

## Intake and Verification

**Take requests through one channel.** A portal or one published address, with a reference number the requester quotes on every follow-up. Discord accepts requests only through its Government Request Portal, approves accounts only for "a valid governmental email domain," and then verifies identity and agency ([Discord](https://discord.com/safety/360044157931-working-with-law-enforcement)). Requests that land in support queues, sales inboxes or an engineer's DMs get forwarded to that channel and handled from there.

**Store the document as received,** uneditable, with requester, agency, jurisdiction, case number, process type, the identifiers named and the deadline computed at receipt ([Deadlines Are Computed and Stored](/docs/building-blocks/rules-as-data#deadlines-are-computed-and-stored)).

**Verify the requester out of band.** Fake requests are a known attack. The FBI warned in November 2024 that criminals were using compromised US and foreign government email addresses to send fraudulent emergency data requests, and that forum sellers offered ".gov emails" along with "real stolen subpoena documents" ([FBI PIN 20241104-001](https://www.ic3.gov/CSA/2024/241104.pdf)). The FBI's checks are worth adopting as rules:

- Look for doctored signatures and logos.
- Check that the cited law matches the sender: a foreign police force shouldn't cite US Code or attach a US subpoena.
- When in doubt, contact the sender and the originating authority.

For the callback, use a number you find independently, never the one in the request: the same rule [Social Engineering](/docs/security/social-engineering#business-email-compromise-and-payment-fraud) applies to payment changes. A court-issued document can often be checked against the court's docket.

**Resolve identifiers as of the date in question.** A request names a handle, email, phone number, IP address and time, account number or URL. Handles change hands and IP addresses get reassigned, so resolve each identifier against history at the named instant. Record identifiers that match nothing, so the response can say "no such account." Hosts and clouds have the hardest version of this problem: shared IPs, CDNs and resellers ([Resolving the Identifier](/books/hosting-and-cloud/law-enforcement-at-providers#resolving-the-identifier)).

## Emergency Requests

An emergency request asks you to disclose without process. US law permits it but never requires it: a provider *may* disclose contents or records to a government entity if it believes "in good faith" that an emergency "involving danger of death or serious physical injury" requires disclosure without delay ([2702(b)(8), (c)(4)](https://www.law.cornell.edu/uscode/text/18/2702)). Because it's discretionary, you own the judgment, and the written basis for it is your record.

It's also the path attackers target, because urgency is the pitch. The FBI describes fake requests claiming someone "would suffer greatly or die" unless data was provided at once ([FBI PIN](https://www.ic3.gov/CSA/2024/241104.pdf)). My rules:

- **Ask what the emergency is.** Discord asks for the nature of the emergency, the specific data needed, and how that data will help ([Discord](https://discord.com/safety/360044157931-working-with-law-enforcement)). A request that can't answer those questions is either not an emergency or not real.
- **Call back on an independently found number** before disclosing, every time.
- **Disclose the minimum** that addresses the emergency, and require process for anything more.
- **Write the basis down at the time:** who asked, what they said, who verified it and how, and what went out.
- **Staff it.** Someone with authority to decide has to be reachable at night, as with any page-worthy incident.

## Preservation Is Not Disclosure

A preservation request freezes data and hands over nothing. Under [2703(f)](https://www.law.cornell.edu/uscode/text/18/2703), on a government request a provider must preserve records it already holds "pending the issuance of a court order or other process," for 90 days, extendable by another 90 on a renewed request. Preservation covers what exists when the request arrives. It doesn't start collecting new data, and nothing leaves until valid process follows.

A preservation request is a narrow, time-boxed legal hold, so implement it with the hold mechanism [Data Retention](/docs/building-blocks/data-retention#retention-schedules-by-record-type) describes. The scope is the named accounts and record types, and the end date is set at creation. Purge, erasure and account-deletion jobs check holds before every delete, including in backups and archives. The differences from a litigation hold:

| | Preservation request | Litigation hold |
| --- | --- | --- |
| Trigger | A government request naming accounts | Litigation reasonably anticipated |
| Scope | Named accounts and data categories | Custodians, topics, date ranges |
| Duration | Fixed: 90 + 90 days in the US, 60 + 30 under EU preservation orders | Until counsel releases it |
| Ends | Lapses unless renewed or followed by process | Released by counsel |

Let preservations lapse on schedule. Keeping data past the request "just in case" defeats your own retention schedule. On infrastructure, preserving a server's contents means taking a snapshot into a hold store rather than touching the running resource ([What the Provider Can See](/books/hosting-and-cloud/law-enforcement-at-providers#what-the-provider-can-see)).

You can't produce what you don't keep, so short retention for IP logs and message content limits what any request can ever get. Set retention for those records knowing that it is also the ceiling on what you can be compelled to produce.

**Erasure requests meet holds.** A user may ask for deletion while their account is under preservation. GDPR Article 17(3) excepts processing needed for a legal obligation under "Union or Member State law" and for "the establishment, exercise or defence of legal claims" ([GDPR](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32016R0679)). Whether a US request fits either exception is a question for counsel. Mechanically, the erasure job skips records under an active hold, erases the rest, and runs again when the hold ends ([Erasure vs Append-Only Records](/docs/building-blocks/data-retention#erasure-vs-append-only-records)).

## Nondisclosure Orders and User Notice

**Notice is my default.** Telling users their data was requested lets them hire a lawyer and challenge the request before production. Google emails the account holder before disclosing, except where the law prohibits it, in emergencies (it notifies afterwards), or when the account is disabled or hijacked ([Google](https://policies.google.com/terms/information-requests?hl=en)). Discord notifies users and sends a copy of the process unless prohibited, and doesn't notify for preservation or emergency requests ([Discord](https://discord.com/safety/360044157931-working-with-law-enforcement)).

**Only an order or statute removes that default.** Under [2705(b)](https://www.law.cornell.edu/uscode/text/18/2705), a court can order a provider not to tell anyone about a warrant, subpoena or order if notice would endanger someone's life or safety, lead to flight, evidence tampering or witness intimidation, or otherwise seriously jeopardize an investigation. The order lasts "for such period as the court deems appropriate." Some statutes impose silence without an order. Bank staff may not notify "any person named in a grand jury subpoena" about certain financial crime investigations ([12 U.S.C. 3420(b)](https://www.law.cornell.edu/uscode/text/12/3420)), and RFPA delays run up to 90 days at a time with a bar on disclosure ([3409](https://www.law.cornell.edu/uscode/text/12/3409)). A cover letter asking you to keep things confidential is not an order.

**Push back on orders with no end date.** Discord requires a nondisclosure order to be "effective for a finite period" ([Discord](https://discord.com/safety/360044157931-working-with-law-enforcement)). An indefinite order goes to counsel to challenge, not to a filing cabinet.

**Notice is a scheduled job, not a moment at intake.** Store the order's end date on the request, and have a [background job](/docs/architecture/background-jobs#scheduling) send the notice when it lapses. While the order runs, the request must stay hidden from the customer everywhere: support tools, account activity pages, and the user's own data export ([Data Subject Rights](/docs/compliance/gdpr#data-subject-rights)). In the EU, the basis for leaving it out of an access request is GDPR Article 23, which lets Union or member state law restrict data subject rights to safeguard "the prevention, investigation, detection or prosecution of criminal offences" ([GDPR](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32016R0679)); whether a given order rests on such a law is a question for counsel. Support staff can tip off a target as easily as an email can, so restrict the case to the legal team ([Support Access](/docs/security/support-access)).

## International Requests

A foreign authority that wants data from a US company has three routes:

1. **Mutual legal assistance.** The foreign government asks the US government under a treaty, and US prosecutors obtain US process. It's slow, and you answer it like any domestic request.
2. **Direct requests under local law.** Some providers answer these where US law permits. Google LLC provides data only when that is consistent with US law, the requesting country's law, Global Network Initiative principles and its own policies, and its Irish entity applies Irish and EU law, including the GDPR, for users in the EEA and Switzerland ([Google](https://policies.google.com/terms/information-requests?hl=en)).
3. **CLOUD Act agreements.** The CLOUD Act (March 2018) did two things. It requires US providers to produce data in their possession, custody or control "regardless of whether" it's stored inside or outside the US ([18 U.S.C. 2713](https://www.law.cornell.edu/uscode/text/18/2713)). It also allows bilateral agreements under which a partner's police send orders directly to US providers ([DOJ](https://www.justice.gov/criminal/cloud-act-resources)). The UK agreement took effect on October 3, 2022, limited to "serious crimes" ([UK Home Office factsheet](https://www.gov.uk/government/publications/uk-us-data-access-agreement-factsheet/policy-factsheet-on-the-uk-us-data-access-agreement)). The Australian agreement came into force on January 30, 2024 ([Australian notice of commencement](https://www.legislation.gov.au/F2024N00141/asmade/2024-02-14/text/original/epub/OEBPS/document_1/document_1.html), [joint statement](https://www.markdreyfus.com/media/media-releases/joint-statement-by-us-attorney-general-merrick-b-garland-and-australia-attorney-general-mark-dreyfus-kc-mark-dreyfus-kc-mp/)). It covers only offenses punishable by a maximum of at least three years' imprisonment, and it runs for five years unless the parties agree in writing to extend it ([agreement, Articles 1 and 16](https://www.legislation.gov.au/F2022L00111/asmade/2022-02-04/text/original/epub/OEBPS/document_1/document_1.html)). The DOJ lists negotiations with Canada and with the EU but no concluded agreement ([DOJ](https://www.justice.gov/criminal/cloud-act-resources)). <!-- source-gap: eu-us-cloud-act-agreement | status | No EU-US e-evidence agreement concluded; DOJ lists negotiations resumed March 2023 | closes with: a DOJ or European Commission announcement of a concluded or signed EU-US agreement | checked: 2026-12-18 -->

**The EU's e-evidence regime applies from August 18, 2026.** Under [Regulation (EU) 2023/1543](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023R1543), a judicial authority in one member state can send a European Production Order or Preservation Order directly to a provider's designated establishment or legal representative in another. It reaches providers outside the EU that offer services there, with a "substantial connection" shown by an EU establishment or, failing that, by a significant number of users or by targeting member states. Denmark is not bound. What it demands:

- **A named addressee.** Providers offering services in the EU on February 18, 2026 had to designate an establishment or appoint a legal representative by August 18, 2026. Later entrants have six months from when they start. The designation is notified to the central authority of the member state where the addressee sits, with the languages it can be addressed in, and published on a European Judicial Network page ([Directive (EU) 2023/1544](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023L1544), Article 4).
- **Four data categories.** Subscriber data and data requested only to identify the user (IP addresses with source ports and timestamps) can be ordered for any criminal offense. Traffic data and content data need an offense punishable by at least three years, or one of the listed cybercrime, child sexual abuse and terrorism offenses (Articles 3 and 5).
- **Production within 10 days,** and in an emergency "at the latest within eight hours." An emergency means an imminent threat to someone's life, physical integrity or safety, or to critical infrastructure whose disruption would cause such a threat.
- **Preservation for 60 days,** extendable by 30, or longer once a production request has been issued.
- **Penalties up to 2%** of the provider's total worldwide annual turnover for the preceding financial year.

Eight hours is shorter than most companies' path from inbox to decision-maker. A provider in scope needs an always-reachable reviewer, deadlines computed at receipt, and production tooling one trained person can run without an engineer.

**The GDPR limits answering foreign orders directly.** Article 48 says a third-country court or authority decision requiring a controller to transfer or disclose personal data may be recognized or enforced only if based on an international agreement such as a mutual legal assistance treaty, without prejudice to the GDPR's other transfer grounds ([GDPR](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32016R0679)). A US order for EU users' data held by an EU entity is therefore a conflict for counsel, not a routine export. The transfer basics are in [International Transfers](/docs/compliance/gdpr#international-transfers), and civil discovery across borders is in [Cross-Border Discovery](/books/workplace-and-collaboration/ediscovery-and-export#cross-border-discovery).

**Know which legal entity holds each user's data.** That entity decides whose law applies. Record it per account (which entity serves the user), not per request.

## Levies, Garnishments and Freezes

Process against money has its own rules, and they are mostly industry rules, so this page only points to them. The common shape: freeze what the order reaches, protect what the law exempts, wait out a statutory period, pay over, and tell the customer when and how the law says.

- **Bank accounts.** IRS levies freeze funds on deposit when the levy arrives, and the tax code gives a 21-day waiting period before the bank pays ([IRS](https://www.irs.gov/businesses/small-businesses-self-employed/information-about-bank-levies)). A bank served a garnishment order must review each of the debtor's accounts within two business days for federal benefit deposits in a lookback period, which trigger protections ([31 CFR 212.5](https://www.law.cornell.edu/cfr/text/31/212.5)). State child support agencies run a quarterly data match with banks, and a bank served with their lien or levy must "encumber or surrender" the parent's assets ([42 U.S.C. 666(a)(17)](https://www.law.cornell.edu/uscode/text/42/666)). Details, including state tax levies and court orders freezing or turning over an account, are in Banking & Lending's [Levies, Garnishments & Legal Process](/books/banking-and-lending/legal-process).
- **Wages.** Ordinary creditor garnishment is capped at the lesser of 25% of weekly disposable earnings or the amount above 30 times the federal minimum hourly wage ([15 U.S.C. 1673](https://www.law.cornell.edu/uscode/text/15/1673)). Stacking and priority are in Workforce's [Garnishments & Levies](/books/workforce/garnishments-and-levies).
- **Balances in a product** (wallets, marketplace payouts, stored value) get the same kind of orders. Model a legal freeze as a typed hold linked to the request, separate from a fraud or risk hold, because they have different owners, release rules and customer messages ([Freezes, Setoff and Holds](/books/banking-and-lending/legal-process#freezes-setoff-and-holds)).

## Producing the Response

Production is where a request becomes a disclosure. Run it from tooling, never from ad hoc queries.

- **Scope in the job, not the query.** The production job takes the approved accounts, data categories and date range and refuses anything outside them. The map from process type to allowed categories lives in data, keyed by jurisdiction ([Rules as Data](/docs/building-blocks/rules-as-data)): content only under a warrant or equivalent order, subscriber data for a subpoena.
- **Build exports ahead of time** by account, person, date range and record type, in readable formats with time zones stated ([Imports & Exports](/docs/building-blocks/imports-and-exports#exports)).
- **Hash and manifest every package.** List the request reference, the query, the record counts and a SHA-256 for each file. Hashes are how copied electronic data is authenticated in US federal court: Rule 902(14) makes data copied from a device or file self-authenticating when verified by "a process of digital identification" and certified by a qualified person, and the committee note names hash values ([FRE 902](https://www.law.cornell.edu/rules/fre/rule_902)). Records from regularly conducted activity are certified under 902(11), so be ready to provide a custodian certificate.
- **Keep chain of custody.** Record who extracted the data, who reviewed it, how it was delivered, and when. Deliver through the portal or a secure transfer with expiring links, never email attachments.
- **Two people per production.** The approver and the producer differ, and both are recorded.
- **Log access, not just output.** The legal team sees your most sensitive data. Give them a dedicated tool with a reason per session and logged access ([Support Access](/docs/security/support-access#a-reason-for-every-session), [Log Access, Not Just Changes](/docs/building-blocks/audit-trails#log-access-not-just-changes)), never production database credentials.
- **Bill where allowed.** A government entity that obtains data under the SCA pays the provider's reasonable costs of searching for, assembling and producing it ([18 U.S.C. 2706](https://www.law.cornell.edu/uscode/text/18/2706)).

A minimal schema. Industry chapters extend it: [How to Build It](/books/user-generated-platforms/law-enforcement-requests#how-to-build-it) for platforms, with handles and communities, and [How to Build It](/books/banking-and-lending/legal-process#how-to-build-it) for banks, with amounts and protected balances.

```sql
CREATE TABLE legal_requests (
  id                  UUID PRIMARY KEY,
  reference           TEXT NOT NULL UNIQUE,   -- ours; requesters quote it
  requester_kind      TEXT NOT NULL CHECK (requester_kind IN
                        ('law_enforcement', 'court', 'agency', 'private_party')),
  requester_agency    TEXT NOT NULL,
  country             CHAR(2) NOT NULL,       -- issuing jurisdiction
  process_type        TEXT NOT NULL,          -- 'subpoena', 'court_order', 'warrant',
                                              -- 'preservation', 'emergency', 'levy', ...
  responding_entity   TEXT NOT NULL,          -- which legal entity holds the data
  document_sha256     BYTEA NOT NULL,         -- the process as received
  received_at         TIMESTAMPTZ NOT NULL,
  due_at              TIMESTAMPTZ,            -- computed at receipt
  verification        TEXT NOT NULL CHECK (verification IN
                        ('portal', 'callback', 'court_record', 'unverified', 'failed')),
  emergency_basis     TEXT,                   -- written at the time
  nondisclosure_until TIMESTAMPTZ,            -- from an order; NULL if none
  status              TEXT NOT NULL CHECK (status IN ('received', 'in_review',
                        'narrowed', 'produced', 'rejected', 'withdrawn', 'fraudulent')),
  CHECK (process_type <> 'emergency' OR status <> 'produced'
         OR emergency_basis IS NOT NULL)
);

CREATE TABLE legal_request_subjects (
  id               UUID PRIMARY KEY,
  request_id       UUID NOT NULL REFERENCES legal_requests (id),
  identifier       TEXT NOT NULL,             -- as written in the request
  as_of            TIMESTAMPTZ,               -- identifiers change hands
  account_id       UUID,                      -- NULL: no match; the response says so
  hold_id          UUID,                      -- preservation, from the retention system
  notice_due_at    TIMESTAMPTZ,               -- the notice job reads this
  notified_at      TIMESTAMPTZ
);

CREATE TABLE legal_productions (
  id               UUID PRIMARY KEY,
  subject_id       UUID NOT NULL REFERENCES legal_request_subjects (id),
  data_category    TEXT NOT NULL,             -- 'subscriber', 'non_content', 'content'
  period           TSTZRANGE NOT NULL,
  manifest_sha256  BYTEA NOT NULL,
  approved_by      UUID NOT NULL,
  produced_by      UUID NOT NULL,
  delivered_at     TIMESTAMPTZ NOT NULL,
  CHECK (approved_by <> produced_by)
);
```

Fraud is a status, so fake requests get closed, reported to the impersonated agency, and counted. A request that also orders content removed gets a row in your takedown system too, linked to this one.

## Transparency Reports

A transparency report publishes counts of the requests you received and how you answered. If the request records above are complete, the report is a query. Count by:

- Country and process type (subpoena, order, warrant, emergency, preservation, foreign route).
- Outcome: some data produced, none produced, rejected, withdrawn, redirected to a business customer.
- Data category produced, with content broken out.
- Accounts specified, and users notified.
- Fraudulent requests caught.

National security process can only be published in the statutory bands and delays: for example, combined totals in bands of 250 every six months, or bands of 100 annually covering a year that ended at least a year earlier ([50 U.S.C. 1874](https://www.law.cornell.edu/uscode/text/50/1874)). Platforms under the EU's Digital Services Act and similar regimes have mandated reports on top. What they count, and how to keep several reports consistent, is in [Transparency Reporting](/books/user-generated-platforms/transparency-reporting#what-the-voluntary-reports-count).

A first report that says "zero requests" is still worth publishing, because it gives later reports a baseline.

## My Default

For a company holding user data or balances without an in-house legal team:

- **Publish a law enforcement guide** with one intake channel, the process you require for each data category, and your notice policy.
- **Require a warrant for content,** whatever the statute's older-content exceptions allow, and send civil requests for business customers' data to the customer.
- **Verify every requester out of band,** and treat emergency requests as the highest-risk path: written basis, callback, minimum disclosure.
- **Preserve on receipt** with a dated hold, and let it lapse on schedule.
- **Notify users by default,** suppress notice only under an order or statute, and challenge orders without an end date.
- **Produce from a reviewed job** with a hashed manifest and two people.
- **Retain outside counsel before the first request arrives,** and designate an EU addressee if the e-evidence regime reaches you.

What would change this: a bank, health provider or carrier has sector statutes that replace parts of this (the RFPA, HIPAA), and a company whose customers are businesses can route most requests to them.

## Checklist

- One intake channel, published, with a reference number per request and the document stored uneditable.
- Every requester verified out of band on an independently found number; fakes closed as fraudulent, reported and counted.
- Process type captured at intake, and the allowed data categories enforced by the production job, per jurisdiction.
- Deadlines (return dates, 10 days, 8 hours, 21 days) computed and stored at receipt, with someone reachable to meet the short ones.
- Emergency disclosures limited to the minimum, with the good-faith basis written at the time.
- Preservation implemented as a dated hold that purge, erasure and backup expiry all respect, and that lapses unless renewed.
- Identifiers resolved as of the named date; unmatched ones recorded.
- Nondisclosure end dates stored; user notice sent by a scheduled job when they lapse; requests hidden from support tools and user exports meanwhile.
- The legal entity holding each user's data recorded per account.
- Legal freezes on balances modeled as typed holds linked to the request, separate from risk holds.
- Productions scoped, hashed, manifested, approved by a second person and delivered securely; every access by the legal team logged.
- Transparency counts available as a query by country, process type and outcome.

## References

**Regulation**

- [18 U.S.C. 2702: Voluntary disclosure of customer communications or records](https://www.law.cornell.edu/uscode/text/18/2702), the bar on divulging, consent, emergency disclosure of contents and records, and records to non-government parties
- [18 U.S.C. 2703: Required disclosure of customer communications or records](https://www.law.cornell.edu/uscode/text/18/2703), warrants for content, subscriber data by subpoena, the 2703(d) standard and 90-day preservation with a 90-day extension
- [18 U.S.C. 2705: Delayed notice](https://www.law.cornell.edu/uscode/text/18/2705), 90-day delayed notice and orders precluding notice
- [18 U.S.C. 2706: Cost reimbursement](https://www.law.cornell.edu/uscode/text/18/2706), reasonable costs paid by the government entity
- [18 U.S.C. 2707: Civil action](https://www.law.cornell.edu/uscode/text/18/2707), the good-faith reliance defense in (e)
- [18 U.S.C. 2713: Required preservation and disclosure regardless of location](https://www.law.cornell.edu/uscode/text/18/2713), the CLOUD Act's reach to data stored abroad
- [18 U.S.C. 3123: Issuance of an order for a pen register or trap and trace device](https://www.law.cornell.edu/uscode/text/18/3123), 60-day orders and provider nondisclosure
- [50 U.S.C. 1874: Public reporting by persons subject to orders](https://www.law.cornell.edu/uscode/text/50/1874), the reporting bands and delays for national security process
- [12 U.S.C. 3409: Delayed notice](https://www.law.cornell.edu/uscode/text/12/3409), RFPA delays of up to 90 days and the bar on disclosure
- [12 U.S.C. 3420: Grand jury information](https://www.law.cornell.edu/uscode/text/12/3420), the bar on notifying a person named in a grand jury subpoena
- [45 CFR 164.512](https://www.law.cornell.edu/cfr/text/45/164.512), HIPAA disclosures for judicial proceedings and law enforcement
- [31 CFR 212.5](https://www.law.cornell.edu/cfr/text/31/212.5), the two-business-day account review for federal benefit deposits when a garnishment order arrives
- [15 U.S.C. 1673](https://www.law.cornell.edu/uscode/text/15/1673), the federal limit on wage garnishment
- [42 U.S.C. 666](https://www.law.cornell.edu/uscode/text/42/666), the quarterly child support data match with banks and the duty to encumber or surrender assets on a lien or levy
- [Federal Rule of Civil Procedure 45](https://www.law.cornell.edu/rules/frcp/rule_45), civil subpoenas, the 14-day objection deadline and the form of electronic production
- [Federal Rule of Evidence 902](https://www.law.cornell.edu/rules/fre/rule_902), certified business records and data authenticated by hash
- [O'Grady v. Superior Court, 139 Cal. App. 4th 1423 (2006)](https://caselaw.findlaw.com/ca-court-of-appeal/1025400.html), no civil discovery exception in the Stored Communications Act
- [Regulation (EU) 2023/1543 (e-evidence)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023R1543), application from August 18, 2026, substantial connection, Denmark, 10-day and 8-hour deadlines, 60-day preservation and 30-day extension, penalties up to 2% of turnover, and the four data categories (Articles 3 and 5)
- [Directive (EU) 2023/1544](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023L1544), designated establishments and legal representatives by August 18, 2026, six months for later entrants, and Article 4 notification to the member state's central authority
- [Regulation (EU) 2016/679 (GDPR)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32016R0679), Article 17(3) exceptions to erasure, Article 23 restrictions of rights for criminal investigations, and Article 48 on third-country orders
- [Agreement between Australia and the United States on Access to Electronic Data for the Purpose of Countering Serious Crime](https://www.legislation.gov.au/F2022L00111/asmade/2022-02-04/text/original/epub/OEBPS/document_1/document_1.html), the three-year serious crime threshold (Article 1) and five-year term (Article 16)
- [Data Access Agreement (Notice of Commencement of Agreement) Instrument 2024](https://www.legislation.gov.au/F2024N00141/asmade/2024-02-14/text/original/epub/OEBPS/document_1/document_1.html), entry into force for Australia on January 30, 2024

**Reference**

- [US Department of Justice: CLOUD Act resources](https://www.justice.gov/criminal/cloud-act-resources), enactment, the UK and Australia agreements, and negotiations with Canada and the EU
- [UK Home Office: Policy factsheet on the UK-US Data Access Agreement](https://www.gov.uk/government/publications/uk-us-data-access-agreement-factsheet/policy-factsheet-on-the-uk-us-data-access-agreement), entry into force on October 3, 2022 and the serious crime limit
- [Joint statement by US Attorney General Merrick B. Garland and Australian Attorney-General Mark Dreyfus](https://www.markdreyfus.com/media/media-releases/joint-statement-by-us-attorney-general-merrick-b-garland-and-australia-attorney-general-mark-dreyfus-kc-mark-dreyfus-kc-mp/), January 31, 2024, bringing the US-Australia agreement into force
- [IRS: Information about bank levies](https://www.irs.gov/businesses/small-businesses-self-employed/information-about-bank-levies), funds frozen on receipt and the 21-day waiting period

**In practice**

- [FBI: Private Industry Notification 20241104-001 (PDF)](https://www.ic3.gov/CSA/2024/241104.pdf), fraudulent emergency data requests from compromised government email accounts, and the review checks for recipients
- [Google: How Google handles government requests for user information](https://policies.google.com/terms/information-requests?hl=en), narrowing requests, user notice and its exceptions, emergency disclosure, process by data type, and requests from outside the US
- [Discord: Working with law enforcement](https://discord.com/safety/360044157931-working-with-law-enforcement), the verified portal, emergency request contents, 90-day preservation, notice and finite nondisclosure orders, cost reimbursement and EEA requests
