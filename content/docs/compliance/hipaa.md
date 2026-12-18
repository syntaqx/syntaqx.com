+++
title = "HIPAA"
description = "HIPAA for engineers: covered entities and business associates, the BAA chain, what the Security Rule asks of a system, breach deadlines, and de-identification."
category = "Compliance"
order = 905
tags = ["compliance", "hipaa", "privacy", "security", "healthcare"]
+++

A leaked card number is reissued in a week; a leaked diagnosis follows a person for life. HIPAA, passed as US health care moved to electronic records and claims, sets a federal floor for how US health information is used, disclosed and protected, with civil penalties and, for knowing misuse, criminal ones.

HIPAA is **technology neutral and risk based**. It rarely says "use this algorithm" or "rotate keys every 90 days". It says: assess what could go wrong with the health data you hold, put reasonable safeguards in place, and document why they're reasonable. That frustrates teams who want a checklist, but an honest risk analysis makes most answers obvious.

This covers what HIPAA asks of a system's design. It isn't legal advice: whether and how it applies depends on your role and contracts, a question for counsel.

## Who It Applies To

HIPAA covers particular organizations, not health data in general:

- **Covered entities:** health plans, clearinghouses, and providers who conduct certain transactions (like claims) electronically.
- **Business associates:** anyone who creates, receives, maintains or transmits protected health information *on behalf of* a covered entity (a clinic scheduler, billing processor, cloud host, transcription service), and *their* subcontractors that touch the data.

A fitness app collecting heart rate directly from users is generally not covered (other laws may still apply); the same data from a hospital under contract is. **The data's path, not its content, decides.**

**Protected health information (PHI)** is individually identifiable health information held by a covered entity or business associate: not just diagnoses, but a name next to an appointment time, or an email in a billing record.

## The Business Associate Agreement

A covered entity may share PHI with a business associate only under a **business associate agreement (BAA)**, in which the associate promises to use the data only as permitted, safeguard it under the Security Rule, report breaches, and impose the same terms on its subcontractors, all the way down. If your product handles PHI, you need a BAA with your customer and with **every vendor that could see that PHI**:

- Your cloud provider, which signs only for listed services: check every service you use is on the list.
- Logging, tracing and error tracking: PHI leaks into logs, stack traces and request bodies more often than planned.
- Email and SMS providers, if notifications identify anyone.
- Your **LLM provider**. Sending a patient note to a model API is a disclosure. Providers typically offer a BAA only for specific products and configurations, often with retention off; a free tier or personal key isn't covered.
- Support tooling: customers will paste PHI into tickets.

The rule: **keep an inventory of every system PHI can reach, and treat "no BAA" as "PHI must never get here."** Usually that means scrubbing at the boundary, so the error tracker and analytics tool only receive identifiers meaningless outside your system.

## The Three Rules

**The Privacy Rule** governs *use and disclosure*: when PHI may be used for treatment, payment and operations, when a patient's authorization is needed, and patients' rights to access and amend their records. For engineers the key idea is **minimum necessary**: a billing role doesn't see clinical notes, and APIs and exports return only the fields a consumer needs.

**The Security Rule** requires **administrative, physical and technical safeguards** for electronic PHI, starting with a **risk analysis** of the PHI you hold, from which everything else follows.

Its specifications are **required** or **addressable**, and addressable doesn't mean optional: implement the safeguard if it's reasonable for you; if not, document why and implement an equivalent alternative where reasonable. Encryption at rest and in transit are addressable today, but a cloud system can hardly justify skipping them. Treat them as required.

**The Breach Notification Rule** covers compromised *unsecured* PHI. An impermissible use or disclosure is *presumed* a breach unless a documented risk assessment shows a low probability the data was compromised. Then:

| Who must be told | When |
| --- | --- |
| **Affected individuals** | Without unreasonable delay, no later than 60 calendar days after discovery |
| **Prominent media** in the state | Within 60 days, if more than 500 residents of a state or jurisdiction are affected |
| **HHS** | With the individuals if 500 or more are affected; otherwise logged and reported within 60 days of year end |
| **The covered entity** (by a business associate) | Without unreasonable delay, no later than 60 calendar days after discovery |

"Discovery" is the first day the breach is known **or would have been known with reasonable diligence**. An unmonitored audit log doesn't stop the clock; it starts on the day you would have noticed.

The key word is *unsecured*. Losing PHI encrypted in line with HHS guidance isn't a reportable breach: encryption turns a lost laptop from a press release into an incident. The runbook for these clocks, and regimes that may run alongside them, is [Security Incidents & Breaches](/docs/security/breach-response).

## What It Means for a System

