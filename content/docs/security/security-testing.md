+++
title = "Pen Tests, Bounties & Tabletops"
nav_title = "Security Testing"
description = "When to buy a pen test and how to read it, a disclosure policy before a bug bounty, and running tabletop exercises with a template and AI-era scenarios."
category = "Security"
order = 725
tags = ["security", "penetration-testing", "bug-bounty", "tabletop", "testing"]
+++

Automated scanning finds what's already known. People find the rest: the authorization check that only fails for a deleted user, the password reset that trusts a header, the incident plan that assumes the person on vacation will answer. This page covers the three ways to put people on it: hire testers (pen tests), invite the public (disclosure programs and bounties), and rehearse your own response (tabletop exercises). Which kind of exercise fits which stage is in [Red, Blue & Purple Teams](/docs/security/security-teams).

## Penetration Tests

A pen test is a time-boxed, scoped attempt by specialists to find exploitable weaknesses in something you name: an application, an API, a cloud account, a network.

### When

- **Before launching something risky:** a new public API, a payments flow, multi-tenant data access, an AI agent with tools. Early enough that findings can still change the design.
- **Yearly, for customers and compliance.** Enterprise security questionnaires ask for a recent third-party test; [SOC 2](/docs/compliance/soc-2) auditors look for one as evidence of testing.
- **After a major change:** a re-architecture, a new identity provider, moving clouds.

[PCI DSS](/docs/compliance/pci-dss) makes it a requirement in the card data environment. Requirement 11.4.1 asks for a documented methodology covering the whole CDE perimeter, testing from inside and outside the network, application-layer testing for at least the vulnerabilities in 6.2.4, and retention of results for at least 12 months. Internal and external tests run "at least once every 12 months" and "after any significant infrastructure or application upgrade or change," by a qualified internal resource or third party with "organizational independence of the tester" (11.4.2, 11.4.3). Exploitable findings are fixed by risk and "penetration testing is repeated to verify the corrections" (11.4.4). If segmentation keeps systems out of scope, it's tested too: at least every 12 months for merchants and every six months for service providers (11.4.5, 11.4.6). v4.0.1 is the current version as I write; the PCI SSC [took comments on it](https://blog.pcisecuritystandards.org/request-for-comments-pci-data-security-standard-pci-dss-v4.0.1) from June 3 to July 20, 2026 to shape the next one, so check the document library.

### Black, Grey or White Box

| Approach | The tester gets | Good for |
| -------- | --------------- | -------- |
| **Black box** | A URL and nothing else | Seeing what an outsider finds in the first days; a weak use of paid hours |
| **Grey box** | Accounts at each role, API docs | Most web and API tests; realistic for an authenticated attacker |
| **White box** | Source code, architecture docs, accounts, an engineer to ask | The most findings per dollar |

My default: **white box. Give them the code.** A real attacker has months; your tester has two weeks. Every day spent reverse-engineering your API from the outside is a day not spent on the authorization logic that matters. Hiding the source tests your obscurity, not your security, and source is one leaked laptop or contractor away from public anyway.

### Scoping

