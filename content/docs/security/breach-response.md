+++
title = "Security Incidents & Breaches"
nav_title = "Breach Response"
description = "A runbook for a breach as it happens: the first hour, who decides what, containing without destroying evidence, scoping, eradication, and the notice clocks."
category = "Security"
order = 723
tags = ["security", "incident-response", "breach", "forensics", "notification"]
+++

A security incident is an outage with an opponent. The service may be up the whole time; what's wrong is that someone else has your access, and they're watching how you respond. Almost nothing in this runbook is new because of AI: preserve evidence, find the scope, take the access back all at once, rebuild what you can't trust, tell the people the law and your contracts say to tell. What AI changes is speed and scale: attackers move from access to action in seconds, and they find more of your credentials faster. So the answer is the same playbook, prepared in advance and run faster.

I'm not a lawyer, and nothing here is legal advice. Notification duties depend on where you operate, what data was involved and your contracts; get breach counsel involved in the first hour and let them make the calls on notification, privilege and payment decisions.

[Incidents & Postmortems](/docs/operations/incident-response) owns the general mechanics: declaring, the commander who doesn't debug, one channel, updates on a clock, the postmortem. This page covers only what's different when the incident is an attacker. Turning logs into the alert that starts it is [Security Logging & Detection](/docs/security/detection).

## What's Different From an Outage

| | Outage | Security incident |
| --- | --- | --- |
| The cause | A bug, a change, a failure; it doesn't adapt | A person, who reacts to what you do |
| First instinct | Mitigate fast, roll back | Preserve first, then contain in one coordinated move |
| Channel | Open, anyone can follow | Need-to-know, out-of-band if internal tools may be compromised |
| Evidence | Nice to have for the postmortem | Required by regulators, insurers, card brands and maybe a court |
| Who decides | Engineering | Engineering with counsel and an executive |
| Done when | Impact ends | The attacker is out, every path back is closed, and notice duties are met |
| Severity | Judged by impact | SEV1 until proven otherwise |

NIST's incident response guidance was rewritten in April 2025 around the CSF 2.0 functions. SP 800-61 Rev. 3 notes that the old circular model assumed incidents were rare and "usually completed within a day or two," while today recovery "often takes weeks or months." It treats Govern, Identify and Protect as preparation, and Detect, Respond and Recover as the response itself, with lessons fed back continuously ([NIST SP 800-61 Rev. 3](https://csrc.nist.gov/pubs/sp/800/61/r3/final)). The sections below follow that flow in the order you'll live it.

## Before: Prepare

Everything you'll need in the first hour has to exist before it.

- **A contact sheet, offline.** Breach counsel (outside, retained, with an after-hours number), the cyber insurer's claims hotline and policy number, a forensics firm on retainer or the insurer's panel, the cloud providers' security contacts, the identity provider's support path, your acquirer if you take cards, and the executives who can make the big calls. Printed and in a password manager the attacker can't reach, because the wiki may be compromised too.
- **An out-of-band channel ready to go.** A separate chat workspace or a messaging group on personal devices, with accounts that don't sign in through your identity provider. If the attacker is in your Slack or email, they read your response plan as you write it.
- **Authority decided in advance.** NIST says "all appropriate individuals or parties should be designated the authority necessary to fulfill their incident response-related responsibilities." Write down who can take production offline, who can engage outside firms and spend money, and who can approve a public statement, with a deputy for each.
- **Logs that reach back.** The retention and log archive in [Detection](/docs/security/detection); you can't scope what you didn't record.
- **Break-glass access** that doesn't depend on the identity provider, tested ([Infrastructure Access](/docs/security/infrastructure-access#just-in-time-access-and-break-glass)). The identity provider is often what's compromised.
- **Cyber insurance read before you need it:** what requires the insurer's consent, which vendors are on the panel, how quickly you must report ([Cyber Insurance](/books/insurance/cyber-insurance#incident-response-panels)).
- **A tabletop at least once a year, and quarterly once there's a security team or a regulator expects it,** that runs this page against a realistic scenario ([Pen Tests, Bounties & Tabletops](/docs/security/security-testing)).

## Roles

