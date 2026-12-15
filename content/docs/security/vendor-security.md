+++
title = "Vendor Security Reviews"
nav_title = "Vendor Security"
description = "Reviewing vendors in proportion to their access: reading a SOC 2 for real, contract terms, OAuth grants as a breach path, AI vendors, and offboarding cleanly."
category = "Security"
order = 728
tags = ["security", "vendors", "third-party-risk", "soc2", "oauth"]
+++

Every vendor that holds your data or connects to your systems is part of your attack surface, run by people you don't manage, on infrastructure you can't see. You can't audit them and you can't avoid them, so the review exists to answer three narrow questions before you connect: what can this vendor reach, what evidence says they protect it, and how do you cut them off if they don't? A review that produces a 300-row spreadsheet nobody reads answers none of them.

[Build vs Buy](/docs/development/build-vs-buy#the-security-review) covers the review as part of choosing a vendor, and [Third-Party Risk, Proportionate to Access](/docs/development/build-vs-buy#third-party-risk-proportionate-to-access) has the tiering table. This page is the security side in depth: how to read the evidence, what to put in the contract, the integrations that turn a vendor's breach into yours, and the AI vendors that now arrive inside tools you already bought.

## Tier by Access, Not by Vendor

The tier follows two things: the data the vendor receives and the access it holds into your systems. The second is the one teams forget. A note-taking app with an OAuth grant to every mailbox is a critical vendor even if its contract says "productivity tool." My tiers, in short:

- **Critical:** customer or personal data, credentials, payments, write access to production or to a system of record (CRM, code host, identity provider), or the product is down without it. Full review, contract terms below, named owner, continuous monitoring.
- **Standard:** internal data, read access to something that matters, or a degraded product without it. Report or questionnaire, a DPA if personal data is involved, annual check.
- **Low:** no sensitive data and no grants. Owner and purpose recorded, nothing more.

My default: **the tier is recorded in the vendor inventory with the data it receives and every grant it holds, and a new grant or data flow is a re-review trigger.** Usage grows quietly; an analytics tool that starts receiving customer records has moved up a tier whether anyone noticed or not.

## Reading a SOC 2 Report

A SOC 2 Type 2 is the best single document a vendor can give you, and most people stop at the cover page. [SOC 2](/docs/compliance/soc-2) explains the examination; reading one as a customer means checking, in order:

- **The opinion.** An unqualified opinion is the clean one. A qualified opinion means the auditor found a control that didn't work and it mattered; read why.
- **The period.** A Type 2 covers months, not a day. A report whose period ended more than a year ago is stale; a bridge letter covers the gap, but it's the vendor management's own statement, not the auditor's.
- **The scope.** The system description names what was examined. Is the product you're buying in it, in the region you'll use? A report on the vendor's "core platform" may not include the new AI feature or the acquired product you actually want.
- **The trust services categories.** Security is always in. If you depend on uptime, look for Availability; if they process your records, Processing Integrity or Confidentiality.
- **Exceptions.** The tests-of-controls section lists each control, how the auditor tested it, and any deviations. One missed access review is noise; repeated exceptions in change management or access removal are a pattern. Read management's response next to each.
- **Carve-outs.** Subservice organizations (their cloud, their database host, their payment processor) are usually carved out, meaning their controls weren't tested here. Ask for those reports too, or at least the list, for anything that holds your data.
- **Complementary user entity controls.** The vendor's controls assume you do certain things: manage your users, enable MFA, protect your API keys, review access. Those are now your obligations. Copy the list into your own control set, or the report's assurance doesn't apply to how you use the product.

An **ISO/IEC 27001 certificate** says the vendor runs a management system; check the certificate's scope statement (which sites, which products) and its validity dates, and ask for the Statement of Applicability for which controls they apply. A **penetration test summary** (a letter from the testing firm with scope, dates and the count of findings by severity, and whether criticals were fixed) is worth asking for from critical vendors; few will share the full report, and you don't need it.

## Questionnaires: Standard or Short

When the report doesn't answer a question, ask. Two standard questionnaires save both sides time because vendors often have them filled in already:

- **The CSA CAIQ:** "an industry-accepted way to document what security controls exist in IaaS, PaaS, and SaaS services," a set of yes/no questions mapped to the Cloud Controls Matrix; vendors publish completed ones to the CSA STAR Registry ([CSA: CAIQ v4.1](https://cloudsecurityalliance.org/artifacts/star-level-1-security-questionnaire-caiq-v4)).
- **The Shared Assessments SIG,** a licensed questionnaire, updated every year, from the group five banks, the big four consulting firms and several vendors formed in 2005. The 2025 edition had 128 questions in SIG Lite, 627 in SIG Core and 1,936 in the full SIG (SIG Detail), across 21 risk domains; the 2026 edition, released September 19, 2025, added ISO 42001 references, but its question counts aren't on a public page I could open. <!-- source-gap: vendor-security-sig | missing | the 2026 SIG's question counts (the 2025 counts are sourced to Shared Assessments' blog) | closes with: a public Shared Assessments page giving the 2026 SIG Lite, Core and Detail counts; the about-sig page still quotes 2023 counts and the 2026 release post gives none | checked: 2026-12-14 | human: the SIG product pages redirect to a Shared Assessments sign-in -->

My default: **accept whatever standard questionnaire the vendor already has, and add a short custom list of 10 to 15 questions** about what's specific to you: how support staff reach your data, whether your data trains anything, where it's stored, how fast they notify you, what integrations they need into your systems. A long custom questionnaire mostly measures how patient the vendor's sales engineer is.

**Trust centers** (a vendor's page with its reports, policies, subprocessors and status, often behind an NDA click-through) are the fastest route to all of this. A vendor that has one, keeps it current, and posts incident notices there is telling you something good. One that won't share a SOC 2 under NDA or name its subprocessors has also answered.

## Contract Terms That Matter

I'm not a lawyer; these are the terms I look for, and counsel decides the wording. For a critical vendor:

- **A data processing agreement** where the vendor processes personal data for you. GDPR Article 28 requires the processor not to engage another processor "without prior specific or general written authorisation," to delete or return all personal data at the end "at the choice of the controller," and to make available "all information necessary to demonstrate compliance" and allow audits ([GDPR Art. 28](https://gdpr-info.eu/art-28-gdpr/); [Controllers, Processors and the DPA](/docs/compliance/gdpr#controllers-processors-and-the-dpa)).
- **Breach notification with a clock.** GDPR only says a processor notifies its controller "without undue delay," and your own deadlines (72 hours to a regulator under GDPR, contractual ones to your customers) start when you learn, so you need the vendor's notice well inside yours ([Breach Notification](/docs/compliance/gdpr#breach-notification)). A stated number of hours, a named contact on both sides, and a duty to share what they know as they learn it.
- **A subprocessor list with change notice** and a right to object. Their subprocessors are yours, and your customers will ask.
- **Right to audit,** usually satisfied by their SOC 2 report, with a real audit right reserved for cause (after a breach, or if the report shows serious exceptions).
- **Data return and deletion** at termination: a window to export, then deletion with written confirmation, including backups on their stated schedule.
- **Security commitments in the contract,** not just on the website: encryption, MFA for their staff, SSO for yours, and no use of your data for anything but the service, which now explicitly includes training models.

## OAuth Grants: The Breach Path Nobody Reviewed

The most damaging vendor incidents of the last few years weren't a vendor losing its own database. They were a vendor's stored tokens into its customers' systems being stolen and used. In August 2025, attackers used OAuth tokens from the Salesloft Drift integration to export data from many companies' Salesforce instances from as early as August 8 through at least August 18, then searched the data for "AWS access keys (AKIA), passwords, and Snowflake-related access tokens"; Google's threat intelligence group advised treating "any and all authentication tokens stored in or connected to the Drift platform as potentially compromised," since the same actor had also used tokens for Drift's email integration to reach a small number of Google Workspace mailboxes ([Google Threat Intelligence: Widespread data theft via Salesloft Drift](https://cloud.google.com/blog/topics/threat-intelligence/data-theft-salesforce-instances-via-salesloft-drift)). Cloudflare, one of the affected customers, searched the stolen support case text, where customers sometimes paste keys and logs, found 104 Cloudflare API tokens, and rotated them ([Cloudflare: Response to the Salesloft Drift incident](https://blog.cloudflare.com/response-to-salesloft-drift-incident/)).

The lesson is structural: a SaaS-to-SaaS integration is a standing credential held by someone else, and it isn't covered by your MFA, your device checks or your SSO session limits.

- **Inventory every grant.** Your identity provider, code host, CRM, workspace suite and chat tool can each list connected apps and their scopes. Review them like vendors, because they are.
- **Smallest scopes, dedicated integration users.** An integration gets its own account with only the objects it needs, never an administrator's token. Where the platform allows, restrict the connected app by IP range and session lifetime.
- **Restrict who can connect apps.** Users shouldn't be able to grant a new app access to company mail or files without review ([Social Engineering](/docs/security/social-engineering) covers consent phishing, the attacker's version of the same grant).
- **Keep secrets out of vendor systems.** A credential pasted into a support ticket, CRM note or chat thread is now stored by every vendor connected to that system. Scan for them and rotate on discovery ([Secrets Management](/docs/security/secrets-management)).
- **Alert on bulk reads** through integration accounts: a connected app exporting every record is the signal ([Security Logging & Detection](/docs/security/detection)).
- **Know how to revoke fast.** For each critical integration, the runbook says where to revoke its tokens and what breaks when you do.

## Fourth Parties

Your vendor's vendors hold your data too: their cloud, their support desk tool, their analytics, their AI provider. You can't review them all, and you don't need to. Read the subprocessor list for critical vendors, notice which subprocessors hold your data versus run their office, and watch for concentration: if five of your critical vendors run on the same provider or the same identity platform, one outage or breach there reaches you five ways. Record that in your [disaster recovery](/docs/operations/disaster-recovery) assumptions.

## Continuous, Not Annual

An annual review catches a stale report; it doesn't catch a breach in March. For critical vendors I want signals between reviews:

- **The vendor's status page and security advisories** subscribed to by the owner, and their trust center's notification list.
- **Subprocessor change notices** routed to someone who reads them.
- **Grant and usage drift** from the identity provider: new scopes, new users of the tool, a tool nobody has opened in 90 days (a candidate to remove, which is the cheapest risk reduction there is).
- **Breach news** about the vendor triggering the same response as an alert: who owns it, what does it hold, what gets rotated?

Security ratings services that score vendors from the outside (open ports, certificate hygiene, leaked credentials) are a cheap supplement for a long tail, not a substitute for reading the report.

## Offboarding Vendors

Ending a contract doesn't end access. Offboarding is the step most often skipped and the one an auditor samples ([SOC 2](/docs/compliance/soc-2#engineering-is-the-evidence)):

- **Revoke every token and grant** the vendor held: OAuth apps, API keys you issued them, SSH keys, IP allowlist entries, webhook endpoints, shared accounts.
- **Rotate secrets the vendor ever saw,** including ones pasted into their tickets.
- **Request deletion** under the DPA and keep the confirmation.
- **Remove them from the inventory, the subprocessor list you publish, and your DNS** (a forgotten CNAME to a vendor you left is a subdomain takeover waiting to happen; see [DNS, Domains & Email](/docs/security/dns-and-email)).

## AI Vendors

AI vendors get the same review with four extra questions, asked in writing and checked against the contract, not the marketing page:

- **Does it train on our data?** API terms from major providers say no by default: OpenAI states that "data sent to the OpenAI API is not used to train or improve OpenAI models" unless you opt in ([OpenAI: Your data](https://developers.openai.com/api/docs/guides/your-data)). Consumer and "free tier" terms often differ, which is why which product staff actually use matters.
- **What's retained, and for how long?** OpenAI keeps API abuse monitoring logs for up to 30 days by default, and offers zero data retention only to approved customers and not on every endpoint (stateful ones such as Conversations, Files, vector stores, fine-tuning and Batches are excluded) ([OpenAI: Your data](https://developers.openai.com/api/docs/guides/your-data)). Anthropic deletes API inputs and outputs within 30 days by default unless a zero data retention agreement says otherwise, but keeps flagged usage-policy violations for up to two years and feedback submissions for five ([Anthropic: How long do you store my organization's data?](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data)). If you need zero retention, get it in writing for the specific endpoints you use.
- **Who are the subprocessors?** An AI feature in a SaaS product is usually a call to a model provider, so that provider is your fourth party.
- **Where does it run?** Region for data residency, and whether a "self-hosted" option really keeps prompts in your account.

**AI features added to existing tools** are the quiet version. A product you reviewed two years ago adds a summarizer that sends your tickets, documents or calls to a model provider, often enabled by default. Treat a new AI feature as a scope change: check the vendor's updated subprocessor list and terms, and decide whether to turn it on, rather than discovering it in a renewal.

**MCP servers, AI plugins and agent integrations are vendors** with unusually broad reach: they read whatever the agent reads and act with whatever credentials it holds. Review them like any integration with a grant, pin and update them like [dependencies](/docs/development/dependencies), and apply the rules in [AI & LLM Security](/docs/security/ai-security#agents-tools-and-mcp).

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
