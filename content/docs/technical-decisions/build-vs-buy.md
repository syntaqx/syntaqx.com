+++
title = "Build vs Buy & Vendors"
nav_title = "Build vs Buy"
description = "Buy what isn't your differentiator, total cost both ways, vendor evaluation and security review, exit plans, third-party risk, sprawl, open source and renewals."
category = "Technical Decisions"
order = 2603
tags = ["build-vs-buy", "vendors", "procurement", "third-party-risk", "architecture", "cost"]
aliases = ["development/build-vs-buy"]
+++

A build looks cheap because its cost hides in salaries the company pays anyway; a vendor looks expensive because its cost arrives as an invoice. Both are wrong: the build costs a team forever, not a quarter, and the vendor costs integration, review, lock-in and a price increase at every renewal. This chapter is how I decide, how I choose a vendor, and how I keep the decision reversible.

## The Default

**Buy what isn't your differentiator; build what is.** Martin Fowler splits software by whether "the _underlying business function_ is a differentiator or not". For a utility function, "you buy the package and adjust your business process to match the software". For a strategic one, using what competitors use "would cripple your ability to differentiate".

Most of a product is utility: authentication, email delivery, payments processing, tax calculation, error tracking, search infrastructure, feature flags, support ticketing, billing. Nobody picks you for a homegrown password reset. The smaller part is why the product exists: a routing algorithm, a pricing engine, a domain workflow nobody sells, the data model that fits the industry. Engineering time compounds there, and every engineer rebuilding a utility isn't there.

The default flips when:

- **No vendor fits** without bending the product, and the gap is in the part customers notice.
- **The vendor would hold your differentiator,** or the data it depends on, in a way a competitor could also buy.
- **Cost at your scale.** Per-unit pricing that's cheap at a thousand customers can exceed a team's cost at a million. That's a measured crossover that moves with prices and scale ([Measure Cost per Unit](/docs/operations/cost-and-finops#measure-cost-per-unit-not-just-in-total)).
- **Regulation or a customer contract** forbids the data leaving your systems, and no vendor deployment satisfies it.
- **It's small.** A dependency or service for what a few dozen lines would do costs more than those lines, the rule in [Adding a Dependency](/docs/development/dependencies#adding-a-dependency).

## Total Cost of Ownership, Both Ways

Most build-vs-buy arguments are decided by what nobody writes down: each path's cost over three to five years, in people as well as money.

| Cost | Build | Buy |
| --- | --- | --- |
| **Up front** | Design, implementation, migration | Evaluation, security review, contract, integration |
| **Every year** | The team that maintains it: upgrades, on-call, bugs, security fixes, compliance evidence | License or usage fees, integration upkeep, vendor management |
| **Hidden** | Features the vendor would have shipped that you never build; the expert who leaves | Renewal price increases; workarounds for missing features; outages you can't fix |
| **At the end** | Replacement, when it ages out | Exit: export, migration, parallel running |

The build's yearly cost is always underestimated. A homegrown system needs owners who keep it current, answer its pages, extend it and produce its audit evidence, and that cost doesn't fall when the build is "done". Count it as a share of named engineers' time, not zero because they're on payroll. On the buy side, integration is underestimated: connecting a vendor well (retries, webhooks, reconciliation, a boundary module) is real engineering ([Third-Party Integrations](/docs/building-blocks/integrations)), and so is leaving.

Put both columns in the decision's [design doc](/docs/technical-decisions/design-docs), with the assumptions (volumes, growth, team size) that would change the answer.

## Evaluating a Vendor

Once buying is the answer, five things decide the shortlist, roughly in order:

- **Fit.** Does it do the job without bending the product? Run a proof of concept on your hardest real case, not the vendor's demo: two or three candidates, written must-haves, a deadline.
- **API quality.** Is everything in the UI in the API? Are writes idempotent, webhooks signed and retried, the sandbox production-like, changes versioned with notice? An API covering only the happy path becomes your integration's backlog. Hold it to [API Design Principles](/docs/api-design/principles) and [Webhooks](/docs/api-design/webhooks).
- **Data export.** Can you get all your data out, including history, relationships and files, in a documented format, without a support ticket? The exit plan (below) rests on this.
- **Reliability and SLAs.** Read what the SLA promises and pays. It typically pays service credits, not damages: AWS's compute SLA credits 10%, 30% or 100% of the month's charges as uptime falls and "sets forth your sole and exclusive remedies". A credit doesn't cover lost revenue, so the real question is what your product does when the vendor is down ([Retries & Timeouts](/docs/architecture/retries-and-timeouts)). Check the vendor's status history, not just its promise.
- **Security and compliance.** The review below, proportionate to the data the vendor will hold.

Then commercial terms: price at your expected volume in two years, not today; what's metered and how overages bill; contract length; and renewal terms (end of this chapter).

### The Security Review

For a vendor holding customer or sensitive data, the review asks for documents, not promises:

- **A SOC 2 Type 2 report** (or ISO/IEC 27001 certificate with its Statement of Applicability), read, not just received. Check the period, the scope (is your product in it?), the exceptions, the carved-out subservice organizations, and the complementary user entity controls, which are your obligations ([What Auditors Test](/docs/compliance/soc-2#what-auditors-test)). A report over a year old needs a bridge letter, which is only the vendor's word.
- **A data processing agreement** if the vendor processes personal data for you, with the terms GDPR Article 28 requires, plus its **published subprocessor list** with change notifications ([Controllers, Processors and the DPA](/docs/compliance/gdpr#controllers-processors-and-the-dpa)). Its subprocessors become yours, and your customers will ask.
- **A security questionnaire** for what the report doesn't answer. Standard ones save time: the Cloud Security Alliance's CAIQ is "a set of Yes/No questions a cloud consumer and cloud auditor may wish to ask", mapped to its Cloud Controls Matrix.
- **The specifics that bite:** SSO and SCIM for staff access ([SSO & Federation](/docs/security/sso-and-federation)), data residency, encryption and key management, breach notification timelines, and support staff access to your data ([Support Access](/docs/security/support-access)).

A vendor that won't share a SOC 2 report under NDA, or can't name its subprocessors, has answered the question. Reading the report, contract terms and OAuth grants in depth is in [Vendor Security Reviews](/docs/security/vendor-security).

## Plan the Exit Before Signing

Every vendor is a future migration, and the time to make it cheap is before the contract, while you have leverage. The engineering is in [Plan the Exit Before You Enter](/docs/architecture/replacing-systems#plan-the-exit-before-you-enter): your own primary keys, one boundary per vendor, a tested export, your own copy of business-critical records. [Vendor Exports and Lock-In](/docs/architecture/replacing-systems#vendor-exports-and-lock-in) covers the credentials that don't export through ordinary APIs. Before signing, I want answers to:

- **What can we export, in what format, and how fast?** Every object, with history and files, through an API or bulk export, at no extra charge. Run the export during the proof of concept.
- **What doesn't export at all?** Card data, password hashes, signing keys, trained models, computed scores. Each needs a contractual path or a plan to regenerate it.
- **What happens at termination?** A retrieval period after the contract ends, then deletion with a certificate, and migration help at stated rates.
- **What's the switching cost besides data?** Retraining staff, rebuilding integrations, re-certifying compliance, notifying customers whose DPAs list the vendor as a subprocessor.

Regulation is starting to help for cloud services. The EU Data Act has applied since 12 September 2025, and the Commission says it will "entirely remove switching charges", including data egress charges, from 12 January 2027; until then providers may charge switching costs. It covers data processing services in the EU: a floor for some contracts, not a reason to skip the questions.

## Abstract Only Where Switching Is Realistic

An exit plan doesn't mean wrapping every vendor in a generic interface. A homegrown abstraction costs design, code and lowest-common-denominator features every day, to ease a switch that may never happen.

My default: **one boundary module per vendor, always; a vendor-neutral interface only where switching is realistic.**

- **The boundary** is a single package that talks to the vendor, maps its types and IDs to yours, and is the only code importing its SDK. It's cheap, and it makes a switch a project instead of a rewrite.
- **A neutral interface** earns its cost where you'd actually swap or run several vendors: payment processors (routing, failover, fees), email and SMS delivery, LLM providers, object storage behind an S3-compatible API. These are commodities with real alternatives and reasons to move.
- **No neutral interface** for a vendor valued for its distinctive features: a search engine's relevance tuning, a data warehouse's SQL dialect, an identity provider's policy model. Wrapping those means using none of what you bought.

Where a standard exists (OpenTelemetry for telemetry, SQL, S3's API, OIDC and SAML for identity, SCIM for provisioning), the standard is the abstraction, maintained by someone else.

## Third-Party Risk, Proportionate to Access

Not every vendor deserves the same review: a font service holds nothing, a payroll processor holds bank accounts. NIST's Cybersecurity Framework 2.0: "Suppliers are known and prioritized by criticality" (GV.SC-04), requirements are "integrated into contracts" (GV.SC-05), and plans cover "activities that occur after the conclusion of a partnership or service agreement" (GV.SC-10).

I tier vendors by the data they touch and what breaks without them:

| Tier | Data access or dependency | Review before use | Ongoing |
| --- | --- | --- | --- |
| **Critical** | Customer data, credentials, payments, or the product is down without it | SOC 2 Type 2 or equivalent, DPA, questionnaire, exit plan, named owner | Annual report review, subprocessor changes, incident drills that include it |
| **Standard** | Internal or limited personal data, or a degraded product without it | SOC 2 or questionnaire, DPA if personal data | Annual check that the use hasn't grown |
| **Low** | No sensitive data, easy to replace | Owner and purpose recorded | Renewal check |

The tier follows the use, not the vendor: an analytics tool that starts receiving customer records has moved up a tier, and someone has to notice. So every vendor has a named owner, and the inventory records what data each receives. The inventory is also the vendor management evidence a SOC 2 auditor samples ([Engineering Is the Evidence](/docs/compliance/soc-2#engineering-is-the-evidence)).

## Vendor Sprawl

Buying by default fails when every team buys its own tools: three error trackers, two feature flag services and a hundred SaaS subscriptions nobody owns. Zylo, which sells SaaS management, reports in its 2026 SaaS Management Index that the average organization holds 305 SaaS applications and "utilizes only 54% of their provisioned licenses". Beyond licenses, each tool is an integration, a security review, an offboarding step and a place customer data might leak.

The controls are boring and effective:

- **One inventory** of every vendor: owner, tier, data received, cost, contract dates and the decision record behind it.
- **A light purchase gate** (an owner, a tier, a check for an existing tool) catches the second error tracker before it's bought, not at the audit.
- **SSO for every tool** that supports it, so access ends when people leave and usage data shows idle seats.
- **Consolidate at renewal,** the one cheap moment. A duplicate tool, or one with unused seats, gets a renew, shrink or cancel decision from its owner a quarter before the date.

Consolidation is a tradeoff, not a goal. One platform doing everything adequately can be worse than two that each do their job well; the question is whether the second tool's advantage is worth its review, integration and bill.

## Open Source as a Third Option

Open source isn't "free build". Adopting an open-source system (a database, a queue, a search engine, a workflow engine) means your team owns its operation: deployment, upgrades, scaling, backups, security patches and on-call. The license costs nothing; the ownership costs a share of a team, like a build's yearly cost.

It's the right choice when:

- **The open-source option is the standard** and managed versions are thin wrappers on it, so self-hosting stays possible (Postgres, Redis-compatible stores, OpenTelemetry collectors).
- **You need to change it** or run it where vendors can't (on-premises, air-gapped, at the edge).
- **The managed price at your scale** exceeds the cost of people to run it, measured, not assumed.

My default is the **managed service of an open-source standard**: operations bought, interface portable, so another host or your own team can replace the vendor. The license is part of the decision ([Open-Source Licenses](/docs/compliance/open-source-licenses)), including whether one company controls the project and could relicense it, and so is maintenance health ([Dependencies & Upgrades](/docs/development/dependencies)).

## Renewals and Price Increases

Vendors raise prices at renewal, and most contracts auto-renew. Vertice, which sells SaaS purchasing services and tracks prices across its customers' contracts, reported early data for September 2026 showing SaaS inflation "rising to 14.3%". Whatever the exact number, a multi-year cost model at today's price is wrong.

Negotiate before signing, while you have leverage:

- **A renewal price cap:** a maximum yearly increase, or a fixed price for a multi-year term.
- **Notice periods** for price and term changes long enough to evaluate alternatives, and an auto-renewal notice window you track.
- **Volume flexibility:** the right to reduce seats or committed usage at renewal, not only add.
- **Exit terms** from the section above, in the same contract.

Afterward, keep a renewal calendar in the vendor inventory, with each owner reviewing usage, cost and alternatives a quarter before the date. A renewal reviewed in its last week is accepted at whatever price was quoted.

## Writing the Decision Down

A build-vs-buy decision is a one-way door often enough that it deserves a short [design doc](/docs/technical-decisions/design-docs): the problem, the options including "build" and "do nothing", the cost table both ways, the shortlist evaluation, the security review's outcome, the exit plan and the conditions that would reopen it (a price, a volume, a missing feature). When those arrive, the decision reopens on its own terms instead of being relitigated from scratch. Replacing the vendor later follows [Replacing Systems](/docs/architecture/replacing-systems).

## Checklist

- **Buy utilities, build differentiators,** stating the exception (fit, scale, regulation, size) when you take one.
- **Total cost of ownership both ways,** with the build's yearly people cost and the buy's integration and renewal costs.
- **Vendor evaluation on fit, API quality, export, SLAs and security,** with a proof of concept on your hardest case.
- **A security review proportionate to data:** SOC 2 report read, DPA and subprocessors for personal data, questionnaire for gaps.
- **Exit terms before signing:** export, termination, and what doesn't export.
- **One boundary module per vendor;** neutral interfaces only where switching is realistic.
- **A tiered vendor inventory** with owners, data received, costs and contract dates.
- **Managed open-source standards** as the default third option, with ownership costs counted.
- **Renewal caps, notice windows and a renewal calendar** reviewed a quarter ahead.

## References

**Reference**

- [Martin Fowler: Utility vs Strategic Dichotomy](https://martinfowler.com/bliki/UtilityVsStrategicDichotomy.html), buying utility software and building what differentiates
- [NIST: Cybersecurity Framework 2.0](https://nvlpubs.nist.gov/nistpubs/CSWP/NIST.CSWP.29.pdf), supply chain risk management outcomes GV.SC-04, GV.SC-05 and GV.SC-10
- [Cloud Security Alliance: CAIQ](https://cloudsecurityalliance.org/artifacts/star-level-1-security-questionnaire-caiq-v4), the standard cloud security questionnaire mapped to the Cloud Controls Matrix
- [European Commission: Data Act explained](https://digital-strategy.ec.europa.eu/en/policies/data-act-explained), application from 12 September 2025 and the removal of switching charges from 12 January 2027
- [AWS: Amazon Compute Service Level Agreement](https://aws.amazon.com/compute/sla/), service credit tiers and credits as the sole remedy

**In practice**

- [Zylo: SaaS license management](https://zylo.com/blog/license-management), application counts and license utilization from its 2026 SaaS Management Index
- [Vertice: SaaS inflation rate](https://www.vertice.one/insights/saas-inflation-rate), SaaS price increases tracked across purchasing data
