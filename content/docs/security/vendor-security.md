+++
title = "Vendor Security Reviews"
nav_title = "Vendor Security"
description = "Reviewing vendors in proportion to their access: reading a SOC 2 for real, contract terms, OAuth grants as a breach path, AI vendors, and offboarding cleanly."
category = "Security"
part = "Company & Vendors"
order = 2024
tags = ["security", "vendors", "third-party-risk", "soc2", "oauth"]
+++

Every vendor that holds your data or connects to your systems is attack surface run by people you don't manage, on infrastructure you can't see. You can't audit or avoid them, so the review answers three questions before you connect: what can this vendor reach, what evidence says they protect it, and how do you cut them off if they don't? A 300-row spreadsheet nobody reads answers none of them.

[Build vs Buy](/docs/technical-decisions/build-vs-buy#the-security-review) covers the review as part of choosing a vendor, and [Third-Party Risk, Proportionate to Access](/docs/technical-decisions/build-vs-buy#third-party-risk-proportionate-to-access) has the tiering table. This page covers the security side: reading the evidence, contract terms, integrations that turn a vendor's breach into yours, and AI vendors arriving inside tools you already bought.

## Tier by Access, Not by Vendor

The tier follows the data the vendor receives and the access it holds into your systems. Teams forget the second. A note-taking app with an OAuth grant to every mailbox is a critical vendor even if its contract says "productivity tool." My tiers, in short:

- **Critical:** customer or personal data, credentials, payments, write access to production or a system of record (CRM, code host, identity provider), or the product is down without it. Full review, contract terms below, named owner, continuous monitoring.
- **Standard:** internal data, read access to something that matters, or a degraded product without it. Report or questionnaire, a DPA if personal data is involved, annual check.
- **Low:** no sensitive data and no grants. Owner and purpose recorded, nothing more.

My default: **record the tier in the vendor inventory with the data received and every grant held, and re-review on any new grant or data flow.** Usage grows quietly; an analytics tool that starts receiving customer records has moved up a tier whether anyone noticed or not.

## Reading a SOC 2 Report

A SOC 2 Type 2 is the best single document a vendor can give you, and most people stop at the cover page. [SOC 2](/docs/compliance/soc-2) explains the examination; as a customer, check in order:

- **The opinion.** Unqualified is clean. Qualified means a control that mattered didn't work; read why.
- **The period.** A Type 2 covers months, not a day. A period that ended over a year ago is stale; a bridge letter covers the gap, but it's vendor management's statement, not the auditor's.
- **The scope.** The system description names what was examined. Is your product in it, in your region? A report on the vendor's "core platform" may exclude the new AI feature or acquired product you want.
- **The trust services categories.** Security is always in. If you depend on uptime, look for Availability; if they process your records, Processing Integrity or Confidentiality.
- **Exceptions.** The tests-of-controls section lists each control, how it was tested, and any deviations. One missed access review is noise; repeated exceptions in change management or access removal are a pattern. Read management's response beside each.
- **Carve-outs.** Subservice organizations (their cloud, database host, payment processor) are usually carved out, so their controls weren't tested here. For anything holding your data, ask for those reports, or at least the list.
- **Complementary user entity controls.** The vendor's controls assume you manage your users, enable MFA, protect your API keys and review access. Those are your obligations: copy the list into your control set, or the report's assurance doesn't cover your use.

An **ISO/IEC 27001 certificate** says the vendor runs a management system; check its scope statement (which sites, which products) and validity dates, and ask for the Statement of Applicability for which controls apply. Ask critical vendors for a **penetration test summary** (the testing firm's letter with scope, dates, finding counts by severity, and whether criticals were fixed); few share the full report, and you don't need it.

## Questionnaires: Standard or Short

When the report doesn't answer a question, ask. Two standard questionnaires save time because vendors often have them filled in:

- **The CSA CAIQ:** "an industry-accepted way to document what security controls exist in IaaS, PaaS, and SaaS services," a set of yes/no questions mapped to the Cloud Controls Matrix; vendors publish completed ones to the CSA STAR Registry ([CSA: CAIQ v4.1](https://cloudsecurityalliance.org/artifacts/star-level-1-security-questionnaire-caiq-v4)).
- **The Shared Assessments SIG,** a licensed questionnaire, updated every year, from the group five banks, the big four consulting firms and several vendors formed in 2005. The 2025 edition had 128 questions in SIG Lite, 627 in SIG Core and 1,936 in the full SIG (SIG Detail), across 21 risk domains; the 2026 edition, released September 19, 2025, added ISO 42001 references, but its question counts aren't on a public page I could open. <!-- source-gap: vendor-security-sig | missing | the 2026 SIG's question counts (the 2025 counts are sourced to Shared Assessments' blog) | closes with: a public Shared Assessments page giving the 2026 SIG Lite, Core and Detail counts; the about-sig page still quotes 2023 counts and the 2026 release post gives none | checked: 2026-12-14 | human: the SIG product pages redirect to a Shared Assessments sign-in -->

My default: **accept whatever standard questionnaire the vendor already has, and add a short custom list of 10 to 15 questions** about what's specific to you: how support staff reach your data, whether your data trains anything, where it's stored, how fast they notify you, what integrations they need into your systems. A long custom questionnaire mostly measures the sales engineer's patience.

**Trust centers** (a vendor's page of reports, policies, subprocessors and status, often behind an NDA click-through) are the fastest route to all this. One kept current, with incident notices posted, is a good sign. A vendor that won't share a SOC 2 under NDA or name its subprocessors has also answered.

## Contract Terms That Matter

I'm not a lawyer; these are the terms I look for, and counsel decides the wording. For a critical vendor:

- **A data processing agreement** where the vendor processes personal data for you. GDPR Article 28 requires the processor not to engage another processor "without prior specific or general written authorisation," to delete or return all personal data at the end "at the choice of the controller," and to make available "all information necessary to demonstrate compliance" and allow audits ([GDPR Art. 28](https://gdpr-info.eu/art-28-gdpr/); [Controllers, Processors and the DPA](/docs/compliance/gdpr#controllers-processors-and-the-dpa)).
- **Breach notification with a clock.** GDPR only says a processor notifies its controller "without undue delay," and your deadlines (72 hours to a regulator under GDPR, contractual ones to customers) start when you learn, so you need the vendor's notice well inside yours ([Breach Notification](/docs/compliance/gdpr#breach-notification)). Get a stated number of hours, a named contact on both sides, and a duty to share what they learn as they learn it.
- **A subprocessor list with change notice** and a right to object. Their subprocessors are yours, and customers will ask.
- **Right to audit,** usually met by their SOC 2 report, with a real audit reserved for cause (after a breach, or serious exceptions in the report).
- **Data return and deletion** at termination: an export window, then deletion with written confirmation, backups included on their stated schedule.
- **Security commitments in the contract,** not just the website: encryption, MFA for their staff, SSO for yours, and no use of your data beyond the service, with model training explicitly excluded.

## OAuth Grants: The Breach Path Nobody Reviewed

The most damaging recent vendor incidents weren't a vendor losing its own database but stolen tokens a vendor held into its customers' systems. In August 2025, attackers used OAuth tokens from the Salesloft Drift integration to export data from many companies' Salesforce instances from as early as August 8 through at least August 18, then searched the data for "AWS access keys (AKIA), passwords, and Snowflake-related access tokens". The same actor had also used tokens for Drift's email integration to reach a small number of Google Workspace mailboxes, so Google's threat intelligence group advised treating "any and all authentication tokens stored in or connected to the Drift platform as potentially compromised" ([Google Threat Intelligence: Widespread data theft via Salesloft Drift](https://cloud.google.com/blog/topics/threat-intelligence/data-theft-salesforce-instances-via-salesloft-drift)). Cloudflare, an affected customer, searched the stolen support case text (where customers sometimes paste keys and logs), found 104 Cloudflare API tokens, and rotated them ([Cloudflare: Response to the Salesloft Drift incident](https://blog.cloudflare.com/response-to-salesloft-drift-incident/)).

A SaaS-to-SaaS integration is a standing credential held by someone else, outside your MFA, device checks and SSO session limits.

- **Inventory every grant.** Your identity provider, code host, CRM, workspace suite and chat tool each list connected apps and scopes. Review them as the vendors they are.
- **Smallest scopes, dedicated integration users.** An integration gets its own account with only the objects it needs, never an administrator's token. Where possible, restrict the connected app by IP range and session lifetime.
- **Restrict who can connect apps.** Users shouldn't grant a new app access to company mail or files without review ([Social Engineering](/docs/security/social-engineering) covers consent phishing, the attacker's version of the same grant).
- **Keep secrets out of vendor systems.** A credential pasted into a ticket, CRM note or chat thread is stored by every vendor connected to that system. Scan for them and rotate on discovery ([Secrets Management](/docs/security/secrets-management)).
- **Alert on bulk reads** through integration accounts: a connected app exporting every record is the signal ([Security Logging & Detection](/docs/security/detection)).
- **Know how to revoke fast.** For each critical integration, the runbook says where to revoke its tokens and what breaks.

## Fourth Parties

Your vendor's vendors hold your data too: their cloud, support desk, analytics, AI provider. You can't review them all and needn't. Read critical vendors' subprocessor lists, note which hold your data versus run their office, and watch for concentration: if five critical vendors share a provider or identity platform, one outage or breach there reaches you five ways. Record that in your [disaster recovery](/docs/operations/disaster-recovery) assumptions.

## Continuous, Not Annual

An annual review catches a stale report, not a breach in March. For critical vendors I want signals between reviews:

- **The vendor's status page and security advisories** subscribed to by the owner, and their trust center's notification list.
- **Subprocessor change notices** routed to someone who reads them.
- **Grant and usage drift** from the identity provider: new scopes, new users, a tool nobody has opened in 90 days (a candidate for removal, the cheapest risk reduction there is).
- **Breach news** about the vendor, handled like an alert: who owns it, what does it hold, what gets rotated?

Security ratings services that score vendors from outside (open ports, certificate hygiene, leaked credentials) are a cheap supplement for the long tail, not a substitute for the report.

## Offboarding Vendors

Ending a contract doesn't end access. Offboarding is the most-skipped step and the one auditors sample ([SOC 2](/docs/compliance/soc-2#engineering-is-the-evidence)):

- **Revoke every token and grant** the vendor held: OAuth apps, API keys you issued them, SSH keys, IP allowlist entries, webhook endpoints, shared accounts.
- **Rotate secrets the vendor ever saw,** including ones pasted into their tickets.
- **Request deletion** under the DPA and keep the confirmation.
- **Remove them from the inventory, the subprocessor list you publish, and your DNS** (a forgotten CNAME to a vendor you left invites subdomain takeover; see [DNS, Domains & Email](/docs/security/dns-and-email)).

## AI Vendors

AI vendors get the same review plus four questions, asked in writing and checked against the contract, not the marketing page:

- **Does it train on our data?** API terms from major providers say no by default: OpenAI states that "data sent to the OpenAI API is not used to train or improve OpenAI models" unless you opt in ([OpenAI: Your data](https://developers.openai.com/api/docs/guides/your-data)). Consumer and "free tier" terms often differ, so it matters which product staff use.
- **What's retained, and for how long?** OpenAI keeps API abuse monitoring logs for up to 30 days by default, and offers zero data retention only to approved customers and not on every endpoint (stateful ones such as Conversations, Files, vector stores, fine-tuning and Batches are excluded) ([OpenAI: Your data](https://developers.openai.com/api/docs/guides/your-data)). Anthropic deletes API inputs and outputs within 30 days by default unless a zero data retention agreement says otherwise, but keeps flagged usage-policy violations for up to two years and feedback submissions for five ([Anthropic: How long do you store my organization's data?](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data)). If you need zero retention, get it in writing for your specific endpoints.
- **Who are the subprocessors?** An AI feature in a SaaS product usually calls a model provider, your fourth party.
- **Where does it run?** Region for data residency, and whether "self-hosted" really keeps prompts in your account.

**AI features added to existing tools** are the quiet version. A product you reviewed two years ago adds a summarizer that sends tickets, documents or calls to a model provider, often on by default. Treat it as a scope change: check the updated subprocessor list and terms, and decide whether to enable it, rather than discovering it at renewal.

**MCP servers, AI plugins and agent integrations are vendors** with unusually broad reach: they read what the agent reads and act with its credentials. Review them like any integration with a grant, pin and update them like [dependencies](/docs/development/dependencies), and apply the rules in [AI & LLM Security](/docs/security/ai-security#agents-tools-and-mcp).

## Checklist

- **An inventory** with owner, tier, data received and every grant each vendor holds.
- **SOC 2 Type 2 read** for critical vendors: opinion, period, scope, exceptions, carve-outs, and the complementary user entity controls copied into your own controls.
- **A standard questionnaire plus a short custom list,** not a long custom one.
- **Contract terms:** DPA, breach notice in hours, subprocessor notice, audit right, deletion at termination, no training on your data.
- **OAuth and SaaS-to-SaaS grants** reviewed, minimally scoped, restricted to dedicated integration users, and revocable from a runbook.
- **No secrets in vendor systems,** scanned and rotated on discovery.
- **Signals between reviews:** advisories, subprocessor changes, grant drift and breach news, each routed to an owner.
- **Offboarding** that revokes tokens, rotates secrets, confirms deletion and removes DNS records.
- **AI vendors and AI features** reviewed for training use, retention, subprocessors and region; MCP servers and plugins reviewed as vendors.

## References

**Specifications**

- [GDPR Article 28: Processor](https://gdpr-info.eu/art-28-gdpr/), subprocessor authorisation, deletion or return, and audits
- [Shared Assessments: What's new in the 2025 SIG update](https://sharedassessments.org/blog/2025-sig/), the SIG Lite, Core and Detail question counts and the 21 risk domains
- [Shared Assessments: 2026 SIG Workbook, key updates](https://sharedassessments.org/blog/2026-sig-workbook-updates/), the September 19, 2025 release and its ISO 42001 references
- [Shared Assessments: What is the SIG?](https://sharedassessments.org/about-sig/), its 2005 founding by banks and consulting firms, licensing by membership or subscription, and updates at least annually
- [CSA: STAR Level 1 Security Questionnaire (CAIQ v4.1)](https://cloudsecurityalliance.org/artifacts/star-level-1-security-questionnaire-caiq-v4), the yes/no questionnaire mapped to the Cloud Controls Matrix

**Reference**

- [OpenAI: Your data](https://developers.openai.com/api/docs/guides/your-data), API training defaults, 30-day abuse monitoring retention, zero data retention and residency
- [Anthropic: How long do you store my organization's data?](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data), 30-day deletion, agreements such as zero data retention, and longer retention for flagged content and feedback

**In practice**

- [Google Threat Intelligence: Widespread data theft targeting Salesforce instances via Salesloft Drift](https://cloud.google.com/blog/topics/threat-intelligence/data-theft-salesforce-instances-via-salesloft-drift), stolen OAuth tokens, credential harvesting and remediation
- [Cloudflare: Response to the Salesloft Drift incident](https://blog.cloudflare.com/response-to-salesloft-drift-incident/), an affected customer's account, 104 tokens rotated, and least privilege for third-party apps
