+++
title = "Tech Debt"
description = "Treat tech debt like a loan: know which kind you took on, track the interest you pay, budget a steady share to repay it, and modernize with strangler figs."
category = "Technical Decisions"
aliases = ["engineering/tech-debt", "development/tech-debt"]
order = 2605
tags = ["tech-debt", "process", "architecture", "planning"]
+++

Tech debt is a loan, not a moral failing: you ship sooner and pay interest later in slower changes, more incidents and harder onboarding. Taking one on purpose is often right. Not knowing you have one is the problem.

## Know Which Kind You Have

Martin Fowler's [technical debt quadrant](https://martinfowler.com/bliki/TechnicalDebtQuadrant.html) asks two questions: was it deliberate, and was it prudent?

| | Reckless | Prudent |
| --- | --- | --- |
| **Deliberate** | Skipping design because there's "no time" | Shipping now, knowing the cost, with a plan to pay it back |
| **Inadvertent** | Not knowing good design in the first place | Learning, after building it, how it should have been built |

- **Deliberate and prudent** is a business decision. Record it as a backlog item with what it'll take to pay back, so the loan has terms. If the shortcut departs from the playbook, also document why and when it gets paid back where the next engineer will look ([Decisions & Design Docs](/docs/technical-decisions/design-docs#documentation-first-adrs-rarely)); otherwise someone will mistake it for an accident.
- **Inadvertent and prudent** is inevitable: you learn the domain by building in it. Pay it down as understanding improves.
- **Reckless** debt in either row is a process problem. Fix the process (reviews, design docs, mentoring), not just the code.

## Make It Visible

Debt nobody can see doesn't get prioritized. Every known piece is a tracked item in the normal backlog, stating its interest:

- **Incidents** it caused or made worse, linked from the [postmortem](/docs/operations/incident-response).
- **Slower delivery:** "every change to billing takes three extra days because of X."
- **Risk:** an unsupported runtime, a dependency with no maintainer, a single point of failure.

Debt described as interest competes with features. Debt described as "the code is ugly" doesn't, and shouldn't.

## Budget for It Continuously

Reserve a fixed share of every team's capacity for debt and upkeep, and spend it every cycle. I start around 20%. The number matters less than its being fixed: a share renegotiated every planning meeting loses to every feature, because features have sponsors and debt doesn't.

- **Not debt sprints.** A quarterly "cleanup sprint" lets interest compound for three months, then gets cancelled when a deadline slips.
- **The team chooses** what to spend it on; they know where the interest hurts.
- **Upgrades come out of this budget,** before they become emergencies. See [Dependencies & Upgrades](/docs/development/dependencies).
- **It's engineering's share of the roadmap,** set before features are prioritized. [Roadmaps & Capacity](/docs/product/roadmaps) covers what else it pays for.

## Pay It Down Where You're Working

Code is cheapest to fix while you're changing it: the context is loaded and the reviewer is looking. Leave it a little better, landing the refactor as its own pull request before the behavior change ([one concern per PR](/docs/development/commits-and-reviews)). Improve what you touch; a rewrite of an unrelated module is its own change.

## When to Stop and Pay

Some debt can't wait for the budget:

- It's **blocking a priority:** the feature can't be built safely on the current design.
- It's **causing incidents:** the same root cause shows up in postmortems twice.
- It's a **security or support deadline:** an end-of-life runtime, a vulnerable dependency with no patch.

Then it becomes the priority, planned and staffed like any project.

## Rewrite or Strangle

Big rewrites are the riskiest way to repay debt. They stop delivery for months, rebuild years of edge cases from memory, and ship all at once. The ugliest old code is often the most valuable: each odd branch is a production bug someone fixed, and a rewrite rediscovers them one incident at a time.

Prefer the **[strangler fig](https://martinfowler.com/bliki/StranglerFigApplication.html):** build the replacement beside the old system, route one capability at a time to it, and delete old code as each piece moves. Every step ships and can be rolled back, and the work can pause without leaving anything half-done. It works at every scale, from a service to a module; [Zero-Downtime Migrations](/docs/database/zero-downtime-migrations) apply it to schemas.

## Deprecate With Dates

Removal is how debt goes away. Announce a date and the replacement, measure who still uses it and tell them directly, and delete it on the date; a deprecation without a removal date is just a comment. [Versioning & Deprecation](/docs/api-design/versioning) covers public APIs.

## References

**In practice**

- [Martin Fowler: Technical Debt](https://martinfowler.com/bliki/TechnicalDebt.html), the debt metaphor and interest payments
- [Martin Fowler: Technical Debt Quadrant](https://martinfowler.com/bliki/TechnicalDebtQuadrant.html), deliberate vs inadvertent, reckless vs prudent
- [Martin Fowler: Strangler Fig](https://martinfowler.com/bliki/StranglerFigApplication.html), incremental replacement instead of a big rewrite
