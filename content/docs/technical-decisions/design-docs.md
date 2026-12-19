+++
title = "Decisions & Design Docs"
description = "How much process a decision deserves, a named decider and a date, disagree and commit, design docs, and why good documentation beats a formal ADR."
category = "Technical Decisions"
order = 2601
tags = ["process", "architecture", "adr", "documentation", "decisions", "leadership"]
aliases = ["engineering/design-docs", "engineering", "design-docs", "leadership/technical-decisions", "development/design-docs"]
+++

Teams rarely fail by making bad technical decisions. They fail by making them slowly, implicitly, or twice. A choice nobody owns gets relitigated in every meeting; a choice nobody wrote down gets reversed by the next person who didn't know why. Code shows what a system does, rarely why. So: decide at the right weight, by a named person, and write the decision down where the next engineer will find it.

## Match the Process to the Door

The key question about any decision is how expensive it is to undo. Jeff Bezos's [2015 shareholder letter](https://www.sec.gov/Archives/edgar/data/1018724/000119312516530910/d168744dex991.htm) names two kinds: "one-way doors", consequential and irreversible or nearly so, and "two-way doors", which are changeable and reversible. Organizations get this backwards in both directions: heavyweight review for choices they could undo next week, and casual calls on the truly irreversible ones because "we decide things fast here".

| Door | Examples | Who decides | Process |
| ---- | -------- | ----------- | ------- |
| Two-way | A library inside one service, an internal API shape | The person or team doing the work | Decide, note it in the PR |
| Somewhat sticky | A public API contract, a service boundary, a shared data model | The owning team, consulting those affected | A short design doc |
| One-way | A primary datastore, a vendor you'll be locked into, a security model | A named senior decider, after real review | Design doc, explicit alternatives, sign-off |

Requiring approval for two-way doors doesn't improve them; it teaches people to stop deciding and makes senior engineers a bottleneck on choices they know least about. The trap is misclassifying: "we can always migrate later" is said of many databases still in production a decade on. Ask what reversing would cost in a year, with the data and integrations that will exist by then.

## A Decider and a Date

The commonest failure isn't the wrong answer but no answer: a three-week thread, a doc with forty comments and no conclusion, while the team waits or builds on assumptions that may not survive. Before a discussion starts, settle two things:

- **Who decides.** One named person, not "the team"; everyone else informs. A group can't be accountable, and accountability makes a decision stick.
- **By when.** A date, set by what waiting costs; usually someone is blocked. The outcome goes in a [decision log](/docs/leadership/communication#decision-logs).

Bezos's [2016 letter](https://www.aboutamazon.com/news/company-news/2016-letter-to-shareholders) argues most decisions should be made with "somewhere around 70% of the information you wish you had". Waiting for 90% is usually slower than being wrong and correcting, especially on a two-way door.

## Consent, Then Commit

Consensus asks whether everyone agrees this is the best option; on any interesting question, they don't. Teams that require it stall or settle on a compromise nobody believes in. [Consent](https://patterns.sociocracy30.org/consent-decision-making.html) asks whether it's "good enough for now and safe enough to try": an objection must show a risk worth avoiding or a concrete improvement, not a preference. That's my bar for most team decisions.

Once decided, everyone executes it as their own, including those who argued against it. That's "disagree and commit", from the same 2016 letter. It only works if the disagreement was heard, so record the dissent in the doc with its reasoning, and if the commitment is real: no half-hearted execution, no "I told you so", no quietly building the other option. New information comes back as new information, not the old argument again. It applies to leaders too; some of the most useful things I say to a team are "I'd have done it differently, it's your call, and I'm in."

## When to Write a Design Doc

A design doc works a decision out while changing it is cheap: moving a box on a diagram costs minutes, moving it after three months of code costs a migration. It's overhead, so it must buy something. It does when:

- **More than one team, or more than a couple of weeks of work.** Two teams with two mental models build two halves that don't meet.
- **It changes a public API, a data model, or how money moves.** These outlive the code that introduces them.
- **It's a one-way door:** a new datastore, a vendor, a migration.
- **Reasonable engineers would disagree.** Have the argument once, in writing, not in every code review that follows.

If a prototype can answer the question in a day, build it. A doc speculating about something you could have measured is the worst of both.

## What Goes in One

Most good design docs fit in 2 to 6 pages; a doc nobody finishes reviews nothing.

```markdown
# Title

Author, reviewers, status (draft, in review, accepted, superseded), date.

## Context
What problem, for whom, and why now. Link the data.

## Goals and Non-Goals
What this must achieve. What it explicitly won't.

## Proposal
The design. Diagrams, API shapes, data model, the flow of a request.

## Alternatives Considered
Each real option, and why it lost. "Do nothing" is always one.

## Risks and Mitigations
Failure modes, security, migration, cost.

## Rollout
Phases, feature flags, how we know it's working, how we roll back.

## Open Questions
What's undecided, and who decides it.
```

**Non-Goals** stop scope creep early. **Alternatives Considered** makes it a decision instead of a description: if the author can't name a credible alternative and why it lost, reviewers can't tell whether the obvious option was weighed or missed.

Review async first (comments scale, leave a record and give quieter people a voice); meet only for disagreements comments can't settle. Name the approvers, usually the owners of the systems it touches, and set a review deadline. When it ships, mark it implemented and note where reality diverged; a doc confidently wrong about the shipped system is worse than none.

## Documentation First, ADRs Rarely

Good [documentation](/docs/development/documentation) carries almost every decision: the README, the architecture doc, the design doc that settled it, the pull request that made the change, a comment at code that looks wrong. An architecture decision record is the formal version, one decision per numbered page in [Michael Nygard's format](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions), and the formality rarely pays: records pile up, restate the docs, and drift.

My default is none. One earns its place only when the docs have no natural home for the decision (it cuts across many services or repositories), it's expensive to reverse, and someone would otherwise undo it. A choice the playbook already makes never needs one; the playbook is the explanation. A record that qualifies fits on a page, lives with the code, is reviewed in the same pull request as the change, and is superseded rather than rewritten.

## References

**In practice**

- [Amazon: 2015 Letter to Shareholders](https://www.sec.gov/Archives/edgar/data/1018724/000119312516530910/d168744dex991.htm), one-way and two-way door decisions
- [Amazon: 2016 Letter to Shareholders](https://www.aboutamazon.com/news/company-news/2016-letter-to-shareholders), deciding with about 70% of the information and "disagree and commit"
- [Sociocracy 3.0: Consent Decision Making](https://patterns.sociocracy30.org/consent-decision-making.html), consent as "good enough for now, safe enough to try"
- [Michael Nygard: Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions), the original ADR format
- [Malte Ubl: Design Docs at Google](https://www.industrialempathy.com/posts/design-docs-at-google/), what goes in a design doc and when to skip one
