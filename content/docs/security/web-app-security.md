+++
title = "Web Application Security"
nav_title = "Web App Security"
description = "The OWASP Top 10:2025 as a map to the pages that fix each risk, ASVS 5.0 as the standard to build and test against, and the order I start in."
category = "Security"
order = 700
tags = ["security", "owasp", "asvs", "appsec", "web"]
+++

The OWASP Top 10 is what most teams reach for first when someone asks "is the app secure?", and it's the wrong tool for that question. OWASP calls it "primarily an awareness document" and "the bare minimum and just a starting point," and it "discourages any claims of full coverage of the OWASP Top 10, because it's simply untrue" ([OWASP: Establishing a Modern Application Security Program](https://top10.owasp.org/2025/0x03_2025-Establishing_a_Modern_Application_Security_Program/)). Its categories are broad risk groups, not requirements anyone can test. Use it as a map of where breaches come from, and use the [Application Security Verification Standard](#asvs-the-standard-to-verify-against) (ASVS) when you need to say what "secure" means and check it.

This page is the front door to application security: each Top 10 category, my default fix in a sentence, and the page that owns it in depth.

## The OWASP Top 10:2025

The 2025 edition ranks 12 categories from contributed data covering over 2.8 million applications, keeps eight of them, and lets a community survey promote two risks the data under-counts ([OWASP: Top 10:2025 Introduction](https://top10.owasp.org/2025/0x00_2025-Introduction/)). What changed from 2021: Server-Side Request Forgery is rolled into Broken Access Control, Security Misconfiguration rises from fifth to second, Software Supply Chain Failures widens the old Vulnerable and Outdated Components, Authentication and Logging are renamed, and Mishandling of Exceptional Conditions is new.

| ID | Name | My default | Where |
| --- | --- | --- | --- |
| A01:2025 | [Broken Access Control](https://top10.owasp.org/2025/A01_2025-Broken_Access_Control/) | Deny by default, one policy layer, every query scoped to the caller | [Authorization](/docs/security/authorization), [API Security](/docs/security/api-security) |
| A02:2025 | [Security Misconfiguration](https://top10.owasp.org/2025/A02_2025-Security_Misconfiguration/) | Hardened baselines applied from code, security headers at the edge | [Cloud Account Hardening](/docs/security/cloud-hardening), [Host & Container Hardening](/docs/security/host-and-container-hardening), [Security Headers & CSP](/docs/security/security-headers) |
| A03:2025 | [Software Supply Chain Failures](https://top10.owasp.org/2025/A03_2025-Software_Supply_Chain_Failures/) | Lockfiles, few dependencies, continuous small upgrades, locked CI | [Dependencies](/docs/development/dependencies), [Vulnerability Management](/docs/security/vulnerability-management) |
| A04:2025 | [Cryptographic Failures](https://top10.owasp.org/2025/A04_2025-Cryptographic_Failures/) | TLS everywhere with HSTS, KMS-held keys, a slow password hash from a library | [Encryption at Rest](/docs/security/encryption-at-rest), [Sensitive Data](/docs/security/sensitive-data), [Authentication & Sessions](/docs/security/authentication) |
| A05:2025 | [Injection](https://top10.owasp.org/2025/A05_2025-Injection/) | Parameterized queries, no shell strings, auto-escaping templates plus CSP | [Below](#injection) |
| A06:2025 | [Insecure Design](https://top10.owasp.org/2025/A06_2025-Insecure_Design/) | A threat model for every new service or trust boundary | [Threat Modeling](/docs/security/threat-modeling) |
| A07:2025 | [Authentication Failures](https://top10.owasp.org/2025/A07_2025-Authentication_Failures/) | Buy authentication, passkeys and MFA, server sessions, throttled logins | [Authentication & Sessions](/docs/security/authentication) |
| A08:2025 | [Software or Data Integrity Failures](https://top10.owasp.org/2025/A08_2025-Software_or_Data_Integrity_Failures/) | Signed artifacts and updates, a protected pipeline, no untrusted deserialization | [Securing Software Updates](/docs/security/software-updates), [Dependencies](/docs/development/dependencies) |
| A09:2025 | [Security Logging and Alerting Failures](https://top10.owasp.org/2025/A09_2025-Security_Logging_and_Alerting_Failures/) | Log every auth and access failure, out of the attacker's reach, with a few alerts that page | [Security Logging & Detection](/docs/security/detection), [Logs](/docs/observability/logs) |
| A10:2025 | [Mishandling of Exceptional Conditions](https://top10.owasp.org/2025/A10_2025-Mishandling_of_Exceptional_Conditions/) | Fail closed, one global error handler, roll back whole transactions | [Below](#exceptional-conditions) |

Most rows point at a page because most of these risks are prevented by ordinary conventions applied everywhere, not by security tooling. The sections below cover only what a table cell can't.

### Access Control Includes SSRF Now

A01 now carries Server-Side Request Forgery as one of its mapped weaknesses. The two share a shape: the server does something on the caller's behalf that the caller shouldn't be able to make it do. The object-level fix is in [Authorization](/docs/security/authorization); the outbound-fetch fix (allowlisted destinations, blocked private ranges, an egress proxy) is in [API Security](/docs/security/api-security), under API7.

### Supply Chain Is More Than Known CVEs

A03 ranked first in the community survey and has the highest average incidence rate in the contributed data, yet few mapped CVEs, because these failures are hard to see from the outside ([OWASP: A03:2025](https://top10.owasp.org/2025/A03_2025-Software_Supply_Chain_Failures/)). Its scope now includes developer tooling, IDE extensions, CI/CD pipelines and registries, not just the libraries in a lockfile. That overlaps A08, which is about trusting what arrives: a pipeline that pulls unverified artifacts, an auto-updater that doesn't check signatures, serialized data from a client. My split: A03 is what you choose to depend on ([Dependencies](/docs/development/dependencies)), A08 is proving that what you received is what was published ([Securing Software Updates](/docs/security/software-updates), [CI Pipelines](/docs/delivery/ci-pipelines)).

### Injection

No page here owns injection, because the fix is a library choice rather than a design: never build an interpreter's input by concatenating strings. OWASP's first prevention is "a safe API" that avoids the interpreter, such as a parameterized interface or an ORM, and it warns that escaping by hand is error-prone and fragile ([OWASP: A05:2025](https://top10.owasp.org/2025/A05_2025-Injection/)).

- **SQL and NoSQL:** parameterized queries or the ORM's query builder, always. Table and column names can't be parameterized, so a user-chosen sort field goes through an allowlist ([Filtering & Sorting](/docs/requests/filtering-and-sorting)).
- **OS commands:** call the program with an argument array, never through a shell.
- **Cross-site scripting:** a template engine or framework that escapes by default, no raw-HTML escape hatches without review, and a strict CSP so the bug that slips through can't run ([Security Headers & CSP](/docs/security/security-headers)).
- **Prompt injection** is a related class OWASP tracks separately, and unlike SQL injection it has no parameterized fix ([AI & LLM Security](/docs/security/ai-security)).

The [Query Parameterization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Query_Parameterization_Cheat_Sheet.html) has the pattern in most languages.

### Exceptional Conditions

A10 is new in 2025: failures to prevent, notice or respond well to an unusual state, such as an unhandled exception, an error caught too high in the stack, or a transaction that half-completes ([OWASP: A10:2025](https://top10.owasp.org/2025/A10_2025-Mishandling_of_Exceptional_Conditions/)). The security bug is usually the fallback path: an authorization check that returns "allow" when the policy service times out, a payment that's captured when the order write fails.

- **Fail closed.** When a check can't complete, the answer is no.
- **One global handler** that logs the detail and returns a generic error, so stack traces never reach a caller ([Error Responses](/docs/requests/error-responses), [OWASP: Error Handling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html)).
- **Roll back the whole transaction** rather than recovering part of it, and make retries safe ([Idempotency](/docs/requests/idempotency)).
- **Limits on everything** that can be exhausted: request size, rate, time, memory ([Rate Limiting](/docs/requests/rate-limiting)).

## Other OWASP Lists

The web Top 10 isn't the only one, and for some systems it isn't the right one.

- **[API Security Top 10](https://api-security.owasp.org/editions/2023/en/0x11-t10) (2023):** for anything that's mostly an API, which is most backends now. Broken object level authorization leads it. Risk by risk, with fixes: [API Security](/docs/security/api-security).
- **[Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/) (2025)** and the **[Top 10 for Agentic Applications](https://genai.owasp.org/top-10-for-agentic-applications-2026/)** (the 2026 edition, published December 2025): for anything that calls a model or lets one act. Both are in [AI & LLM Security](/docs/security/ai-security).
- **[Mobile Top 10](https://owasp.org/www-project-mobile-top-10/) (2024):** for shipped mobile apps, where the client and its storage are in the attacker's hands. The platform-side defaults (PKCE through the system browser, secure storage, App Attest and Play Integrity) are in [Mobile Apps](/docs/frontend/mobile-apps).

## ASVS: the Standard to Verify Against

The [ASVS](https://asvs.owasp.org/) is what the Top 10 isn't: a list of around 350 testable requirements in 17 chapters, from encoding and validation through authentication, authorization, cryptography, logging and error handling. Version 5.0.0 is the current stable release, published May 30, 2025. OWASP's own Top 10 guidance points teams to it for requirements, because "it's designed to be verifiable and tested" ([OWASP: Establishing a Modern Application Security Program](https://top10.owasp.org/2025/0x03_2025-Establishing_a_Modern_Application_Security_Program/)).

It has three cumulative levels ([OWASP ASVS 5.0: What is the ASVS?](https://github.com/OWASP/ASVS/blob/master/5.0/en/0x03-What-is-the-ASVS.md)):

| Level | What it is | Share of requirements |
| --- | --- | --- |
| **L1** | "The minimum requirements to consider when securing an application," first-layer defenses | About 20% |
| **L2** | "Most applications should be striving to achieve this level of security" | L1 and L2 together, about 70% |
| **L3** | For applications that need to demonstrate the highest levels of security; mostly defense in depth and hard-to-implement controls | All of them |

How I use it:

1. **Pick a level per application, not per company.** The standard says to analyze your risks and decide; an internal tool and the payments service don't need the same bar. My default is L2 for anything holding customer data or money, L1 as the floor for everything else, and L3 only where a regulator or customer expects it.
2. **Fork it.** OWASP encourages an organization-specific version that starts from L1, drops chapters that don't apply (no WebRTC, no GraphQL) and keeps the requirement IDs traceable.
3. **Make it the engineering checklist.** Design reviews and [threat models](/docs/security/threat-modeling) reference requirement IDs, and the ones that can be tested automatically become tests in CI.
4. **Make it the pen test scope.** "Verify ASVS 5.0 L2 for these services, with source access" is a scope a vendor can price and a report you can compare year to year. OWASP strongly encourages documentation or source-led (hybrid) testing, and notes that many L2 and L3 requirements need documentation, code or configuration to verify at all ([OWASP ASVS 5.0: Assessment and Certification](https://github.com/OWASP/ASVS/blob/master/5.0/en/0x04-Assessment_and_Certification.md)). That matches my white-box default in [Pen Tests, Bounties & Tabletops](/docs/security/security-testing).

OWASP doesn't certify anyone against the ASVS, so treat a vendor's "ASVS certified" badge as their claim, not OWASP's.

## Cheat Sheets and SAMM

The [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/) is the how-to reference: "a concise collection of high value information on specific application security topics," one sheet per problem (sessions, password storage, file uploads, SSRF, CSRF). When an ASVS requirement says what, the cheat sheet usually says how. I link them from the relevant pages here rather than restating them.

[OWASP SAMM](https://owaspsamm.org/model/) measures the program rather than the application: five business functions and 15 security practices to assess how an organization builds software securely. Where it fits next to the other frameworks is in [Security Programs & the CISO](/docs/security/security-program).

## My Default

1. **Fix access control first.** Scope every query to the caller and deny by default ([Authorization](/docs/security/authorization)). It's A01 and API1 for a reason.
2. **Buy authentication** and turn on passkeys and MFA ([Authentication & Sessions](/docs/security/authentication)).
3. **Lock the supply chain:** lockfiles, automated small upgrades, locked CI ([Dependencies](/docs/development/dependencies)).
4. **Ship the header baseline and a CSP** ([Security Headers & CSP](/docs/security/security-headers)).
5. **Log the security events** somewhere an attacker can't erase them ([Security Logging & Detection](/docs/security/detection)).
6. **Pick an ASVS level per application** and use it as both the checklist and the next pen test's scope.
7. **Threat model each new service** before it's built, so A06 is a design conversation and not a finding ([Threat Modeling](/docs/security/threat-modeling)).

## References

**Specifications**

- [OWASP: Top 10:2025](https://top10.owasp.org/2025/), the ten categories, their IDs and names
- [OWASP: Top 10:2025 Introduction](https://top10.owasp.org/2025/0x00_2025-Introduction/), the data and survey method and what changed from 2021
- [OWASP: ASVS](https://asvs.owasp.org/), version 5.0.0 as the stable release, published May 30, 2025
- [OWASP ASVS 5.0: What is the ASVS?](https://github.com/OWASP/ASVS/blob/master/5.0/en/0x03-What-is-the-ASVS.md), the three levels, their share of requirements, choosing a level and forking
- [OWASP ASVS 5.0: Assessment and Certification](https://github.com/OWASP/ASVS/blob/master/5.0/en/0x04-Assessment_and_Certification.md), hybrid testing over black box, and OWASP not certifying anyone
- [OWASP: API Security Top 10 (2023)](https://api-security.owasp.org/editions/2023/en/0x11-t10), the API list
- [OWASP: Top 10 for LLM Applications (2025)](https://genai.owasp.org/llm-top-10/), the LLM list
- [OWASP: Top 10 for Agentic Applications 2026](https://genai.owasp.org/top-10-for-agentic-applications-2026/), the agentic list
- [OWASP: Mobile Top 10](https://owasp.org/www-project-mobile-top-10/), the 2024 release

**Reference**

- [OWASP: Establishing a Modern Application Security Program](https://top10.owasp.org/2025/0x03_2025-Establishing_a_Modern_Application_Security_Program/), the Top 10 as an awareness document, ASVS for verifiable requirements, SAMM and the Cheat Sheets
- [OWASP: A01:2025 Broken Access Control](https://top10.owasp.org/2025/A01_2025-Broken_Access_Control/), deny by default, record ownership, SSRF as a mapped weakness
- [OWASP: A03:2025 Software Supply Chain Failures](https://top10.owasp.org/2025/A03_2025-Software_Supply_Chain_Failures/), its scope beyond libraries and its survey and incidence ranking
- [OWASP: A05:2025 Injection](https://top10.owasp.org/2025/A05_2025-Injection/), safe APIs first and the limits of escaping
- [OWASP: A10:2025 Mishandling of Exceptional Conditions](https://top10.owasp.org/2025/A10_2025-Mishandling_of_Exceptional_Conditions/), the new category and its prevention list
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/), how-to guidance per topic
- [OWASP: Query Parameterization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Query_Parameterization_Cheat_Sheet.html), parameterized queries across languages
- [OWASP: Error Handling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html), a global handler that logs detail and returns a generic error
- [OWASP SAMM: The Model](https://owaspsamm.org/model/), five business functions and 15 security practices