| Safeguard | What to build |
| --- | --- |
| **Encryption** | TLS in transit; encryption at rest for every store, backup and replica holding PHI; managed keys with restricted access |
| **Access control** | Unique user IDs, SSO, MFA, roles scoped to minimum necessary, session timeout, an emergency access procedure |
| **Audit controls** | Who viewed or changed which patient's records, tamper-evident and reviewed; reads matter as much as writes |
| **Integrity** | Evidence PHI wasn't improperly altered: append-only history, database constraints |
| **Transmission** | No PHI in URLs, query strings or email subjects; signed, encrypted integrations |
| **Contingency** | Backups, a tested restore, a plan for operating during an outage; [Disaster Recovery](/docs/operations/disaster-recovery) |
| **Development** | No production PHI in development or test; synthetic or de-identified data instead |

## De-identification

Properly **de-identified** data isn't PHI, so HIPAA stops applying. De-identification is health care's most powerful scope reduction, the equivalent of [tokenization](/docs/security/sensitive-data) for card data. Two methods:

- **Safe Harbor:** remove 18 specified identifiers of the individual and their relatives, employers and household (names, geography smaller than a state with limited ZIP exceptions, all date elements except the year, phone numbers, emails, record and device numbers, full-face photos and more), *and* have no actual knowledge that what remains identifies someone.
- **Expert Determination:** a qualified expert applies statistical methods and documents a very small risk of re-identification.

Safe Harbor is mechanical and conservative, and losing dates ruins many analyses. Expert Determination keeps more utility but costs an expert's time. Either way, de-identify **before** data leaves the PHI boundary: warehouses, analytics and training sets built on de-identified data need no BAAs and are far cheaper to protect.

## There Is No HIPAA Certification

No government body certifies HIPAA compliance. A "HIPAA certified" vendor passed some third party's assessment, which may be valuable but doesn't transfer to you or replace the BAA. Health care customers get assurance from HITRUST or a [SOC 2](/docs/compliance/soc-2) report mapped to the Security Rule.

## The Pending Security Rule Update

On January 6, 2025, HHS proposed a substantial revision of the Security Rule. It would remove the required and addressable distinction, and require encryption of PHI at rest and in transit, multi-factor authentication, a written asset inventory and network map, and procedures to restore critical systems within 72 hours. **As of December 2026 it remains a proposed rule:** the Federal Register lists no final rule or withdrawal under its RIN (0945-AA22), so check there before treating its specifics as obligations. <!-- source-gap: hipaa-security-nprm | status | HIPAA Security Rule NPRM (RIN 0945-AA22) still proposed, not final or withdrawn | closes with: a final rule or withdrawal notice in the Federal Register | checked: 2026-12-14 --> Most of what it proposes is what an honest risk analysis concludes anyway.

## References

**Specifications**

- [eCFR: 45 CFR Part 164, Subpart C (Security Rule)](https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-C/part-164/subpart-C), administrative, physical and technical safeguards
- [eCFR: 45 CFR Part 164, Subpart D (Breach Notification)](https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-C/part-164/subpart-D), notification to individuals, media and HHS
- [Federal Register: HIPAA Security Rule To Strengthen the Cybersecurity of Electronic Protected Health Information](https://www.federalregister.gov/documents/2025/01/06/2024-30983/hipaa-security-rule-to-strengthen-the-cybersecurity-of-electronic-protected-health-information), the January 2025 proposed rule

**Reference**

- [LII: 45 CFR 160.103, Definitions](https://www.law.cornell.edu/cfr/text/45/160.103), covered entity, business associate and protected health information
- [LII: 45 CFR 164.306, Security standards: General rules](https://www.law.cornell.edu/cfr/text/45/164.306), what addressable requires
- [LII: 45 CFR 164.312, Technical safeguards](https://www.law.cornell.edu/cfr/text/45/164.312), access control, audit controls, integrity and transmission security
- [LII: 45 CFR 164.402, Definitions (Breach)](https://www.law.cornell.edu/cfr/text/45/164.402), the presumption of breach and the risk assessment
- [LII: 45 CFR 164.404, Notification to individuals](https://www.law.cornell.edu/cfr/text/45/164.404), the 60-day limit and when a breach counts as discovered
- [LII: 45 CFR 164.408, Notification to the Secretary](https://www.law.cornell.edu/cfr/text/45/164.408), the 500-individual threshold and annual logging
- [LII: 45 CFR 164.514, De-identification and minimum necessary](https://www.law.cornell.edu/cfr/text/45/164.514), Safe Harbor's 18 identifiers and Expert Determination

**In practice**

- [AWS: HIPAA compliance](https://aws.amazon.com/compliance/hipaa-compliance/), a cloud BAA covering only listed eligible services under shared responsibility
