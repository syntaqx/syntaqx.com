+++
title = "GDPR & Privacy"
description = "GDPR as a design constraint: lawful bases, controllers and processors, data subject rights, transfers, 72-hour breach notice, and how each maps onto a system."
category = "Compliance"
order = 2101
tags = ["compliance", "gdpr", "privacy", "data"]
+++

The GDPR treats information about a person as theirs in a meaningful sense, and its protection as a fundamental right rather than consumer protection. So it reaches far: it applies to any organization in the EU, and to any organization anywhere that offers goods or services to people in the EU or monitors their behavior. If Europeans use your product, it applies to you.

For engineering it comes down to four ideas: a **reason** for every piece of personal data you process; the ability to **find** a person's data and act on it when they ask; **protection** in proportion to the risk; and the ability to **show your work**. Most of the cost is finding: it requires knowing where data lives, and most systems don't.

I'm not a lawyer; this describes how the regulation shapes system design, not legal advice. How it applies depends on what you process, why and where, a question for counsel.

## Lawful Bases

Processing personal data is unlawful unless one of six bases in Article 6 applies:

| Basis | When it fits |
| --- | --- |
| **Consent** | Freely given, specific, informed, unambiguous, and as easy to withdraw as to give. For optional things like marketing email |
| **Contract** | Necessary to perform a contract with the person, like an address to ship an order |
| **Legal obligation** | Required by law, like keeping invoices for tax |
| **Vital interests** | Protecting someone's life; rare in software |
| **Public task** | Public authorities exercising official functions |
| **Legitimate interests** | Necessary for a legitimate interest and not overridden by the person's rights. Fraud prevention and security logging usually live here |

The common mistake is consent for everything. It's the most fragile basis: it can be withdrawn any time, and it isn't valid if the service is conditioned on it. Processing needed to run the product belongs under contract; security and fraud under legitimate interests. Record the basis per purpose, because it decides which rights apply: portability applies only to consent and contract.

## Controllers, Processors and the DPA

- **A controller** decides why and how personal data is processed: a business, for its customer and employee data.
- **A processor** processes it on a controller's behalf and instructions. An API platform is a processor for its customers' end users' data, and a controller for its customers' account data.

A controller may only use processors under a contract with the terms Article 28 requires: process only on documented instructions, keep data confidential and secure, use subprocessors only with authorization and on the same terms, help with requests and breaches, and delete or return data at the end. That's the **data processing agreement (DPA)**. Expect every business customer to ask you to sign theirs or offer yours; review the DPA of every [vendor](/docs/technical-decisions/build-vs-buy) you add (in a [vendor security review](/docs/security/vendor-security)); and publish a list of your **subprocessors**, updated before you add one.

## Data Subject Rights

People can **access** a copy of their data, **rectify** it, **erase** it, **restrict** or **object to** processing, and **port** it to another service in a machine-readable format. A controller must respond **within one month**, extendable by two more for complex or numerous requests if the person is told why within the first.

Each right is a feature, and all need one thing: finding everything you hold about a person.

- **Access and portability** are an export: a job that walks every store by the person's identifiers and produces a JSON or CSV bundle ([Imports & Exports](/docs/building-blocks/imports-and-exports#exporting-for-data-portability)). Build it once as a feature, not ad hoc queries per request.
- **Erasure** is the hard one, because data has copies: replicas, caches, search indexes, warehouses, logs, backups, third parties. It doesn't apply where law requires keeping data, so the system must know *why* each record is held. [Data Retention](/docs/building-blocks/data-retention) covers the mechanics, including letting backups age out instead of editing them.
- **Rectification and restriction** need a way to correct data everywhere it was copied, and a flag that stops processing without deleting.

## Privacy by Design and by Default

Article 25 makes good engineering a legal duty. **By design** means pseudonymization, minimization and security built into the architecture. **By default** means defaults process only what each purpose needs: optional fields are optional, profiles aren't public unless the person makes them so, analytics collects what it needs, not everything it can.

Two documents make the thinking visible:

