+++
title = "Security Programs & the CISO"
nav_title = "Security Program"
description = "Who owns security at each stage, frameworks as maps not goals, the first security hire, CISO reporting lines, SEC disclosure, and metrics that mean something."
category = "Security"
order = 726
tags = ["security", "ciso", "governance", "risk", "compliance"]
+++

A security program is the answer to "who decides how much risk the company takes, and how does anyone know it's working?" Every company has one, deliberately or not: before anyone is in charge, the answer is whoever last configured the cloud account. The other pages in this section are the controls. This one is the layer that picks which controls come first, who owns them, and how anyone above engineering learns whether they're working.

## Before There's a Security Team

Someone owns security from day one, by name. In a small company that's the CTO or a senior engineer who wants it, with time set aside, not a hobby. Their job is a short list:

- The basics that stop most attacks: SSO and phishing-resistant MFA everywhere ([Infrastructure Access](/docs/security/infrastructure-access)), no long-lived keys ([Secrets Management](/docs/security/secrets-management)), patching through the normal deploy ([Vulnerability Management](/docs/security/vulnerability-management)), managed laptops ([Devices & Endpoints](/docs/security/devices)), and backups an attacker's credentials can't delete.
- A way to receive reports and a plan for [incidents](/docs/security/breach-response).
- A cyber insurance policy, with the claims hotline and the insurer's panel of breach counsel and forensics firms known before the first incident, because policies commonly cover panel vendors called through the hotline ([Cyber Insurance](/books/insurance/cyber-insurance)).
- Answering customer security questionnaires honestly, which forces the rest into the open.

"Everyone owns security" without a name means nobody does. The named owner doesn't do all the work; they make sure it gets done and say no when something would undo it.

## The Program by Stage

