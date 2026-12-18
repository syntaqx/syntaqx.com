+++
title = "Cost & FinOps"
description = "Cloud cost as an engineering input: unit economics, an owner for every dollar, budgets and anomaly alerts, the few levers that matter, and free-tier cliffs."
category = "Operations"
order = 1237
tags = ["cost", "finops", "operations", "cloud"]
+++

In the cloud, every engineer is a purchasing department. A config change, a log level, a forgotten environment or a chatty service call becomes money, and the bill arrives a month later, too aggregated to show which decision caused it. Treat cost as an engineering property, like latency: design for it and measure it. The goal isn't spending less; it's spending on purpose, and noticing quickly when that changes.

## Measure Cost per Unit, Not Just in Total

A bill that went from $40,000 to $55,000 tells you nothing alone. If traffic grew 60%, that's an efficiency win; if it was flat, something is wrong. A unit cost tells them apart. Pick a unit that matches how the business earns money (per thousand API requests, per active customer per month, per payment, per document an [LLM feature](/docs/building-blocks/llm-features#cost) summarizes) and track it.

The [FinOps Foundation](https://www.finops.org/framework/capabilities/unit-economics/) frames unit economics as connecting technology spend to the value it creates; its example is cost per API call. With the number, "should we cache this?" becomes "this cuts cost per request by 30%", and a design review can ask about unit cost as it asks about latency.

## Every Dollar Has an Owner

Unowned spend never goes down: when everything is "infrastructure", every team assumes the cost is someone else's. Tag every resource with its owning team and service, enforced at creation by policy as code ([Infrastructure as Code](/docs/delivery/infrastructure-as-code)), and show each team its costs on a dashboard they see. Teams don't need chargeback to change behavior; they need the number next to their name. Drive untagged spend down: that's where waste hides.

Attribution across vendors needs a common format. [FOCUS](https://focus.finops.org/), the FinOps Open Cost and Usage Specification, is "an open specification that normalizes billing datasets across AI, cloud, SaaS, data center, and other technology vendors"; [version 1.5](https://focus.finops.org/focus-specification/) is current, and AWS, Microsoft, Google Cloud, Oracle Cloud, Snowflake and others publish FOCUS exports, each at the version it supports. My default: build cost reporting on a provider's FOCUS export where one exists, so adding a vendor is a new data source, not new mapping code.

## Budgets and Anomaly Alerts

Cost problems are usually sudden (debug logging left on, a retry loop against a paid API, a forgotten test environment), and a monthly bill finds them thirty days late.

- **Alert on anomalies daily.** Provider anomaly detection (such as [AWS Cost Anomaly Detection](https://aws.amazon.com/aws-cost-management/aws-cost-anomaly-detection/)) learns normal spend and flags departures.
- **Budgets per team or service,** alerting well before the limit, routed to the owning team, not a finance inbox.
- **Treat a large spike like an [incident](/docs/operations/incident-response):** an owner, a cause, a follow-up. A runaway loop that costs $5,000 overnight is an outage of a different kind. So is stolen credentials mining cryptocurrency or calling AI models; check regions and principals before assuming a bug ([Cloud Account Hardening](/docs/security/cloud-hardening)).

## The Levers That Actually Matter

A handful of levers account for most savings. Work them in order of size, not interest.

| Lever | Why it's big | Watch out for |
| ----- | ------------ | ------------- |
| **Rightsizing** | Most resources are provisioned for a peak that never comes | Do it from measured utilization, and keep headroom per [Load & Performance Testing](/docs/quality/load-testing) |
| **Commitments vs on-demand** | Committed-use discounts are large; AWS advertises [Savings Plans](https://aws.amazon.com/savingsplans/) at up to 72% below on-demand | Commit only to the steady baseline you're confident in; commitments are the hardest decision to undo |
| **Data transfer and egress** | Often invisible in design: cross-region or cross-zone chatter and internet egress are billed per GB | Draw where data flows in the design doc, not after the bill |
| **Storage lifecycle** | Data accumulates forever by default: logs, backups, old artifacts | Retention rules per [Data Retention & Deletion](/docs/building-blocks/data-retention); move cold data to cheaper tiers |
| **Idle environments** | Preview, staging and load-test environments running nights and weekends | Make them ephemeral or scheduled ([Environments & Configuration](/docs/operations/environments)) |

Rightsizing and idle environments are low-risk and fast. Commitments save the most but lock you in, so they come after rightsizing; committing to an oversized baseline locks in the waste. None touch the cost that never shows on the bill: the people who run the platform ([What It Costs to Own](/docs/delivery/where-to-run#what-it-costs-to-own)).

## Free Tiers and Their Cliffs

Free tiers are a real strategy for small systems, and a cliff: cross a limit and the service either stops or starts billing. Know which. Vercel's Hobby plan pauses a feature until 30 days have passed when you exceed its usage limits, and is for non-commercial personal use only ([plan docs](https://vercel.com/docs/plans/hobby)). Design for the cliff, so a free datastore that stops answering degrades a feature instead of failing it, and track usage against the limit like a budget, so the cliff is a forecast, not a surprise.

## Cost in Design Reviews

Every [design doc](/docs/development/design-docs) that adds infrastructure estimates its cost: what it runs on, at what scale, how cost grows with usage. Rough is fine; ask while the design can still change.

## The FinOps Loop

The [FinOps Foundation framework](https://www.finops.org/framework/phases/) describes three repeating phases: **Inform** (make spend visible and attributable), **Optimize** (find inefficiency) and **Operate** (make changes and habits stick). Use it as a check: dashboards nobody acts on are Inform without Operate, and one-off cleanups are Optimize without the habits that keep waste from returning.

## References

**Reference**

- [AWS Well-Architected: Cost Optimization Pillar](https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html), designing for cost as a pillar alongside reliability and performance
- [AWS Cost Anomaly Detection](https://aws.amazon.com/aws-cost-management/aws-cost-anomaly-detection/), alerting on unusual spend
- [AWS Savings Plans](https://aws.amazon.com/savingsplans/), committed-use discounts of up to 72% against on-demand
- [FOCUS](https://focus.finops.org/), the FinOps Open Cost and Usage Specification, its current version and the providers that export it
- [Vercel: Hobby plan](https://vercel.com/docs/plans/hobby), included usage, what happens when it's exceeded, and the non-commercial restriction

**In practice**

- [FinOps Foundation: What is FinOps](https://www.finops.org/introduction/what-is-finops/), the practice and its principles
- [FinOps Foundation: Phases](https://www.finops.org/framework/phases/), Inform, Optimize and Operate as an iterative loop
- [FinOps Foundation: Unit Economics](https://www.finops.org/framework/capabilities/unit-economics/), connecting spend to value with per-unit metrics