- **Records of processing activities** (Article 30): what you process, why, about whom, shared with whom, transferred where, kept how long, and secured how. The under-250-employee exemption covers only occasional, low-risk processing without special categories, almost no software company. Generate it from a data inventory you maintain.
- **Data protection impact assessments** (Article 35), required before processing likely to pose high risk to people: large-scale sensitive data, systematic monitoring, profiling with machine learning. A DPIA is a [threat model](/docs/security/threat-modeling) whose victims are the data subjects, not the company.

## International Transfers

Personal data may leave the European Economic Area only to a country the Commission found adequate, or with appropriate safeguards. For the US, two mechanisms:

- **The EU-US Data Privacy Framework (DPF),** the third attempt after Safe Harbor and Privacy Shield were struck down by the Court of Justice. US companies self-certify, and transfers to them are covered by the Commission's 2023 adequacy decision. In September 2025 the General Court dismissed a challenge to it (*Latombe v Commission*); the challenger appealed to the Court of Justice on October 31, 2025 (Case C-703/25 P), and as of December 2026 I found no judgment, so the appeal is pending. <!-- source-gap: latombe-appeal-status | status | the Court of Justice appeal in Case C-703/25 P is undecided as of December 2026 | closes with: a CJEU judgment or Advocate General opinion (InfoCuria showed the case Pending on 2026-12-14, with one order of June 4, 2026, ECLI:EU:C:2026:465, whose text I couldn't open) | checked: 2026-12-14 --> It's valid as of 2026, but with two predecessors invalidated, a prudent design doesn't rest on it alone.
- **Standard Contractual Clauses (SCCs),** model contract terms plus a transfer impact assessment of the destination's laws. They survive if the DPF falls, so most DPAs include them anyway.

The engineering lever is **data residency**: keeping data that needn't leave the EU in an EU region makes most transfer questions disappear. Know where each vendor processes data, including support tools and the observability stack.

## Breach Notification

A controller must notify its supervisory authority **without undue delay and, where feasible, within 72 hours** of becoming aware of a breach, unless it's unlikely to put people at risk. If the risk is high, people must be told too, unless the data was unintelligible to the attacker (encrypted, for example). A processor notifies its controller without undue delay.

72 hours is achievable only if detection, triage and the notification decision are already part of [Incident Response](/docs/operations/incident-response), and logs say *whose* data was affected. "We can't tell which users were exposed" means notifying all of them. The rest of the breach runbook, and other regimes' clocks, are in [Security Incidents & Breaches](/docs/security/breach-response).

A **data protection officer** is mandatory for public authorities and for organizations whose core activities are large-scale monitoring of people or large-scale processing of special categories (health, biometrics) or criminal records. The DPO is independent, reports to the highest level of management, and is involved from the start. Health data carries further EU rules, the European Health Data Space among them ([The EU](/books/health-tech/eu-health-data)).

## Mapping It onto a System