| Stage | Adds | Typical owner |
| ----- | ---- | ------------- |
| **Startup** | The basics above, a [threat model](/docs/security/threat-modeling) for risky designs, scanning in CI, a disclosure channel | CTO or a named engineer |
| **Scale-up, selling to enterprises** | [SOC 2](/docs/compliance/soc-2), written policies that match practice, [vendor reviews](/docs/security/vendor-security), centralized [logging and detection](/docs/security/detection), a yearly [pen test](/docs/security/security-testing), MDR (managed detection and response: an outside team watching your alerts around the clock), a risk register | First security engineer, then a security lead |
| **Enterprise or regulated** | A security team with specialties (product, cloud, detection, GRC: governance, risk and compliance), [ISO 27001](/docs/compliance/soc-2#soc-2-and-iso-27001) or sector rules ([PCI DSS](/docs/compliance/pci-dss), [HIPAA](/docs/compliance/hipaa)), board reporting, purple and [red team](/docs/security/security-teams) exercises | A CISO |

Each stage keeps everything from the one before. The common failure is skipping the startup row on the way to the scale-up row: a SOC 2 report earned on top of shared admin passwords.

## Frameworks Are Maps, Not Goals

Frameworks are useful for finding what you've forgotten and for describing your program to people who think in them. They're harmful when certification becomes the goal and the controls become paperwork.

- **[NIST Cybersecurity Framework 2.0](https://www.nist.gov/cyberframework)** (February 2024) organizes everything into six functions: Govern, Identify, Protect, Detect, Respond and Recover. Govern is the addition in 2.0, on the grounds that "cybersecurity is a major source of enterprise risk" that leaders weigh alongside finance and reputation ([NIST: CSF 2.0 release](https://www.nist.gov/news-events/news/2024/02/nist-releases-version-20-landmark-cybersecurity-framework)). It's the best structure for a board conversation and says nothing about which control to do first.
- **[CIS Controls v8.1](https://www.cisecurity.org/controls/v8-1)** is the practical starting list. Its Implementation Groups sort the safeguards by maturity, and IG1 is "essential cyber hygiene," the baseline CIS says every enterprise should start with ([CIS: Implementation Groups](https://www.cisecurity.org/controls/implementation-groups)). v8.1 added a Govern function to match CSF 2.0.
- **[OWASP SAMM](https://owaspsamm.org/model/)** (version 2) is the maturity model for application security specifically: five business functions and 15 security practices for assessing how the organization builds software. It pairs with the application-level standards in [Web Application Security](/docs/security/web-app-security).
- **ISO/IEC 27001 and SOC 2** are what customers ask for: an audited management system or an attestation over your controls. [SOC 2](/docs/compliance/soc-2) covers both and how they differ.

My default: **CIS IG1 as the work list, CSF 2.0 as the reporting structure, SOC 2 or ISO 27001 when customers ask.** Write controls that describe what you already do and improve the practice, not the document.

### Which Compliance Regime Applies When

Most of these arrive because a customer, a market or a regulator asks, not because the program chose them. Knowing the trigger keeps you from starting one early or learning about one late:

| Regime | Applies when | More |
| ------ | ------------ | ---- |
| **SOC 2** | Customers, usually US enterprises, ask for an independent attestation over your controls | [SOC 2](/docs/compliance/soc-2) |
| **ISO/IEC 27001, 27701** | Customers, often outside the US, want a certified management system; 27701 adds privacy management on top | [SOC 2 and ISO 27001](/docs/compliance/soc-2#soc-2-and-iso-27001) |
| **PCI DSS** | You store, process or transmit card data, or can affect the security of systems that do | [PCI DSS](/docs/compliance/pci-dss) |
| **HIPAA, HITRUST** | HIPAA when you're a covered entity or a business associate handling protected health information; HITRUST when health care customers ask for it, in tiers from e1 (43 controls, one year) to r2 (two years) ([HITRUST](https://hitrustalliance.net/assessments-and-certifications)) | [HIPAA](/docs/compliance/hipaa), [Selling Software into Health Care](/books/health-tech/vendor-compliance-posture) |
| **FedRAMP** | You sell a cloud service to US federal agencies. As of December 2026, FedRAMP 20x certifications are available for cloud-native services in classes A to C, and the program estimates it will stop accepting new Rev5 certifications around July 2027 ([FedRAMP 20x](https://www.fedramp.gov/20x/)) | [FedRAMP 20x and GovRAMP](/books/hosting-and-cloud/compliance-programs#fedramp-20x-and-govramp) |
| **CMMC** | You hold, or bid on, US Department of Defense contracts that handle federal contract information or controlled unclassified information. The contract rule took effect November 10, 2025 ([Federal Register](https://www.federalregister.gov/documents/2025/09/10/2025-17359/defense-federal-acquisition-regulation-supplement-assessing-contractor-implementation-of)), starting Phase 1; each later phase starts a year after the one before, and Phase 2 adds third-party Level 2 assessments as a condition of award ([32 CFR 170.3](https://www.govinfo.gov/content/pkg/CFR-2025-title32-vol1/xml/CFR-2025-title32-vol1-sec170-3.xml)) | |
| **NIS2** | You're a medium-sized or large entity in one of its 18 critical sectors in the EU, under each member state's national law; the transposition deadline was October 17, 2024 ([European Commission: NIS2](https://digital-strategy.ec.europa.eu/en/policies/nis2-directive)) | [Breach Response](/docs/security/breach-response#sector-and-product-clocks) |
| **DORA** | You're an EU financial entity; it has applied since January 17, 2025 ([EIOPA: DORA](https://www.eiopa.europa.eu/digital-operational-resilience-act-dora_en)) | [Breach Response](/docs/security/breach-response#sector-and-product-clocks) |
| **Cyber Resilience Act** | You sell software or hardware products with digital elements in the EU; reporting applies from September 11, 2026 and the main obligations from December 11, 2027 ([European Commission: CRA](https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act)) | [Vulnerability Management](/docs/security/vulnerability-management#publishing-advisories-for-your-own-software) |

Several can apply at once, and the controls overlap more than the paperwork suggests: one set of practices, mapped to each regime, beats a separate program per acronym.

## The First Security Hire

Hire when the named owner's security work stops fitting beside their real job: usually when enterprise customers, a SOC 2 audit and a growing cloud estate arrive together.

The first hire is a **generalist security engineer**, not a CISO. Someone who can harden a cloud account, review a design, tune a detection, answer a questionnaire and write the policy, and who builds things engineers want to use. A CISO hired first, with no one to lead, ends up writing policies for engineers to ignore. The second and third hires specialize by what hurts most: product security, cloud and infrastructure, detection, or governance and compliance.

## CISO, CSO, BISO

Titles vary between companies more than the work does:

- **CISO (chief information security officer):** owns information security and the program on this page.
- **CSO (chief security officer):** often information security plus physical security, executive protection and investigations; sometimes simply another name for the CISO.
- **BISO (business information security officer):** a security leader embedded in a business unit, translating between it and the central team. Mostly a large-company role.

Read the job description, not the title.

### Reporting Line

| Reports to | Strengths | Risk |
| ---------- | --------- | ---- |
| **CTO or VP Engineering** | Close to the systems; fixes ship fast | Security loses when it conflicts with delivery and the boss owns both |
| **CIO** | Natural for corporate IT and devices | Far from the product; product security becomes someone else's problem |
| **CEO** | Independence, seat at the leadership table | The CEO may not have time; can drift from engineering |
| **General counsel or risk** | Strong on governance and regulators | Seen as a compliance function, not engineering |

There's no single right answer; what matters is **independence on risk decisions**. Whoever the CISO reports to, they need direct access to the CEO and the board when they disagree with their manager on a material risk. My default in a product company: report to the CTO while engineering is the main risk surface, with a standing line to the board's audit or risk committee, and revisit once the company is regulated or public.

## Boards and Public Companies

Boards want to know three things: what could hurt the company most, is it getting better, and what security needs from them. Report on those in business terms, with the same few metrics each quarter so trends show, and the top risks with their owners. Skip the count of blocked attacks.

For US public companies, this is now a disclosure obligation. The SEC's 2023 rules added **Regulation S-K Item 106**, which requires registrants to describe their "processes, if any, for assessing, identifying, and managing material risks from cybersecurity threats," whether such risks have materially affected or are reasonably likely to materially affect them, "the board of directors' oversight of risks from cybersecurity threats," and "management's role and expertise in assessing and managing material risks" ([SEC: Fact Sheet, Public Company Cybersecurity Disclosures](https://www.sec.gov/files/33-11216-fact-sheet.pdf)). It applies to annual reports for fiscal years ending on or after December 15, 2023. The same release added Form 8-K Item 1.05: a material incident is disclosed "generally within four business days" of determining it's material ([SEC press release 2023-139](https://www.sec.gov/newsroom/press-releases/2023-139)). Industry groups have asked the SEC to rescind or narrow both items, and as of December 2026 I haven't confirmed any change from the SEC itself, so check the current rule. <!-- source-gap: security-program-sec-cyber-rule-status | status | whether the SEC has proposed or adopted changes to Item 106 or Item 1.05 after 2026 industry requests | closes with: an SEC rulemaking page or Federal Register notice on the cyber disclosure rules, or confirmation none exists | checked: 2026-12-10 -->

What that means for the program: the board's oversight and the CISO's expertise are described publicly, so they have to be real, and the incident process needs a step where security facts reach whoever decides materiality, fast. [Security Incidents & Breaches](/docs/security/breach-response) covers that path.

### Personal Liability

CISOs worry about being held personally responsible for what their company says about security. The SEC sued SolarWinds and its CISO in 2023 over its security disclosures; on November 20, 2025 the SEC and the defendants filed a joint stipulation dismissing the case with prejudice, a decision the SEC said "does not necessarily reflect the Commission's position on any other case" ([SEC: Litigation Release No. 26423](https://www.sec.gov/enforcement-litigation/litigation-releases/lr-26423)). The practical lesson holds regardless: what the company says publicly about its security, in filings, trust pages and questionnaires, must match what the security team knows internally, and disagreement goes in writing.

I'm not a lawyer; treat this as the shape of the obligation and get counsel for how it applies to you.

## Customer Trust

Once you sell to businesses, the program has a second audience: customers' security teams deciding whether to buy. [Vendor Security Reviews](/docs/security/vendor-security) is their side of the table; this is yours.

- **A security page, then a trust center.** Start with a public page saying what you do (SSO, encryption, logging, testing, incident notice), your subprocessors and how to report a vulnerability. Grow it into a trust center that also holds your reports and policies, with an NDA click-through for what isn't public.
- **`security.txt`** at `/.well-known/security.txt`, so researchers and customers find the right contact ([Vulnerability Management](/docs/security/vulnerability-management#receiving-reports)).
- **The SOC 2 report under NDA.** It's written for customers and their auditors, not the public; the SOC 3 is the short public version ([SOC 2](/docs/compliance/soc-2#type-1-and-type-2)). Sharing it quickly, with a bridge letter between periods, ends most reviews before the questionnaire.
- **Questionnaires from an answer library.** Keep one maintained set of answers, owned by security, reviewed at least yearly and whenever a control changes, and fill every questionnaire from it. A completed standard questionnaire (the CSA CAIQ, the Shared Assessments SIG) answers most custom ones; it's what I ask a vendor for when I'm the buyer ([Vendor Security Reviews](/docs/security/vendor-security#questionnaires-standard-or-short)).
- **Don't overclaim.** Every "yes" is a statement a customer relies on and a regulator can read. "Encrypted at rest" with keys anyone in engineering can use, or "SOC 2 compliant" with the audit still running, is the gap that becomes a dispute or an enforcement action after an incident. Answer "partially" and explain; buyers trust a precise "no" more than a vague "yes."

## Metrics That Mean Something

A good security metric changes a decision. Most dashboards count activity instead.

| Measure | Instead of |
| ------- | ---------- |
| Time to remediate by risk tier, against target | Number of vulnerabilities found |
| Phishing-resistant MFA coverage of people and admin roles | Phishing simulation click rate |
| Share of production systems and SaaS apps sending logs to detection | Number of alerts generated |
| Mean time to detect and to contain, from exercises and real incidents | Number of attacks blocked |
| Share of cloud accounts and repositories on the secure baseline | Number of policies written |
| Open risk exceptions past their expiry | Training completion rate |
| Long-lived credentials remaining | Number of tools deployed |

The right column isn't worthless; it just doesn't tell you whether you're safer. "We blocked 2 million attacks" mostly measures internet background noise.

## Risk Register and Exceptions

A **risk register** is a short list of the risks that matter, each with a likelihood and impact, an owner outside the security team where the risk lives, the planned treatment and a review date. Ten real risks reviewed quarterly beat two hundred generic ones nobody reads. The threat-model scoring in [Threat Modeling](/docs/security/threat-modeling) works here too.

An **exception process** is how the program stays honest when a control can't be met: who asked, why, the compensating control, who accepted the risk (the business owner, not the security team), and an expiry date. [Vulnerability Management](/docs/security/vulnerability-management) has the pattern. Exceptions without expiry become the real policy.

## Insider Risk

CISA defines insider threat as "the threat that an insider will use their authorized access, intentionally or unintentionally, to do harm," and counts negligence and accidents alongside malice ([CISA: Defining Insider Threats](https://www.cisa.gov/topics/physical-security/insider-threat-mitigation/defining-insider-threats)). Most of the controls already exist elsewhere in this section; the program's job is to make sure they're pointed at trusted people too, not only outsiders.

- **Background checks** for roles with production or customer-data access, where the law allows them and in the form it allows; rules on consent and what may be checked differ by country and state, so HR and counsel set them.
- **Least privilege and separation of duties:** nobody approves their own access, deploys their own unreviewed change, or reads customer data without a recorded reason ([Support Access](/docs/security/support-access), [Infrastructure Access](/docs/security/infrastructure-access)).
- **Watch legitimate users for unusual volume:** bulk exports, mass downloads, queries across many customers, access outside the person's usual systems. These are detections like any other ([Security Logging & Detection](/docs/security/detection)).
- **Offboarding the same day,** with every session, key and grant revoked, not only the SSO account ([Infrastructure Access](/docs/security/infrastructure-access#joiners-movers-and-leavers)).

Keep it proportionate and tell people it exists. Monitoring that employees learn about from an investigation damages the trust the rest of the program runs on.

## Champions and the Paved Road

Security teams are always outnumbered by engineers, so scale comes from two things.

**Security champions:** an engineer in each team with some time for security, a direct line to the security team, and first look at design reviews and findings in their area. They're how threat models happen without a security engineer in every meeting. Give them training, recognition in their career path ([Career Ladders](/docs/leadership/career-ladders)), and real influence, or the role becomes a mailing list.

**A paved road:** make the secure way the easy way. A service template with SSO, structured logging and secret loading already wired; a Terraform module that creates a bucket private and encrypted; CI that scans by default; an auth library that makes the authorization check hard to forget. CISA's Secure by Design principles put it as "out-of-the-box, products should be secure" ([CISA: Secure by Design](https://www.cisa.gov/securebydesign)); the same applies to the internal platform your engineers build on. Secure defaults protect every team, including the ones who skipped the training.

My default is to spend on the road before the training. A yearly training module is a compliance artifact; a default that can't be gotten wrong is a control.

## AI Governance Lands Here

When a company adopts AI tools, the questions arrive at the security program whether or not anyone assigned them:

- **Acceptable use:** which AI tools staff may use, for what, and with which data. Unapproved tools with company data are shadow IT with better marketing.
- **An approved list** of models, vendors and agent tools, reviewed like any [vendor](/docs/security/vendor-security): data retention, training on your data, where it's processed, admin controls, audit logs.
- **Data classification for prompts:** the [classification](/docs/security/sensitive-data) you already have decides what may go into which tool. Customer personal data and secrets go only to tools contracted and configured for them.
- **The law:** if you sell to the EU, the [EU AI Act](/docs/compliance/eu-ai-act) decides which of your AI features carry transparency or high-risk duties.
- **Agents as identities:** an AI agent with access to systems gets an owner, least-privilege credentials and audit logs, like a service account ([AI & LLM Security](/docs/security/ai-security), [AI-Assisted Development](/docs/development/ai-assisted-development)).

The references here are the [NIST AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework) (Govern, Map, Measure, Manage, published January 2023) with its Generative AI Profile, [NIST AI 600-1](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence) (July 2024), and **ISO/IEC 42001:2023**, which specifies requirements for "establishing, implementing, maintaining, and continually improving" an AI management system ([Microsoft Learn: ISO/IEC 42001 overview](https://learn.microsoft.com/en-us/compliance/regulatory/offering-iso-42001)). I think of it as the AI counterpart to ISO 27001: a certifiable management system, not a list of technical controls. As with the security frameworks, use them as maps: the immediate work is the acceptable use policy, the approved list and the agent identities.

## References

**Specifications**

- [SEC: Fact Sheet, Public Company Cybersecurity Disclosures; Final Rules](https://www.sec.gov/files/33-11216-fact-sheet.pdf), what Regulation S-K Item 106 and Form 8-K Item 1.05 require and when compliance began
- [SEC: Press Release 2023-139](https://www.sec.gov/newsroom/press-releases/2023-139), adoption of the cybersecurity disclosure rules (July 26, 2023)
- [NIST: Cybersecurity Framework](https://www.nist.gov/cyberframework), CSF 2.0 and its resources
- [CIS Controls v8.1](https://www.cisecurity.org/controls/v8-1), the safeguards and what v8.1 changed, including the Govern function
- [OWASP SAMM: The Model](https://owaspsamm.org/model/), the software assurance maturity model, its five business functions and 15 security practices
- [Federal Register: DFARS Case 2019-D041](https://www.federalregister.gov/documents/2025/09/10/2025-17359/defense-federal-acquisition-regulation-supplement-assessing-contractor-implementation-of), the CMMC contract rule, effective November 10, 2025
- [32 CFR 170.3 (GovInfo, 2025 edition)](https://www.govinfo.gov/content/pkg/CFR-2025-title32-vol1/xml/CFR-2025-title32-vol1-sec170-3.xml), CMMC's four implementation phases, each a year after the last

**Reference**

- [NIST: CSF 2.0 release announcement](https://www.nist.gov/news-events/news/2024/02/nist-releases-version-20-landmark-cybersecurity-framework), the six functions and the new Govern function (February 26, 2024)
- [CIS: Implementation Groups](https://www.cisecurity.org/controls/implementation-groups), IG1 as essential cyber hygiene, and IG2 and IG3
- [SEC: Litigation Release No. 26423](https://www.sec.gov/enforcement-litigation/litigation-releases/lr-26423), dismissal of the action against SolarWinds and its CISO (November 20, 2025)
- [CISA: Secure by Design](https://www.cisa.gov/securebydesign), secure defaults and executive ownership of security outcomes
- [CISA: Defining Insider Threats](https://www.cisa.gov/topics/physical-security/insider-threat-mitigation/defining-insider-threats), the definition and the unintentional and intentional types
- [FedRAMP 20x](https://www.fedramp.gov/20x/), the phases, the certification classes available and the estimated Rev5 closeout
- [HITRUST: Assessments and certifications](https://hitrustalliance.net/assessments-and-certifications), the e1, i1 and r2 assessments
- [European Commission: NIS2 Directive](https://digital-strategy.ec.europa.eu/en/policies/nis2-directive), medium and large entities in 18 critical sectors, transposition by October 17, 2024
- [EIOPA: Digital Operational Resilience Act](https://www.eiopa.europa.eu/digital-operational-resilience-act-dora_en), DORA in application since January 17, 2025
- [European Commission: Cyber Resilience Act](https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act), products with digital elements, reporting from September 11, 2026 and main obligations from December 11, 2027
- [NIST: AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework), the AI RMF and its four functions
- [NIST AI 600-1: Generative AI Profile](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence), the AI RMF profile for generative AI (July 2024)
- [Microsoft Learn: ISO/IEC 42001:2023 overview](https://learn.microsoft.com/en-us/compliance/regulatory/offering-iso-42001), what the AI management system standard specifies