A good scope names the targets, the roles to test as, the environment, what's off-limits and the dates, and says what you're worried about: "can tenant A read tenant B's invoices?" focuses a test far better than "test the app." Test against a production-like environment with production configuration; a staging stack with debug flags on produces findings you'll argue about. If you test production, agree rate limits and avoid destructive actions. Cloud providers publish testing policies; check that what's planned is allowed on their platform. For a web application or API, the [OWASP ASVS](https://asvs.owasp.org/) (5.0, May 2025) makes a good standard to test against: "verify ASVS L2, with source access" is a scope two vendors can quote the same way, and OWASP itself steers testers toward source-led rather than black-box testing ([Web Application Security](/docs/security/web-app-security)).

### Choosing a Vendor

- **Credentials of the people, not the logo.** Ask who will do the work and what they've tested. Accreditations such as [CREST](https://www.crest-approved.org/), whose members "undergo rigorous audit and accreditation processes," are a floor, and some regulators and customers ask for them.
- **A redacted sample report.** If the sample is scanner output with a cover page, that's what you'll get.
- **Retest included** in the price, within a window long enough to fix things.
- **Manual testing time** stated in the proposal. A cheap test is often an automated scan plus a day of review.
- **Rotate firms every few years** so fresh eyes see the system, but not every year, or you lose the context a returning firm brings.

### Reading the Report

Read the attack narratives before the severity table. The chain of three "medium" findings that reaches another tenant's data matters more than an isolated "high" in a debug endpoint. For each finding:

1. **Reproduce it,** or ask the tester to, so the fix is verified against the real issue.
2. **Ask what class of bug it is.** One missing authorization check usually means more; fix the pattern (a shared middleware, a lint rule) and the instance.
3. **Put it on the normal remediation clock** from [Vulnerability Management](/docs/security/vulnerability-management), and track exceptions there.
4. **Retest,** and keep the retest letter. Customers ask for "the pen test summary and evidence the findings were fixed," not the raw report.

## Disclosure Programs and Bug Bounties

### A Disclosure Policy First

Before paying anyone, make it safe and easy to report. A vulnerability disclosure program (VDP) is the published channel, scope and safe-harbor promise from [Receiving Reports](/docs/security/vulnerability-management#receiving-reports): a `security.txt`, a policy page, and a response commitment. HackerOne's definition is that a VDP "solely gives clear guidelines for how an organization would like to be notified," while a bounty "incentivizes external third parties" with money ([HackerOne: Vulnerability Disclosure Program](https://docs.hackerone.com/en/articles/8368965-vulnerability-disclosure-program-vdp)).

Every company with a public surface needs a VDP. Not every company needs a bounty.

### Then a Bounty, Private Before Public

A bounty buys continuous testing by many people, paid only for valid findings. It's worth it once you can **triage and fix quickly**: a bounty that sits on reports for weeks loses its best researchers and teaches the rest to disclose publicly.

1. **Private program:** invite a small group of vetted researchers through a platform. You learn your report volume, duplicate rate and fix speed while the stakes are low.
2. **Public program:** open it once you triage within days, fix on your published targets, and the private program has stopped finding easy bugs. Opening early buys you a flood of duplicates of what the private program already found.

Platforms such as [HackerOne](https://www.hackerone.com/), [Bugcrowd](https://www.bugcrowd.com/) and [Intigriti](https://www.intigriti.com/) (which emphasizes hosting data in Europe) run the payouts, researcher vetting, and usually a first-line triage service. Paying for triage is usually worth it; the platform filters out the obvious noise before your engineers see it.

### Payout Tables

Publish a table so researchers know what a finding is worth before they invest the time, and so you don't negotiate every report:

| Severity | Example | Payout |
| -------- | ------- | ------ |
| Critical | Cross-tenant data access, remote code execution, auth bypass | Highest tier |
| High | Stored XSS in an admin view, SSRF to internal services | |
| Medium | CSRF on a sensitive action, IDOR on low-value data | |
| Low | Information disclosure with limited impact | Lowest tier, or thanks only |

The amounts are yours to set, and the platform can tell you what comparable programs pay. Set them so the critical tier is meaningful next to what the bug would cost you, and list what's out of scope (missing headers without impact, self-XSS, rate limits on marketing forms, scanner output) to keep the queue clean.

### The Triage Load and AI Slop

Budget engineering time for a bounty, not just payouts. Every report needs reading, reproducing, a severity call and a response, valid or not.

AI-generated reports have made that worse. The curl project ended its bug bounty on January 31, 2026: its confirmed-vulnerability rate had been above 15 percent and fell "to below 5%" from 2025 as AI-written reports arrived, and its maintainer wrote that "the never-ending slop submissions take a serious mental toll to manage" ([Daniel Stenberg: The end of the curl bug bounty](https://daniel.haxx.se/blog/2026/01/26/the-end-of-the-curl-bug-bounty/)). Ending the money didn't end the channel: curl still takes security reports, back on HackerOne from March 1, 2026, just without rewards ([Daniel Stenberg: curl security moves again](https://daniel.haxx.se/blog/2026/02/25/curl-security-moves-again/)). The problem was never AI-assisted research as such; it was the volume of confident, unverified reports that a cash reward invites. Defenses that work:

- **Require a working proof of concept** against your system, not a description of what might happen.
- **Close fast and consistently** with a template; rate-limit or ban repeat senders.
- **Use the platform's triage and reputation filters,** or keep the program private longer.
- **Use AI on your side for the first pass** (deduping, checking whether a cited function exists), with a person deciding.

## Tabletop Exercises

A tabletop is a discussion-based rehearsal of an incident: the people who'd respond sit together, a facilitator describes a scenario as it unfolds, and they talk through what they'd do. Nothing in production is touched. It finds the gaps a real incident would find (who can revoke that key? who approves the customer notice? where is the vendor's contact?) at the cost of an afternoon.

### How to Run One

- **Pick a scenario** that's plausible for you and exercises a decision, not just a technical fix.
- **Write injects:** three to six updates released on a timeline ("09:40: a customer emails that their data is on a paste site"). Each forces a decision or escalation.
- **Assign roles** as in [Incidents & Postmortems](/docs/operations/incident-response): incident commander, operations, communications, plus legal, leadership or support as the scenario needs. Include the actual people, not their managers.
- **Timebox it:** 60 to 90 minutes. A facilitator keeps it moving and a note-taker records decisions and gaps.
- **Hotwash** right after: what worked, what didn't, what nobody knew.
- **Action items** with owners and dates, tracked like postmortem actions. A tabletop with no actions either found nothing or wasn't honest.

My default: a tabletop at least once a year, and quarterly once there's a security team or a regulator expects it, rotating scenarios and participants, with leadership in at least one a year. [CISA's Tabletop Exercise Packages](https://www.cisa.gov/resources-tools/services/cisa-tabletop-exercise-packages) are a free starting point: customizable scenarios, discussion questions, facilitator and participant roles, slide decks and an after-action report template, including ransomware and insider threat scenarios.

### Scenarios Worth Running

- **A leaked cloud key.** A long-lived access key appears in a public repository; GitHub's secret scanning or the cloud provider emails you, and the key was used from an unfamiliar network an hour ago. Who revokes it, what did it reach, how do you find out? ([Secrets Management](/docs/security/secrets-management), [Cloud Account Hardening](/docs/security/cloud-hardening))
- **Ransomware.** Laptops are encrypted and a ransom note arrives; the attacker claims to have copied a customer database. Are backups out of reach of the same credentials, and who decides on paying? ([Disaster Recovery](/docs/operations/disaster-recovery))
- **A compromised AI agent.** An internal agent with access to the ticketing system and a code repository opens pull requests and sends messages after reading a poisoned document. How do you see what it did, revoke its access and review its changes? ([AI & LLM Security](/docs/security/ai-security))
- **A vendor breach.** A SaaS vendor holding your customer data announces a breach, with few details. What data did they have, which contracts require notification, what do you tell customers before the vendor does? ([Vendor Security Reviews](/docs/security/vendor-security))
- **A deepfake executive call.** Finance gets a video call from the "CFO" approving an urgent wire to a new supplier, voice and face convincing. Which control stops it, and who's allowed to say no to the CFO? ([Social Engineering](/docs/security/social-engineering))

### Template

```markdown
## Tabletop: <scenario name>

**Date:** YYYY-MM-DD. **Duration:** 90 minutes. **Facilitator:** name. **Notes:** name.
**Participants:** name (role), name (role).
**Objectives:** what decisions this tests, e.g. "revoke and scope a leaked key within an hour".

### Scenario
Two or three sentences of starting state.

### Injects
| Time | Inject | Questions to ask |
| ---- | ------ | ---------------- |
| 0:00 | Alert: access key used from unknown ASN | Who's paged? Who declares? |
| 0:15 | Key found in a public repo, committed 3 days ago | What could it reach? How do you know? |
| 0:35 | Customer asks on social media if they were affected | Who answers, with what? |
| 0:55 | Legal asks whether notification deadlines apply | Who decides, using what facts? |

### Hotwash
- Went well:
- Gaps (tooling, access, contacts, authority):
- Assumptions that turned out wrong:

### Action items
| Action | Owner | Due |
| ------ | ----- | --- |
```

## Automated Testing in CI

People are expensive; keep them for what tools can't find. The automated layer runs on every change:

- **Dependency and image scanning:** known vulnerabilities in what you ship. See [Dependencies & Upgrades](/docs/development/dependencies#supply-chain) and [Vulnerability Management](/docs/security/vulnerability-management).
- **SAST** (static analysis), such as GitHub's CodeQL or Semgrep, on every pull request. OWASP is candid about the limits: tools "can automatically identify only a relatively small percentage of application security flaws" and produce "high numbers of false positives," and they're weak on authentication, access control and cryptography misuse ([OWASP: Source Code Analysis Tools](https://community.owasp.org/Source_Code_Analysis_Tools)). Tune the rules until findings are worth reading, and block only on the rules you trust.
- **DAST** (dynamic scanning), such as [ZAP](https://www.zaproxy.org/), against a preview or staging deployment on a schedule. It finds missing headers and injection points; it rarely finds broken authorization.
- **Secret scanning** with push protection, so keys don't land in history. See [Secrets Management](/docs/security/secrets-management).
- **Authorization tests** you write yourself: a test per endpoint that a user of tenant A gets a 404 for tenant B's object. No scanner knows your tenancy model; this is the test that catches what pen testers find most. See [API Security](/docs/security/api-security).

Wire these into required checks as described in [CI Pipelines](/docs/delivery/ci-pipelines). A pen test that finds what CI could have found was money spent on the wrong layer.

## References

**Specifications**

- [PCI SSC: PCI DSS v4.0.1 SAQ D for Service Providers (PDF, state treasurer's copy)](https://treasurer.nebraska.gov/tm/pci-dss/documents/PCI_DSS_v4_0_1_SAQ_D_Service_Provider_r2.pdf), the full text of requirements 11.4.1 to 11.4.4 on penetration testing methodology, frequency, tester independence and retesting
- [PCI Security Standards Council: Document Library](https://www.pcisecuritystandards.org/document_library/), the official home of the standard
- [PCI SSC: Request for Comments on PCI DSS v4.0.1](https://blog.pcisecuritystandards.org/request-for-comments-pci-data-security-standard-pci-dss-v4.0.1), the June 3 to July 20, 2026 comment period that starts work on the next version

**Reference**

- [HackerOne: Vulnerability Disclosure Program](https://docs.hackerone.com/en/articles/8368965-vulnerability-disclosure-program-vdp), the difference between a VDP and a bug bounty, and private or public programs
- [CISA: Tabletop Exercise Packages](https://www.cisa.gov/resources-tools/services/cisa-tabletop-exercise-packages), free scenarios, roles, slide decks and after-action report templates
- [NIST SP 800-84: Guide to Test, Training, and Exercise Programs for IT Plans and Capabilities](https://csrc.nist.gov/pubs/sp/800/84/final), designing, running and evaluating exercises (2006)
- [CREST](https://www.crest-approved.org/), accreditation of security testing providers
- [OWASP: Source Code Analysis Tools](https://community.owasp.org/Source_Code_Analysis_Tools), what SAST finds and its limits
- [OWASP: Application Security Verification Standard](https://asvs.owasp.org/), ASVS 5.0.0, the requirements and levels to scope a test against
- [ZAP](https://www.zaproxy.org/), an open-source web application scanner

**In practice**

- [Daniel Stenberg: The end of the curl bug bounty](https://daniel.haxx.se/blog/2026/01/26/the-end-of-the-curl-bug-bounty/), a bounty ended by AI-generated report volume, with the confirmed-vulnerability rate before and after (January 26, 2026)
- [Daniel Stenberg: curl security moves again](https://daniel.haxx.se/blog/2026/02/25/curl-security-moves-again/), reports accepted on HackerOne again from March 1, 2026, with no reward money (February 25, 2026)
- [Bugcrowd](https://www.bugcrowd.com/), bug bounty, disclosure and pen testing services
- [Intigriti](https://www.intigriti.com/), bug bounty, VDP and pen testing services with data hosted in Europe
