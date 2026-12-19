+++
title = "Defects & Triage"
description = "A good bug report, severity and priority as separate axes, triage that keeps the backlog honest, a regression test for every fix, and escaped-defect reviews."
category = "Quality"
order = 2209
tags = ["quality", "bugs", "triage", "process"]
+++

Every system ships bugs. Healthy teams differ not in the count but in what happens next: each bug arrives with enough to act on, gets a quick decision, is fixed with a test that keeps it fixed, and teaches why it got through. A thousand untriaged tickets fails all four.

## The Bug Report

A report lets someone who wasn't there see the bug. An engineer who reproduces it in five minutes fixes it today; one who can't sends it back with a question. [Mozilla's bug writing guidelines](https://bugzilla.mozilla.org/page.cgi?id=bug-writing.html) are the long-standing reference, and the essentials fit any tracker:

- **A title that names the symptom.** "Refund button returns 500 for partially captured payments," not "Refunds broken" and not "Fix null check in RefundService." Titles find duplicates, so describe what a user sees, not a guessed cause.
- **Steps to reproduce,** numbered, from a known state, precise enough to follow on another machine. This matters most.
- **Expected and actual,** as separate lines. Many "bugs" are a disagreement about what should happen, and this shows it.
- **Environment and version:** build or commit, environment, browser or app version, OS, account or tenant (an ID, never personal data), feature flags in effect.
- **Evidence:** a screenshot or recording, the [request ID](/docs/observability/overview#request-ids) and timestamp, the log line or stack trace. One request ID beats a paragraph.
- **Frequency:** every time, sometimes (how often), or once. "3 of 10 attempts" is workable; "sometimes" isn't.

Keep guesses ("I think it's the cache") under their own heading, or the next reader treats them as fact. My default is a template in the tracker:

```markdown
## Summary
One sentence: what's wrong, from the user's side.

## Steps to reproduce
1.
2.
3.

## Expected

## Actual

## Environment
Version/commit:
Environment:
Client (browser/app version, OS):
Account/tenant ID:
Flags:

## Evidence
Request ID, timestamp, logs, screenshot or recording.

## Frequency
Always / N of M attempts / once

## Notes
Guesses, suspected cause, workarounds.
```

One bug per report. A ticket listing three problems gets one fixed and closed, and the other two vanish with it.

## Severity and Priority Are Different Axes

Severity is how bad the bug is; priority is when it gets fixed. They diverge constantly: a crash in an admin screen two people use monthly is severe and can wait; a typo in the pricing page headline is trivial and goes out today. One combined field turns every scheduling argument into an argument about how bad the bug "really" is.

**Severity is a fact about impact,** set by the triager from written criteria. My scale, close to [Mozilla's Bugzilla](https://wiki.mozilla.org/BMO/UserGuide/BugFields#bug_severity):

| Severity | Criteria | Examples |
| -------- | -------- | -------- |
| **S1** | A core flow is broken for many users with no workaround, or data is lost, exposed or wrong, or money moves incorrectly | Checkout fails, a report shows another tenant's data, a refund is applied twice |
| **S2** | A major feature is badly impaired, or a subset of users is blocked, with no reasonable workaround | Exports time out for large accounts, login fails on one browser |
| **S3** | A feature misbehaves but a workaround exists, or a non-critical feature is broken | A filter ignores one field, bulk edit fails but single edit works |
| **S4** | Cosmetic or minor, little effect on what users can do | Misaligned icon, wrong pluralization, a confusing label |

When unsure, pick the higher one; downgrading costs nothing. Anything touching money, security or personal data starts at S1 until shown otherwise.

**Priority is a business decision,** made by the area's product owner. Severity is one input, with user count, which customers, revenue at risk, contractual or regulatory commitments, and what the team would stop doing. Engineering advises on cost and risk; the product owner sets the order. Keep the scale short (now, next, later) and let backlog order carry the rest. Five priority levels end up meaning "important," "also important," and three kinds of never.

## Triage

An unexamined bug isn't in the backlog, it's in a pile. Triage turns the pile into decisions.

- **Who:** the owning team, by rotation, using [code ownership](/docs/technical-decisions/code-ownership) to reroute misfiled bugs. One person per week runs triage, with the product owner joining for priority calls. A rotation spreads knowledge of what's breaking; a permanent triager becomes the bottleneck.
- **How often:** a first look within one business day, S1s immediately (see [below](#when-a-bug-is-an-incident)). Short sessions two or three times a week clear the rest. Daily suits a busy product; weekly lets the queue rot.
- **Every bug leaves triage with one outcome:**

| Outcome | Means | Next step |
| ------- | ----- | --------- |
| **Fix now** | Severity and priority both demand it | Assigned, in the current work |
| **Schedule** | Real, worth fixing, not urgent | Severity and priority set, placed in the ordered backlog |
| **Won't fix** | Real, but cost exceeds value, or the behavior is intended | Closed with the reason written down |
| **Need info** | Can't reproduce or act on it as written | Back to the reporter with a specific question, and a clock |
| **Duplicate** | Already tracked | Closed and linked to the original, new evidence copied over |

"Won't fix" is a legitimate answer, kinder than leaving a ticket open for two years. A need-info ticket closes if the reporter doesn't answer within two weeks.

### Keep the Backlog Honest

A backlog that only grows becomes a record of guilt: nobody reads it, new reports get lost, and duplicates multiply because search returns forty near-matches.

My default: **a scheduled bug untouched for 90 days gets a stale warning, and closes 14 days later** unless someone comments with a reason to keep it. S1 and S2 bugs are exempt; they should never get that old. Closing isn't deleting: a real bug gets reported again, with fresh evidence from the current version, and the new ticket beats the stale one. GitHub's [stale action](https://github.com/actions/stale) labels and closes inactive issues on your schedule.

If open bugs rise quarter over quarter, triage schedules more than the team fixes, and "schedule" has come to mean "won't fix." [Backlogs](/docs/product/backlogs) applies the same rule to features and tech debt.

## Where Bugs Come From

Most bug reports shouldn't come from engineers noticing things. Two intake paths matter more.

- **From customers, via support.** Support reproduces and escalates with the context engineering needs, and one engineering bug links every customer ticket it affects, so all of them hear back when it ships. Tiers, criteria and response clock are in [Customer Support](/docs/operations/customer-support#escalation-to-engineering). Triage owes support the same first-look clock as anyone.
- **From production errors.** Error tracking groups exceptions by signature and opens or updates a ticket per group, with a count, first and last seen, the release that introduced it, and sample request IDs ([Errors & Profiling](/docs/observability/errors-and-profiling)). A new error group after a deploy is a bug report with better evidence than most people give. Triage treats it like any other, including "won't fix" for noise, which then gets silenced at the source.

### When a Bug Is an Incident

A bug is an [incident](/docs/operations/incident-response) when it's hurting customers now, at scale, and the response is measured in minutes, not sprints: a core flow down, data corrupted or exposed, money moving incorrectly. Most S1s are incidents, and the triager declares one rather than scheduling it. The incident gets mitigated (often a rollback or a [kill switch](/docs/delivery/feature-flags#kill-switches)); the bug then returns through triage as "fix now," with the postmortem's action items attached. When in doubt, declare; an incident closed in ten minutes costs less than a bug spreading in a queue.

## Every Fix Gets a Regression Test

A bug fixed without a test gets fixed again. Write the failing test that reproduces it first, then the fix that turns it green, in the same pull request. That proves the test catches the bug, and the reviewer sees both.

Put it **at the lowest level that catches it**, as in the [test pyramid](/docs/quality/testing#the-pyramid): a rounding error gets a unit test case, a missing constraint an integration test, and only a bug that lives in the journey an end-to-end test. Adding a slow end-to-end test per bug builds the ice-cream cone one fix at a time. Name the test for the behavior, not the ticket number, and link the ticket in the commit.

Exceptions are rare and stated in the pull request: a pure copy change, or a configuration bug a config loader test already covers.

## Escaped-Defect Review

An escaped defect is a bug a customer found before you did: a free lesson about the test strategy, worth fifteen minutes. For every S1 and S2 that reached production (and a sample of the rest), the fixing engineer adds a short note to the ticket:

- **Which layer should have caught it?** Static checks, unit, integration, contract, end to end, review, a canary, monitoring. Name one.
- **Why didn't it?** No test existed, the test asserted the wrong thing, the fixture didn't match production data, the canary metric didn't cover that path.
- **What changes?** Usually the regression test is enough. Sometimes the gap is bigger: a missing contract test between two services, an alert on a metric nobody watched.

This is blameless like a [postmortem](/docs/operations/incident-response#the-postmortem): the question is which layer had the gap, never who wrote the bug. Review the notes together monthly. One escape is a bug; the same layer named five times is a strategy problem, input for the [quality strategy](/docs/quality/strategy) and [quality metrics](/docs/quality/metrics).

## Zero Bugs or a Bug Budget

Two coherent policies, and a common incoherent one (no policy, so the backlog grows forever).

| | Zero-bug policy | Bug budget |
| --- | --- | --- |
| **Rule** | Every bug is fixed now or closed as won't fix; nothing is scheduled for later | Open bugs allowed up to a stated limit per team; above it, bugs come before features |
| **Backlog** | Effectively empty | Bounded |
| **Works when** | The product is mature, the bug rate is low, and the team can absorb fixes without wrecking plans | The product is young or changing fast, and the bug rate is too high to fix everything immediately |
| **Fails when** | Pressure to keep zero turns into closing real bugs as won't fix | The limit gets raised every time it's hit |

Both work because they force a decision on every bug instead of letting "later" mean never. My default is a budget, set per team as a count of open S1 to S3 bugs (S1s should never stay open long enough to count), reviewed with the [error budget](/docs/operations/slos#error-budget-policy) since the two tend to move together. A team that holds its count near zero for a few quarters can switch to zero-bug; that's a sign of a healthy suite, not a goal to impose first.

## Bugs Versus Tech Debt

A bug is wrong behavior. [Tech debt](/docs/technical-decisions/tech-debt) is a design that makes correct behavior expensive to change. They're funded differently: the product owner prioritizes bugs against features, while debt is paid from the team's standing capacity share.

- **A bug fix stays a bug fix.** Don't smuggle a refactor in; land the refactor first as its own change, then the fix.
- **A recurring bug is debt.** If an area produces a third bug of the same kind, the escaped-defect review says so, and the fix is a debt item with the bugs linked as its interest.
- **Annoying isn't a bug.** "This module is hard to read" isn't a defect; filing it as one inflates the count and hides real bugs.

## Bugs Versus Product Problems

Some reports describe the product doing exactly what it was built to do; the design is what's wrong. Fixing those as bugs changes intended behavior through the back door, one ticket at a time, with nobody deciding the product should change. The signs:

- **Expected disagrees with the spec, not the code.** The behavior matches what a test asserts or a doc describes, and the reporter still expected something else.
- **Many reports, different words, no errors.** Customers keep describing the same confusion, and nothing in the logs fails.
- **The fix is a choice.** Two reasonable behaviors exist, and nothing written says which is right.
- **Support has a standing workaround** it gives out every week.
- **Fixing it moves the complaint.** This report goes away and another starts.

These leave triage as a product question, routed to the product owner with the evidence. The outcome is a decision: change the design (a [problem statement](/docs/product/problem-statements), then work), or keep it and close the report as intended behavior with the reason written down. An agent working bug tickets follows the same line: a fix that would change what an existing test asserts, or has nothing to assert against, stops and goes to a person ([Autonomous Engineering](/docs/development/autonomous-engineering#bug-or-product-problem)).

## References

**Reference**

- [Mozilla: Bug Writing Guidelines](https://bugzilla.mozilla.org/page.cgi?id=bug-writing.html), the elements of a reproducible bug report
- [Mozilla BMO: Bug Fields](https://wiki.mozilla.org/BMO/UserGuide/BugFields), severity (S1 to S4) and priority defined as separate fields
- [GitHub: actions/stale](https://github.com/actions/stale), labeling and closing inactive issues on a schedule