| Obligation | Engineering practice |
| --- | --- |
| Know what you hold | A data inventory: each store's personal fields, purpose, lawful basis and retention, kept in code or schema annotations |
| Minimize | No field without a purpose; drop it when the purpose ends |
| Protect | Encryption, access control, pseudonymous IDs in analytics; [Sensitive Data](/docs/security/sensitive-data) |
| Keep it out of logs | Redact at the logger, opaque IDs in traces and metrics; [Logs](/docs/observability/logs#what-not-to-log) |
| Honor rights | Export and delete as built features that walk every store, with an audit record per request |
| Control vendors | DPAs with every processor, a public subprocessor list, region pinning where possible |

## CCPA and CPRA

California's Consumer Privacy Act, amended by the California Privacy Rights Act, is the most significant US state law. It applies to for-profit businesses past revenue or data-volume thresholds for Californians, and gives consumers rights to know, delete and correct their information, opt out of its sale or sharing, and limit use of sensitive data, enforced by a dedicated agency. It rests on notice and opt-out, not lawful bases, but the engineering is nearly identical: a system that can find, export and delete a person's data and honor an opt-out flag everywhere satisfies most of both. More states have followed, so build the capability once, not per jurisdiction.

California's privacy agency has added duties beyond rights requests. Its regulations on cybersecurity audits, risk assessments and automated decisionmaking technology (ADMT), approved September 22, 2025, took effect January 1, 2026:

- **Risk assessments** are required from that date, with an attestation and a summary due to the agency by April 1, 2028.
- **Businesses using ADMT** for significant decisions must comply from January 1, 2027.
- **Cybersecurity audit** certifications are due April 1, 2028, 2029 or 2030 for businesses making over $100 million, $50 million to $100 million, or under $50 million.

[US State Privacy Laws](/docs/compliance/us-state-privacy) covers other states and these rules in depth.

## References

**Specifications**

- [EUR-Lex: Regulation (EU) 2016/679 (General Data Protection Regulation)](https://eur-lex.europa.eu/eli/reg/2016/679/oj), the official text
- [European Commission: Standard contractual clauses (SCC)](https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection/standard-contractual-clauses-scc_en), the model clauses for international transfers
- [Data Privacy Framework Program](https://www.dataprivacyframework.gov/), US self-certification and the list of participating companies

**Reference**

- [GDPR-Info: Article 6, Lawfulness of processing](https://gdpr-info.eu/art-6-gdpr/), the six lawful bases
- [GDPR-Info: Article 12, Transparent information and modalities](https://gdpr-info.eu/art-12-gdpr/), the one-month deadline and its extension
- [GDPR-Info: Article 17, Right to erasure](https://gdpr-info.eu/art-17-gdpr/), when erasure applies and its exceptions
- [GDPR-Info: Article 20, Right to data portability](https://gdpr-info.eu/art-20-gdpr/), portability limited to consent and contract
- [GDPR-Info: Article 25, Data protection by design and by default](https://gdpr-info.eu/art-25-gdpr/), the design duty
- [GDPR-Info: Article 28, Processor](https://gdpr-info.eu/art-28-gdpr/), the required terms of a data processing agreement
- [GDPR-Info: Article 30, Records of processing activities](https://gdpr-info.eu/art-30-gdpr/), the record and the narrow under-250 exemption
- [GDPR-Info: Article 33, Notification to the supervisory authority](https://gdpr-info.eu/art-33-gdpr/), the 72-hour rule and processor duties
- [GDPR-Info: Article 35, Data protection impact assessment](https://gdpr-info.eu/art-35-gdpr/), when a DPIA is required
- [GDPR-Info: Article 37, Designation of the data protection officer](https://gdpr-info.eu/art-37-gdpr/), when a DPO is mandatory
- [CJEU: Press release No 106/25, General Court dismisses action against the EU-US framework (PDF)](https://curia.europa.eu/jcms/upload/docs/application/pdf/2025-09/cp250106en.pdf), the September 2025 Latombe judgment
- [EUR-Lex: Case C-703/25 P, appeal brought on 31 October 2025 by Philippe Latombe](https://eur-lex.europa.eu/eli/C/2025/6610/oj/eng), the appeal against the General Court's judgment in T-553/23
- [California Attorney General: California Consumer Privacy Act](https://oag.ca.gov/privacy/ccpa), CCPA rights as amended by the CPRA
- [California Privacy Protection Agency: CCPA updates, cybersecurity audits, risk assessments, ADMT and insurance regulations](https://cppa.ca.gov/regulations/ccpa_updates.html), approved by the Office of Administrative Law on September 22, 2025, effective January 1, 2026
- [California Privacy Protection Agency: California finalizes regulations to strengthen consumers' privacy (September 23, 2025)](https://cppa.ca.gov/announcements/2025/20250923.html), the risk assessment, ADMT and cybersecurity audit compliance dates and revenue tiers

**In practice**

- [EDPB: Guidelines 4/2019 on Article 25, Data Protection by Design and by Default](https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-42019-article-25-data-protection-design-and_en), what regulators expect by design and by default to look like
- [ICO: UK GDPR guidance and resources](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/), practical guidance on lawful bases, rights and DPIAs from the UK regulator
