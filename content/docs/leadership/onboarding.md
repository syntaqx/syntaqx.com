+++
title = "Onboarding"
description = "Getting a new engineer to a merged change in week one: access ready on day one, a buddy, a written 30/60/90 plan, real starter tasks, and on-call by stages."
category = "Leadership"
order = 2702
tags = ["leadership", "onboarding", "teams", "process"]
+++

Onboarding a [hire](/docs/leadership/hiring) shows how much of a team's knowledge is written down. A new engineer stuck three days on setup isn't slow; they've found a wrong README, an undocumented dependency, or a credential only one person can issue. Treat every snag as a team bug; the next hire will hit it too.

My goal: **a merged change to production in the first week.** A typo fix through the real pipeline proves setup, access and the review and deploy path, and gives the new person something done instead of a week of reading.

## Ready Before Day One

Request accounts, laptop, repository access, chat, the on-call tool and the cloud console (with limited permissions) before the start date. A first day filing access tickets says nobody prepared. Keep the access list as a checklist in the repository; each new hire adds what was missing.

## One Command to Run It

The README should take a fresh clone to [a running system with one command](/docs/development/repositories#one-command-to-a-running-system), as [Code Ownership](/docs/technical-decisions/code-ownership) requires. If setup is ten manual steps in a wiki, the new hire's first job, with a buddy, is fixing that. It's the most valuable onboarding task there is: they're the only one who can still see what's confusing.

## A Buddy, Not Just a Manager

Pair each new engineer with a buddy: a peer, not their manager, whose explicit job for the first weeks is answering questions. New people hesitate to ask "obvious" things of a manager or busy senior engineer, and each unasked question costs an hour. Budget real time; a buddy with a full sprint won't have it.

## A Written 30/60/90 Plan

A short plan, agreed in the first week, says what success looks like at 30, 60 and 90 days:

| By | Typically |
| -- | --------- |
| 30 days | Shipping small changes independently, understands the team's systems and how work flows |
| 60 days | Owning a meaningful piece of work end to end, contributing in reviews and design discussions |
| 90 days | Working at the level they were hired for, and starting on-call |

It answers "how am I doing?", which every new hire wonders and few ask, and gives the manager something to check against.

## Real Work, Early

Starter tasks should be real: a small feature, a bug users hit, a monitoring gap, a manual step to automate. The [Google SRE book](https://sre.google/sre-book/accelerating-sre-on-call/) agrees: owning something small beats a queue of repetitive tickets, because it teaches how the pieces fit. Skip "read the codebase for two weeks"; people learn a system by changing it.

## The Docs Are the Onboarding Path

The best onboarding program is [documentation](/docs/development/documentation) good enough to answer questions unasked. This playbook is that: "how we do things here", learned by reading instead of by correction in review. The new hire, best placed to notice, fixes what's wrong or missing.

## On-Call by Stages

Nobody should take their first page alone at 3 a.m. Bring new engineers into [on-call](/docs/operations/on-call) gradually: read past [postmortems](/docs/operations/incident-response) and runbooks, shadow (receive pages, don't own them), reverse-shadow (lead while an experienced engineer watches), then join the rotation with a clear escalation path. The SRE book calls this "a milestone in a new SRE's career", and it should feel like one.

## Ask How It Went

At 30 and 90 days, ask what was confusing, missing or worth changing, then change it. The feedback is honest and cheap because they still remember not knowing.

## References

**In practice**

- [Google SRE Book: Accelerating SREs to On-Call and Beyond](https://sre.google/sre-book/accelerating-sre-on-call/), starter projects, shadowing and reverse shadowing on the way to on-call
- [Lara Hogan: Questions for our first 1:1](https://larahogan.me/blog/first-one-on-one-questions/), learning early how a new teammate likes feedback and support