Security incidents add people to the [standard roles](/docs/operations/incident-response#roles), and some of the decisions move above engineering.

| Role | Owns | Decides |
| --- | --- | --- |
| **Incident commander** | The response: tasks, timeline, cadence, who's in the room | Sequencing of technical work; when to escalate a decision |
| **Security lead** (the operations lead's role in [Incidents & Postmortems](/docs/operations/incident-response#roles)) | Investigation, evidence, containment and eradication plans | What's safe to touch; the containment plan put to the executive |
| **Scribe** | The timeline: every observation, decision and action, in UTC | Nothing; writes it all down |
| **Breach counsel** | Privilege, notification analysis, regulators, law enforcement contact, contracts | Whether and when a notice is required; what's written and to whom |
| **Communications lead** | Customer, employee and public statements, drafted with counsel | Wording, within what counsel approves |
| **Executive decision-maker** | Business trade-offs | Taking systems offline, engaging and paying outside firms, materiality, any ransom question |
| **Outside forensics** | Independent investigation, often engaged through counsel | Their findings; not your business decisions |

The commander still doesn't debug. On a small team one person may be commander and security lead; counsel and the executive are never optional, even if counsel is someone you call rather than someone in the channel.

**Keep the room small.** A security channel is need-to-know: every extra member is another account that can be compromised, another person who might talk, and another source of noise. Invite by role, not by curiosity, and give the wider company a short, approved summary instead.

## The First Hour

In order:

1. **Declare.** Open a security incident at SEV1. Downgrading later is free; the regulatory clocks may already be running from when someone "became aware."
2. **Pick the commander,** and say it in the channel.
3. **Move to the out-of-band channel** if there's any chance chat, email or the identity provider is involved. CISA lists "communicating over the same network as the incident response is being conducted" among the common mistakes in incident handling ([CISA AA20-245A](https://www.cisa.gov/news-events/cybersecurity-advisories/aa20-245a)). Assume it is until shown otherwise.
4. **Page counsel,** and through counsel or with their agreement, **call the insurer's hotline** before engaging any outside vendor.
5. **Start the timeline:** when it was first noticed, by whom, what's known, what's been touched since. Every later action gets a line.
6. **Preserve before you change anything.** Snapshot the affected disks, capture memory if the host is still running and it matters, export the relevant logs to the locked archive, record the current IAM state. Minutes now save weeks later.
7. **Decide: contain now or observe** (below), and get the executive's decision on anything that takes a service offline.

That's it for the first hour. Scoping and eradication come after; trying to do them now is how evidence gets destroyed.

## Decision Points

### Contain Now or Watch to Learn

Watching an attacker can show you their tools, their other footholds and what they're after. NIST notes that some organizations deliberately redirect an attacker to a sandbox to gather evidence, says to discuss it with legal first, and warns that "the intentional delay can be dangerous because an attacker could escalate unauthorized access or compromise other systems." Containing piecemeal has the opposite problem: CISA warns against "tipping the threat actor that the victim organization is aware of the compromise" before the scope is known, and against blocking an address without knowing how the attacker got there, because "an adversary can easily change to new command and control infrastructure."

My default: **contain now if data is leaving, money is moving, or the attacker holds admin over identity or cloud.** Otherwise observe for hours, not days, while you scope, and only if you can see what they do. Either way, contain in one coordinated move, not a trickle.

### Shut Down or Keep Serving

Taking a system offline stops the damage and stops the business. Weigh the harm the attacker can still do (data leaving, encryption spreading, fraud) against the cost of the outage, and remember that powering off a host loses its memory. Visa's guidance for a suspected card compromise is blunt: don't log on to the compromised systems or change their passwords, disconnect them from the internet so they stop processing payments, and don't turn them off, restart or reboot them; isolate them from the network instead ([Visa: What To Do If Compromised](https://usa.visa.com/dam/VCOM/download/merchants/cisp-what-to-do-if-compromised.pdf)). Network isolation (security groups, quarantine VLANs, revoking egress) usually beats a power-off: the attacker loses reach, and the evidence survives. My rule: the shut-down call belongs to the executive named in advance, made in writing in the channel.

### When to Bring In Outside Help

Call an outside incident response firm, through counsel and the insurer's panel, when any of these is true: personal, health or card data may have been accessed; the attacker had admin over identity or cloud; there's ransomware or an extortion demand; a regulator, card brand or customer will want an independent report; or your own team can't staff it around the clock. Card brands may require it: Visa can require a PCI Forensic Investigator, contracted within five business days of its notice, and won't accept a report from an unapproved firm. Calling early is cheap; a forensics firm brought in after you've rebuilt the servers has nothing to examine.

### Material, Notifiable, Neither

Counsel decides, with the facts the security lead provides. Engineering's job is to produce those facts fast: which systems, which data types, how many people, from which jurisdictions, encrypted or not, and whether there's evidence it was read or taken. The clocks start at different moments: GDPR from becoming "aware," HIPAA from discovery including when you "would have known" ([HIPAA](/docs/compliance/hipaa#the-three-rules)), and the SEC four business days after a materiality determination, which itself must be made "without unreasonable delay following discovery" ([SEC fact sheet](https://www.sec.gov/files/33-11216-fact-sheet.pdf)). A team that takes a week to establish what was in a bucket has already missed a 72-hour window.

### When to Tell Customers

When the law requires it, when a contract requires it, and when customers need to act to protect themselves (rotate an API key they hold, watch for phishing that uses stolen data). Also when it's about to become public anyway: customers who hear about your breach from a journalist or a ransom leak site trust the eventual statement less. Counsel approves the timing and words; the communications lead writes them.

### Contained, Eradicated, Over

Three different claims, often confused:

- **Contained:** the attacker can't do more damage or spread. They may still have a path in.
- **Eradicated:** every access path, credential and persistence mechanism found is removed, and monitoring shows no return.
- **Over:** eradicated, recovered, notices sent, the heightened monitoring period passed without a sign of them, and the postmortem scheduled.

Say which one you mean in every update. "Resolved" in a status update after containment is how companies end up announcing the same breach twice.

## Contain Without Destroying Evidence

- **Snapshot, then isolate.** Disk snapshots and memory captures first, then cut the host off the network. Isolate rather than wipe: a terminated instance is evidence gone.
- **Preserve the logs.** Copy the relevant windows to the locked archive now, and raise retention on anything that might roll off during the investigation. Ask hosting, cloud and SaaS providers to retain the logs and images they hold, too; Visa's guidance names this step.
- **Revoke sessions and tokens,** not just passwords. A password reset leaves existing sessions, OAuth grants, refresh tokens and API keys working. Revoke sessions in the identity provider, invalidate refresh tokens, and disable (don't delete) the keys involved, so their history stays attached.
- **Cut egress** from affected systems to everything except what the investigation needs.
- **Use the switches you built:** [feature flags](/docs/delivery/feature-flags#kill-switches) to disable an exposed feature or integration, WAF rules to block an exploit path ([Edge Protection & WAF](/docs/security/edge-protection)).
- **Record every action** with time and actor, including the automated ones. A forensics firm needs to tell your changes from the attacker's.

## Scope: What Did They Touch, and What Left

Scoping is answering the two questions from [Detection](/docs/security/detection) for this attacker:

1. **Find patient zero:** the first credential, host or request. Work backward from the first detection through identity, control-plane and endpoint logs.
2. **Follow the identity, not the host.** List everything each compromised identity could reach, then everything it did reach (control-plane events, data access logs, database audit, code host audit).
3. **Measure what left.** Egress and DNS logs, storage access logs, unusual downloads and exports, and the attacker's own claims if they're extorting you (verify them; attackers exaggerate).
4. **Build one timeline** in UTC from all sources, with each entry's source noted. It drives every notice, the insurer's claim and the postmortem.
5. **Translate to data and people:** which records, which fields, how many individuals, in which jurisdictions, and whether the data was encrypted with keys the attacker didn't have.

NIST's guidance for this step is to look for indicators of compromise and evidence of persistence "on both the assets known to be targeted and other potential targets." The first system you found is rarely the only one.

## Eradicate

**Assume anything the attacker could read is burned.** Every secret in an environment variable, config file, CI variable or vault path the compromised identity could read gets rotated, whether or not you have proof it was read.

**Rotate in blast-radius order, all at once.** Start with what grants other access (identity provider admin, cloud root and org admin, the CI system's deploy credentials, the secrets manager), then production data stores and signing keys, then everything else. Plan the rotation, then execute it as one coordinated window: rotating one credential at a time tells the attacker exactly what you've found, and gives them time to use what you haven't ([Secrets Management](/docs/security/secrets-management)).

**If the identity provider itself was compromised,** the rotation covers everyone: revoke every user's sessions, reset every password, re-enroll MFA for anyone whose factors the attacker could have changed, and check federation trust (added identity providers, changed SAML signing certificates; ATT&CK's [Trust Modification](https://attack.mitre.org/techniques/T1484/002/)). Plan it as one window like the rest; CISA warns that resets done piecemeal leave the attacker "other credentials" to use, and that they need to include "all the compromised accounts and devices" ([CISA AA20-245A](https://www.cisa.gov/news-events/cybersecurity-advisories/aa20-245a)).

**Rebuild, don't clean.** A host or container the attacker controlled is replaced from a known-good image through the pipeline, not scrubbed by hand. That's cheap when everything is built from code ([Disaster Recovery](/docs/operations/disaster-recovery)) and impossible to verify when it isn't.

**Hunt persistence.** Attackers plant ways back in before you notice them. ATT&CK catalogs them under [Account Manipulation](https://attack.mitre.org/techniques/T1098/), with sub-techniques for additional cloud credentials, cloud roles, SSH authorized keys and device registration. Check every one:

- New IAM users, roles, access keys, service account keys and trust policy changes, in every account and project.
- New identity provider users, admins, MFA devices and registered devices.
- OAuth apps and grants with broad scopes, in the identity provider, the code host and the workspace suite.
- SSH authorized keys on hosts, and new keys on the code host (user keys and deploy keys).
- CI secrets, new workflows, self-hosted runners and changed branch protection.
- Webhooks pointing anywhere unfamiliar, in the code host, payment provider and SaaS tools.
- Mail forwarding and inbox rules ([Email Forwarding Rule](https://attack.mitre.org/techniques/T1114/003/)), which keep the attacker reading mail after a reset, and mailbox delegate permissions (T1098.002), in Microsoft 365 or Google Workspace for every account the attacker touched.
- Scheduled jobs, serverless functions, container images and dependencies changed during the window.

## Recover

Bring systems back in stages, each one rebuilt, with new credentials, and watched more closely than usual: tighter alert thresholds, a human reviewing the identity and control-plane logs daily, and canary tokens in the places the attacker went ([Detection](/docs/security/detection#canary-tokens)). Restore data from backups taken before the attacker's first access, verified clean: attackers with admin access go after backups, so check that the backups weren't deleted, altered or had their retention shortened, and scan a restore in isolation before it goes back into production ([Disaster Recovery](/docs/operations/disaster-recovery#restores-are-what-matter)). If the backups don't reach back before the attacker's first access, rebuild the systems from code and restore only the data you can verify ([Backups Against an Attacker](/docs/operations/disaster-recovery#backups-against-an-attacker)). Keep the heightened monitoring for weeks, not days; attackers who kept a path you missed come back when they think you've relaxed.

## Notification

Counsel decides what's required. These tables are for knowing which clocks might be running, so you can get counsel the facts in time.

### Data Breach Clocks

Duties that follow personal or customer data, wherever the breach happened:

| Regime | Who is told | When | Source |
| --- | --- | --- | --- |
| **GDPR** (controller) | The supervisory authority | "Without undue delay and, where feasible, not later than 72 hours" after becoming aware, unless the breach is unlikely to result in a risk to people; details may follow "in phases" | [Art. 33](https://gdpr-info.eu/art-33-gdpr/) |
| **GDPR** (controller) | The affected people | Without undue delay when the breach is likely to result in a high risk, unless the data was unintelligible (encrypted), the risk was neutralized, or individual notice is disproportionate (then a public notice) | [Art. 34](https://gdpr-info.eu/art-34-gdpr/) |
| **GDPR** (processor) | The controller, your customer | "Without undue delay after becoming aware" | [Art. 33(2)](https://gdpr-info.eu/art-33-gdpr/) |
| **HIPAA** | Affected individuals; HHS; prominent media if more than 500 residents of a state; a business associate tells the covered entity | Without unreasonable delay and no later than 60 calendar days after discovery (60 days is the outer limit, not a target); HHS at the same time if 500 or more, otherwise within 60 days after the end of the calendar year; a business associate tells the covered entity on the same 60-day outer limit | [45 CFR 164.404 to 164.410](https://www.law.cornell.edu/cfr/text/45/164.408) |
| **FTC Safeguards Rule** (US financial institutions under the FTC and no other regulator, such as mortgage lenders and brokers, payday lenders, tax preparation firms and unregistered investment advisers) | The FTC, through the form on its website | As soon as possible and no later than 30 days after discovering a notification event: unauthorized acquisition of unencrypted customer information of at least 500 consumers | [16 CFR 314.4(j)](https://www.govinfo.gov/content/pkg/CFR-2025-title16-vol1/xml/CFR-2025-title16-vol1-sec314-4.xml) |
| **SEC Regulation S-P** (broker-dealers including funding portals, investment companies, registered investment advisers, transfer agents) | Affected individuals; a service provider tells the institution | Individuals as soon as practicable and no later than 30 days after becoming aware of unauthorized access to or use of customer information, unless a reasonable investigation finds sensitive customer information isn't reasonably likely to be misused; service providers as soon as possible and no later than 72 hours after becoming aware of a breach | [SEC compliance guide](https://www.sec.gov/files/rules/final/2024/regulation-s-p-small-entity-compliance-guide.pdf) |
| **US states** | Residents, and often the state attorney general | Varies by state | [NCSL](https://www.ncsl.org/technology-and-communication/security-breach-notification-laws) |
| **Contracts** | Business customers | Whatever your DPAs, BAAs and MSAs say; often shorter than the law | Your contracts |

### Sector and Product Clocks

Duties that follow what kind of company you are or what you ship, often triggered by an incident whether or not personal data was involved:

| Regime | Who is told | When | Source |
| --- | --- | --- | --- |
| **SEC** (US public companies) | Investors, on Form 8-K Item 1.05 | Materiality decided without unreasonable delay after discovery, then generally four business days after determining the incident is material; delay only if the Attorney General finds a substantial risk to national security or public safety | [SEC: 2023-139](https://www.sec.gov/newsroom/press-releases/2023-139) |
| **Card data** (Visa) | Visa, and the acquirer | Within three calendar days of evidence that raises a reasonable suspicion (or confirms) a compromise; an incident report to Visa and the acquirer within three calendar days after that | [Visa WTDIC v10.0](https://usa.visa.com/dam/VCOM/download/merchants/cisp-what-to-do-if-compromised.pdf) |
| **NYDFS Part 500** (banks, insurers and others licensed under New York's Banking, Insurance or Financial Services Law) | The superintendent, electronically | A cybersecurity incident at the entity, an affiliate or a third-party service provider: as promptly as possible and no later than 72 hours after determining it occurred. An extortion payment: notice within 24 hours of paying, and within 30 days a written explanation of why payment was necessary, the alternatives considered and the diligence done, including on OFAC rules | [23 NYCRR 500.17](https://www.dfs.ny.gov/cybersecurity/23-NYCRR-Part-500) |
| **NIS2** (in-scope EU entities) | The national CSIRT or competent authority | Early warning within 24 hours of becoming aware of a significant incident, incident notification within 72 hours, an intermediate report if asked, final report no later than one month after the 72-hour notification | [Art. 23](https://eur-lex.europa.eu/eli/dir/2022/2555/oj) |
| **DORA** (EU financial entities) | The competent financial authority | A major ICT-related incident: initial notification within 4 hours of classifying it as major and no later than 24 hours after detecting it; intermediate report within 72 hours of the initial notification; final report one month after the latest intermediate report | [Delegated Regulation (EU) 2025/301](https://eur-lex.europa.eu/eli/reg_del/2025/301/oj), [EBA](https://www.eba.europa.eu/activities/single-rulebook/regulatory-activities/operational-resilience/joint-technical-standards) |
| **Cyber Resilience Act** (manufacturers of products with digital elements sold in the EU) | The coordinating CSIRT of the member state of main establishment, and ENISA, through the single reporting platform | An actively exploited vulnerability in the product, or a severe incident affecting its security: early warning within 24 hours of becoming aware, notification within 72 hours; final report no later than 14 days after a corrective measure is available (vulnerabilities) or within one month of the notification (incidents) | [European Commission: CRA reporting](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting) |
| **CIRCIA** (US critical infrastructure) | CISA | Not yet in effect (below) | [CISA](https://www.cisa.gov/topics/cyber-threats-and-advisories/information-sharing/cyber-incident-reporting-critical-infrastructure-act-2022-circia) |

Notes on the rows:

- **Card brands:** Visa's requirements are effective June 25, 2026 in version 10.0; Mastercard and the other brands have their own, and your acquirer agreement says how they reach you. Visa also requires preserving evidence and not altering compromised systems. More on the card side is in [PCI DSS](/docs/compliance/pci-dss).
- **US states:** NCSL's summary says all 50 states, the District of Columbia, Guam, Puerto Rico and the Virgin Islands have breach notification laws, but its page is dated January 2022 and the deadlines, thresholds and attorney general requirements differ by state. I don't list them here; counsel works from the current statutes for the states where affected people live. <!-- source-gap: breach-response-state-laws | secondary | US state breach notification deadlines and thresholds by state | closes with: a current official compilation of state breach notification statutes (NCSL's page is dated 2022-01-17) | checked: 2026-12-10 -->
- **CIRCIA:** the statute calls for covered entities to report covered cyber incidents to CISA within 72 hours and ransom payments within 24 hours, but CISA's page says these reports "will not be required until the CIRCIA final rule goes into effect," and as of December 10, 2026 the final rule hasn't been published; CISA cites funding lapses and held town halls in June 2026. Check the status before relying on either answer. <!-- source-gap: breach-response-circia | status | CIRCIA final rule and its effective date | closes with: the final rule in the Federal Register and its effective date | checked: 2026-12-10 -->
- **Regulation S-P:** the amendments took effect August 2, 2024; larger entities had to comply by December 3, 2025 and smaller entities by June 3, 2026. If you're a vendor to a broker-dealer or adviser, the 72-hour service provider notice is the clock your contract will carry ([SEC: Regulation S-P compliance guide](https://www.sec.gov/files/rules/final/2024/regulation-s-p-small-entity-compliance-guide.pdf)).
- **NYDFS:** the 72-hour clock runs from determining that a cybersecurity incident occurred, including one at a third-party service provider, so a vendor's breach can start it. The extortion payment notice applies to any payment made in connection with a cybersecurity event, which is the broader term.
- **DORA:** it has applied since January 17, 2025, and reporting major ICT-related incidents to competent authorities is one of its core areas ([EIOPA: DORA](https://www.eiopa.europa.eu/digital-operational-resilience-act-dora_en)). The 4-hour clock starts when you classify the incident as major, which is why the classification step belongs in the first hour, not the first week.
- **Cyber Resilience Act:** manufacturers must report from September 11, 2026; the Act's main obligations apply from December 11, 2027, and open-source software stewards report from that date ([European Commission: Cyber Resilience Act](https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act), [CRA reporting](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting)). The Act covers software as well as hardware, so a company that ships software into the EU can be a manufacturer; the advisory side is in [Vulnerability Management](/docs/security/vulnerability-management#publishing-advisories-for-your-own-software).
- **Processors** (most B2B SaaS) usually owe the notice to their customers, who then owe it to regulators and people. Your customers' clocks start when you tell them, so your DPA notice period is the one to plan around ([GDPR](/docs/compliance/gdpr#breach-notification)).

NIST also recommends notifying law enforcement and regulators "based on criteria in the incident response plan and management approval," through designated people. Voluntary sharing with your sector's ISAC helps others defend against the same attacker.

## Ransomware and Extortion

- **Don't touch the ransom note's channels yourself.** Counsel, the insurer and a specialist negotiator handle any contact.
- **Whether to pay is counsel's and the executive's decision,** with the insurer. The US government "strongly discourages the payment of cyber ransom or extortion demands," and OFAC can impose civil penalties for paying a sanctioned person "based on strict liability," even without knowing. OFAC treats a prompt, complete report to law enforcement or CISA and full cooperation as significant mitigating factors ([OFAC: Updated Advisory on Ransomware Payments, September 21, 2021](https://ofac.treasury.gov/media/912981/download)). The insurer's sanctions screen and consent gate are in [Cyber Insurance](/books/insurance/cyber-insurance#ransomware-and-sanctions).
- **Paying doesn't end it.** OFAC's advisory notes "there is no guarantee that companies will regain access to their data or be free from further attacks." Data that was taken is still taken, and notification duties don't go away because the attacker promised to delete it.
- **Recovery is from backups you can trust,** which is the argument for immutable, offline backups tested before the day you need them ([Disaster Recovery](/docs/operations/disaster-recovery)).

## Working With the People Outside

- **Counsel** comes first. Work done at counsel's direction may be privileged; work done before counsel is engaged usually isn't. Privilege isn't automatic and counsel structures it, which is why they engage the forensics firm rather than you. Until counsel says otherwise, keep chat and email to facts and actions; opinions about fault and legal conclusions go to counsel directly.
- **The insurer** before any vendor. Policies commonly require consent for vendors off the panel or pay them only at panel rates; using the panel through the hotline avoids most of that ([Cyber Insurance](/books/insurance/cyber-insurance#incident-response-panels)). A forensics firm you hired directly at 2 a.m. may not be covered.
- **The forensics firm** gets access, logs, images and a single point of contact (the security lead). Don't change systems they're examining without telling them.
- **Law enforcement:** the FBI takes reports through [IC3](https://www.ic3.gov/) and its field offices; CISA and the Secret Service also take ransomware reports. Counsel decides when; for ransomware, OFAC's advisory makes early reporting part of the mitigation.
- **Regulators** get what counsel sends, consistent across all of them. Facts that change are updated, not left to contradict each other.
- **Customers** get notices that say what happened, what data, what you've done and what they should do, with a contact. Enterprise customers' security teams will send questionnaires; prepare one factual summary they can all receive.
- **Your own providers** (cloud, identity provider, code host) have security teams that can see things you can't. Open a case early.

## Communicating Publicly

- **Say only what you know,** reviewed by counsel. Speculation ("no evidence data was accessed") that turns out wrong is quoted for years, and becomes the second story.
- **A holding statement early,** if it's public or about to be: "[Company] is investigating a security incident affecting [system]. [Company] has engaged outside experts and law enforcement and will update [customers/this page] by [time]." Then update on the promised clock, like any [incident communication](/docs/operations/incident-response#communicate-on-a-clock).
- **Employees get a short internal note** with what they may say (nothing, and where to send questions), because they'll be asked.
- **Public filings are communication too.** An 8-K is read by journalists the hour it's filed.

## Long Incidents

Breaches run for days or weeks; NIST's own text says recovery "often takes weeks or months."

- **Shifts with written handoffs.** Commander and security lead rotate on a schedule (twelve hours at most), with the same explicit handoff as any incident: brief, acknowledge, announce.
- **A fixed executive cadence.** One update at set times (daily at least, more in the first days), covering status, scope so far, decisions needed and the next update. NIST recommends regularly updating senior leadership on major incidents; a fixed cadence also stops executives joining the working channel.
- **The timeline survives shift changes.** The scribe role rotates too, and the timeline is the one artifact every new shift reads first.
- **Fatigue is a risk to the response.** Tired people skip the evidence step and make the rotation mistake. Send people home; bring in the outside firm before your team is exhausted, not after.

## Common Mistakes

- **Wiping or rebuilding before preserving evidence.** CISA lists mitigating systems before responders can collect data, which "can cause the loss of volatile data such as memory and other host-based artifacts."
- **Discussing the incident on chat or email the attacker may be reading.**
- **Rotating one credential at a time,** so the attacker sees it coming and uses the rest.
- **Playing whack-a-mole with IP blocks** instead of finding how they got in.
- **Probing or contacting the attacker:** pinging, looking up or browsing their infrastructure "can tip off the adversary that they have been detected," per CISA, and any contact with an extortionist goes through counsel.
- **Logging into compromised systems with admin credentials,** handing the attacker a better credential than the one they had.
- **Premature public statements,** and especially "no evidence of data access" before scoping is done.
- **Too many people in the channel.**
- **No timeline,** so the notice, the insurer's claim and the postmortem are reconstructed from memory.
- **Engaging vendors before the insurer,** and finding they aren't covered.
- **Declaring victory at containment,** then announcing the same breach again.

## When an AI System Is the Way In

Agents and coding assistants are identities with credentials and tools, so the same runbook applies with a few extra steps. [AI & LLM Security](/docs/security/ai-security) covers prevention; this is response.

- **Kill switch first.** Every agent and every tool it can call sits behind a [feature flag](/docs/delivery/feature-flags#kill-switches) that disables it in seconds without a deploy. Flip it, then investigate. An agent that's still running keeps acting on whatever instructions it absorbed.
- **Revoke the agent's own credentials:** its API keys, OAuth grants, service account and any tokens it was handed, the same as a compromised employee.
- **Replay its tool-call log to scope.** Which tools it called, with what inputs, for whom, and what came back ([Audit Trails](/docs/building-blocks/audit-trails#automated-and-ai-decisions)). Without that log, the scope is everything the agent could reach, which is usually a lot.
- **Check the exfiltration channels models use:** rendered links and images whose URLs carry data, outbound HTTP from tools, emails or messages the agent sent, files it wrote to shared places ([The Lethal Trifecta](/docs/security/ai-security#the-lethal-trifecta)).
- **Purge what's poisoned:** retrieval indexes that ingested the injected content, agent memory, cached context and conversation summaries. A re-enabled agent that reads the same poisoned document is compromised again.
- **Review recently added MCP servers and tools.** A tool added or updated in the window is a suspect, like a new dependency ([Dependencies & Upgrades](/docs/development/dependencies#supply-chain)).
- **A compromised developer coding agent means a compromised machine.** Treat the laptop and every credential on it as burned: the cloud CLI's session, SSH keys, code host tokens, package registry tokens, `.env` files, the browser's sessions. Malware already looks for these tools: Mandiant observed a credential stealer "checking targeted machines for local AI command-line tools, executing predefined prompts to search for configuration files" ([M-Trends 2026](https://cloud.google.com/blog/topics/threat-intelligence/m-trends-2026)), and the malicious Nx releases of August 2025 harvested credentials from developer machines and told users to rotate "anything that may have been in your environment variables" ([Nx security advisory](https://github.com/nrwl/nx/security/advisories/GHSA-cxm3-wv7p-598c)). Reimage the machine ([Devices & Endpoints](/docs/security/devices)).

## The Postmortem

The [usual postmortem](/docs/operations/incident-response#the-postmortem) applies with two differences. **Counsel decides its form and distribution:** a security postmortem may be written under privilege, shared narrowly, and kept separate from the factual timeline that regulators will see. And **"share widely by default" becomes "share the lessons widely":** the technical fixes (the missing detection, the over-broad role, the long-lived key) go to every team, without the details of what was taken. Blameless still applies; the phished engineer is a symptom of a login that a phish could beat.

## Checklist

Copy this into the incident channel at declaration:

```markdown
# Security incident: [short name], declared [UTC time]

## First hour
- [ ] Declared at SEV1; commander named in channel
- [ ] Moved to out-of-band channel (if chat, email or IdP may be involved)
- [ ] Breach counsel paged
- [ ] Insurer hotline called (before engaging any vendor)
- [ ] Timeline started (UTC, with source of each entry)
- [ ] Evidence preserved: disk snapshots, memory, logs exported to locked archive, IAM state recorded
- [ ] Decision recorded: contain now or observe (and until when), approved by executive

## Roles
- [ ] Commander, security lead, scribe, counsel, comms lead, executive named
- [ ] Outside forensics engaged through counsel / insurer panel (if needed)
- [ ] Channel membership reviewed: need-to-know only

## Contain
- [ ] Affected hosts isolated (not wiped, not powered off unless decided)
- [ ] Sessions and refresh tokens revoked; keys disabled, not deleted
- [ ] Egress cut from affected systems
- [ ] Kill switches flipped for affected features, integrations and agents
- [ ] Every containment action logged with time and actor

## Scope
- [ ] Patient zero identified
- [ ] Each compromised identity: could reach / did reach
- [ ] What left: egress, DNS, storage access, exports
- [ ] Data types, record counts, people, jurisdictions, encryption status
- [ ] Facts handed to counsel for the notification decision

## Eradicate
- [ ] Rotation plan in blast-radius order, executed in one window
- [ ] If the IdP was compromised: all sessions revoked, all passwords reset, MFA re-enrolled, federation trust checked
- [ ] Compromised hosts and containers rebuilt from known-good images
- [ ] Persistence checked: IAM users/roles/keys, IdP admins and MFA devices, OAuth grants,
      SSH and deploy keys, CI secrets/workflows/runners, webhooks, mail forwarding rules,
      scheduled jobs, recently changed dependencies and MCP servers
- [ ] For AI agents: credentials revoked, tool-call log replayed, indexes, memory and caches purged

## Notify (counsel decides)
- [ ] GDPR supervisory authority (72h) / individuals / controllers
- [ ] HIPAA individuals, HHS, media (without unreasonable delay, 60 days at most)
- [ ] SEC 8-K Item 1.05 (4 business days after materiality)
- [ ] Card brands and acquirer (Visa: 3 calendar days)
- [ ] NIS2 early warning (24h) / notification (72h) / final report (1 month after notification)
- [ ] FTC Safeguards Rule (500+ consumers: 30 days after discovery)
- [ ] SEC Regulation S-P individuals (30 days); vendors to the institution (72h)
- [ ] NYDFS superintendent (72h); any extortion payment (24h notice, 30-day explanation)
- [ ] DORA initial notification (4h after classified major, 24h at most) / intermediate (72h) / final (1 month)
- [ ] CRA early warning (24h) / notification (72h) / final report, via the single reporting platform
- [ ] US states, per counsel
- [ ] Customers under DPA / BAA / contract
- [ ] Law enforcement (IC3, FBI field office, CISA); OFAC questions via counsel

## Recover
- [ ] Backups checked for deletion or tampering, restores scanned in isolation
- [ ] Systems restored in stages, from clean backups, with new credentials
- [ ] Heightened monitoring and canaries in place for weeks
- [ ] Status stated precisely: contained / eradicated / over

## Communicate
- [ ] Holding statement approved by counsel (if public)
- [ ] Executive update cadence set: [times]
- [ ] Internal note to employees
- [ ] Shift schedule and handoffs for a long incident

## After
- [ ] Postmortem form and distribution decided by counsel
- [ ] Lessons and fixes shared with every team
- [ ] Detections added for what was missed
```

## References

**Specifications**

- [NIST SP 800-61 Rev. 3: Incident Response Recommendations and Considerations for Cybersecurity Risk Management](https://csrc.nist.gov/pubs/sp/800/61/r3/final), the CSF 2.0 based model, roles and authority, evidence, containment and notification, April 2025
- [GDPR Article 33](https://gdpr-info.eu/art-33-gdpr/), 72 hours to the supervisory authority, phased information and processor duties
- [GDPR Article 34](https://gdpr-info.eu/art-34-gdpr/), notifying people at high risk and the exceptions
- [EUR-Lex: NIS2 Directive (EU) 2022/2555](https://eur-lex.europa.eu/eli/dir/2022/2555/oj), Article 23: notice to the CSIRT or competent authority, the 24-hour and 72-hour reports and the final report one month after notification
- [LII: 45 CFR 164.404](https://www.law.cornell.edu/cfr/text/45/164.404), HIPAA notice to individuals without unreasonable delay and within 60 days, and when a breach counts as discovered
- [LII: 45 CFR 164.408](https://www.law.cornell.edu/cfr/text/45/164.408), HIPAA notice to HHS for 500 or more and the annual log
- [LII: 45 CFR 164.406](https://www.law.cornell.edu/cfr/text/45/164.406), HIPAA media notice for more than 500 residents of a state
- [LII: 45 CFR 164.410](https://www.law.cornell.edu/cfr/text/45/164.410), a business associate's notice to the covered entity
- [SEC: Cybersecurity Risk Management, Strategy, Governance and Incident Disclosure (2023-139)](https://www.sec.gov/newsroom/press-releases/2023-139), Form 8-K Item 1.05 four business days after a materiality determination, and the Attorney General delay
- [SEC: Public Company Cybersecurity Disclosures fact sheet](https://www.sec.gov/files/33-11216-fact-sheet.pdf), materiality determined without unreasonable delay following discovery
- [Visa: What To Do If Compromised, version 10.0](https://usa.visa.com/dam/VCOM/download/merchants/cisp-what-to-do-if-compromised.pdf), three-day notification, incident report, PFI investigations and evidence preservation, effective June 25, 2026
- [16 CFR 314.4 (GovInfo, 2025 edition)](https://www.govinfo.gov/content/pkg/CFR-2025-title16-vol1/xml/CFR-2025-title16-vol1-sec314-4.xml), paragraph (j): FTC notice of a notification event involving 500 or more consumers within 30 days of discovery
- [SEC: Regulation S-P Small Entity Compliance Guide](https://www.sec.gov/files/rules/final/2024/regulation-s-p-small-entity-compliance-guide.pdf), the 30-day customer notice, the 72-hour service provider notice and the compliance dates
- [NYDFS: 23 NYCRR Part 500](https://www.dfs.ny.gov/cybersecurity/23-NYCRR-Part-500), section 500.17: the 72-hour incident notice and the 24-hour and 30-day extortion payment notices (as amended by the Second Amendment)
- [EUR-Lex: Commission Delegated Regulation (EU) 2025/301](https://eur-lex.europa.eu/eli/reg_del/2025/301/oj), DORA's content and time limits for major ICT-related incident reports
- [EUR-Lex: Cyber Resilience Act, Regulation (EU) 2024/2847](https://eur-lex.europa.eu/eli/reg/2024/2847/oj), manufacturers' reporting of actively exploited vulnerabilities and severe incidents

**Reference**

- [CISA AA20-245A: Technical Approaches to Uncovering and Remediating Malicious Activity](https://www.cisa.gov/news-events/cybersecurity-advisories/aa20-245a), common mistakes in incident handling, out-of-band communication, tipping off the adversary and scoped credential resets
- [CISA: Cyber Incident Reporting for Critical Infrastructure Act (CIRCIA)](https://www.cisa.gov/topics/cyber-threats-and-advisories/information-sharing/cyber-incident-reporting-critical-infrastructure-act-2022-circia), the pending final rule, 72-hour and 24-hour reports
- [OFAC: Updated Advisory on Potential Sanctions Risks for Facilitating Ransomware Payments](https://ofac.treasury.gov/media/912981/download), discouraging payment, strict liability and reporting as mitigation, September 21, 2021
- [FTC: Safeguards Rule, What Your Business Needs to Know](https://www.ftc.gov/business-guidance/resources/ftc-safeguards-rule-what-your-business-needs-know), who the rule covers and the notification event, in effect since May 2024
- [EBA: Joint Technical Standards on major incident reporting](https://www.eba.europa.eu/activities/single-rulebook/regulatory-activities/operational-resilience/joint-technical-standards), the 4-hour, 24-hour, 72-hour and one-month DORA reporting limits
- [EIOPA: Digital Operational Resilience Act](https://www.eiopa.europa.eu/digital-operational-resilience-act-dora_en), DORA in application since January 17, 2025, including major incident reporting
- [European Commission: CRA reporting obligations](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting), the single reporting platform, the 24-hour, 72-hour and final report timings, and the September 11, 2026 start
- [European Commission: Cyber Resilience Act](https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act), scope, entry into force and the December 11, 2027 main obligations
- [FBI: Internet Crime Complaint Center (IC3)](https://www.ic3.gov/), reporting cybercrime to the FBI
- [NCSL: Security Breach Notification Laws](https://www.ncsl.org/technology-and-communication/security-breach-notification-laws), every US state has a law, summary dated January 2022
- [MITRE ATT&CK: Account Manipulation (T1098)](https://attack.mitre.org/techniques/T1098/), persistence through added credentials, roles, email delegate permissions, SSH keys and devices
- [MITRE ATT&CK: Trust Modification (T1484.002)](https://attack.mitre.org/techniques/T1484/002/), adding or changing federation trust in an identity tenant
- [MITRE ATT&CK: Email Forwarding Rule (T1114.003)](https://attack.mitre.org/techniques/T1114/003/), forwarding rules that survive a password reset

**In practice**

- [Google Cloud: M-Trends 2026](https://cloud.google.com/blog/topics/threat-intelligence/m-trends-2026), dwell time, hand-off speed, and malware that drives local AI command-line tools
- [Nx: Malicious versions of Nx and some supplementary plugins published](https://github.com/nrwl/nx/security/advisories/GHSA-cxm3-wv7p-598c), a supply chain attack on developer machines and the credential rotation it required
