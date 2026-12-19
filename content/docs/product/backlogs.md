+++
title = "Backlogs"
description = "One backlog for features, bugs and tech debt, sized to what the team can build, with stale items closed on a schedule and important ideas left to come back."
category = "Product Planning"
order = 105
tags = ["product", "backlog", "planning", "prioritization"]
+++

A backlog is a queue, and queues obey arithmetic. Most backlogs are far longer than the team will ever get through, which makes them an unspoken list of things you've decided not to build. Shape Up: "Backlogs are a big weight we don't need to carry", and "The growing pile gives us a feeling like we're always behind even though we're not" ([Bets, Not Backlogs](https://basecamp.com/shapeup/2.1-chapter-07)).

## The Economics

[Little's Law](https://projectproduction.org/journal/reprint-littles-law-as-viewed-on-its-50th-anniversary/): the average number of items in a system equals their arrival rate times how long each waits. So the average wait is queue length divided by throughput. It "holds under remarkably general conditions", a ticket tracker included.

A team that finishes 20 items a month with 1,000 in the backlog has a 50-month wait, if nothing new arrives. Something always arrives. Item 900 isn't "later", it's never, and everyone already knows it; the backlog just doesn't say so.

My default: **keep the backlog to about two quarters of the team's throughput.** Anything that can't plausibly start in that window comes off: not a judgment on the idea, an honest statement of what the team will build.

## One Backlog, Three Kinds of Work

Features, bugs and tech debt live in one system, typed so each can be filtered and counted, under the same hygiene rules. Separate trackers hide the trade-off between them, which is the decision planning exists to make.

They're funded differently, though:

- **Features and bugs** are prioritized against each other by whoever owns the product area. A bug is wrong behavior; [Defects & Triage](/docs/quality/defects#bugs-versus-tech-debt) covers severity, priority and the line between a bug and debt.
- **Tech debt and engineering improvements** come out of engineering's standing share of capacity ([Roadmaps & Capacity](/docs/product/roadmaps)), so they never have to outvote a feature with a sponsor.

## Stale, Then Closed

An item nobody has touched in months has been decided against. Closing it makes the decision visible.

My default: **an item untouched for 90 days gets a stale label and a comment, and closes 14 days later** unless someone gives a reason to keep it, the same rule [Defects & Triage](/docs/quality/defects#keep-the-backlog-honest) uses for bugs, applied to features and debt too. GitHub's [stale action](https://github.com/actions/stale) "Warns and then closes issues and PRs that have had no activity for a specified amount of time"; its defaults are 60 days to stale and 7 to close, and every tracker has an equivalent.

- **Exempt what's committed.** Items on the current roadmap, S1 and S2 bugs, and debt with incidents linked as its interest don't go stale: someone is already accountable for them.
- **Close with a reason.** "Not building this in the next two quarters" is an honest status. A closed item keeps its history, its links and every customer who asked for it.
- **Closing isn't deleting.** Nothing is lost; the item just stops pretending to be next.

## Important Ideas Come Back

The fear behind every thousand-item backlog is losing the one good idea. It doesn't happen. Shape Up again: "Really important ideas will come back to you", and "If you hear it once and never again, maybe it wasn't really a problem."

When something comes back, open it fresh with current evidence and link the closed item so its history and request count carry over. The new ticket describes the product as it is now, and its return is the evidence the old one lacked.

Teams can still keep their own lists without a central pile: "Support can keep a list of requests or issues that come up more often than others", and "Programmers maintain a list of bugs they'd like to fix when they have some time." None of those lists is a promise.

## Grooming Isn't Progress

"The time spent constantly reviewing, grooming and organizing old ideas prevents everyone from moving forward on the timely projects that really matter right now." Refine only the next cycle or two. Estimating item 400 is effort on something that will never start.

## Cheap Code Doesn't Make a Backlog Cheap

Coding agents can type through a backlog faster than any team, which is the danger, not the fix: code got cheaper to write, not to own. An attempt that never merges costs only compute. Every item that merges is a feature someone maintains, secures, migrates and supports from then on, and the slow pace that used to filter out half-formed ideas is gone. So each item still has to trace back to a real [problem statement](/docs/product/problem-statements) before it ships, however it was built. [Autonomous Engineering](/docs/development/autonomous-engineering#attempts-are-cheap-merges-aren-t) covers where that decision sits when agents do the building.

## References

**Reference**

- [Bets, Not Backlogs](https://basecamp.com/shapeup/2.1-chapter-07), Shape Up (Basecamp)
- [Little's Law as Viewed on Its 50th Anniversary](https://projectproduction.org/journal/reprint-littles-law-as-viewed-on-its-50th-anniversary/), John D. C. Little, Operations Research 59(3), 2011 (reprint)

**In practice**

- [actions/stale](https://github.com/actions/stale), GitHub
