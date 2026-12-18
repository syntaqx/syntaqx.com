+++
title = "Performance Reviews"
description = "Performance reviews with no surprises: continuous feedback, evidence against the ladder, calibration that checks bias, and humane handling of underperformance."
category = "Leadership"
order = 1305
tags = ["leadership", "management", "feedback", "performance"]
+++

A performance review should be the least surprising document someone reads all year. If it contains news, the problem is the six months of [feedback](/docs/leadership/one-on-ones) that didn't happen. I write reviews as a summary of conversations we've already had, anchored on evidence and the [career ladder](/docs/leadership/career-ladders), and checked against biases that make ratings say more about the reviewer than the reviewed.

## What Reviews Are For

Reviews do three jobs: calibrated feedback, growth planning, and pay and promotion decisions. They pull against each other; once a conversation decides money, people stop listening for growth and defend their rating. They can't be fully separated, because people deserve to know how feedback connects to pay, so I separate them in time. Growth happens in 1:1s and a mid-cycle check-in where nothing is decided. The review summarizes the period and states the outcome plainly; pretending it isn't about compensation makes it feel dishonest.

## No Surprises

Nothing in a review should be news. Corrective feedback and praise go in a 1:1 when the thing happens, so the review is a summary. That's fairness as much as kindness: feedback six months late is feedback the person never could act on. An issue a manager discovers while writing the review goes into the next 1:1 as a conversation, and into the review only as context.

## Write From Evidence, Against the Ladder

Reviews written from memory cover the last six weeks and the strongest impression. I ask managers to keep a running doc per report (what they shipped, decisions, incidents handled, peer feedback, moments they grew) so the evidence is there at review time. Activity counts like commits or lines of code [aren't evidence](/docs/leadership/measuring-engineering#what-never-to-measure-per-person).

Each claim ties to the ladder and to a concrete example. "Strong technical leadership" tells the person nothing. "Led the migration design, wrote the RFC, and got three teams to agree on the cutover plan, which is what the senior level describes as influencing beyond the team" says what they did, why it mattered, and what level it's at. The ladder is the yardstick; the example lets anyone check the claim.

## Self Reviews and Peer Input

I ask for a self review first: people remember work their manager never saw, and the gap between their view of the year and the manager's is the most useful thing to discuss. Keep it short: what you did and its impact, what you learned, where you want to grow.

Peer input fills in what the manager can't see. I ask a few peers, chosen with the person, specific questions ("what should they keep doing, and what one thing would make them more effective?") instead of a rating. Their feedback goes in as evidence the manager has weighed, not anonymous quotes the person can't answer.

## Calibration and Its Pitfalls

Calibration is managers reviewing each other's ratings together, so "exceeds expectations" means the same on every team. Without it, ratings measure each manager's generosity. A large 2000 study by Scullen, Mount and Goff found the rater's idiosyncratic tendencies explained more than half the variance in performance ratings, more than twice as much as the ratee's actual performance. Calibration corrects for that.

It goes wrong in predictable ways:

- **The loudest advocate wins.** A manager who argues well gets their people rated higher. Argue only from the written evidence, and read it before anyone speaks.
- **People nobody in the room knows get rated lower.** Quiet, remote and newer engineers suffer. Their manager must bring evidence strong enough not to depend on reputation.
- **Ratings get traded.** "I'll give up one exceeds if you do." Calibration is about consistency, not a quota.
- **Visibility gets confused with impact.** The engineer presenting at the all-hands isn't automatically having more impact than the one whose service never pages.

## Recency and Halo

Two biases show up in nearly every review I've read.

**Recency bias** weights the last few weeks over the period: a rough final month after a strong five gets a review about the rough month. The fix is reading the running evidence doc top to bottom before writing.

**Halo bias** lets one strong trait color everything: a brilliant engineer gets "strong collaboration" too, because criticizing someone you admire is hard. The horns effect does the same for one weakness. Rate each ladder dimension separately, with its own evidence, before forming an overall picture.

## No Stack Ranking or Forced Distributions

A forced distribution puts a fixed percentage of each team in each rating bucket, whatever the team's performance. Stack ranking is its sharpest form: ranking everyone against each other and managing out the bottom slice.

I use neither, for practical reasons. They tell a team of strong engineers that some must be failing, so people compete with colleagues instead of collaborating, avoid strong teams where they'll rank lower, and hoard credit. Microsoft dropped stack ranking in November 2013 after years of former employees describing it as pitting colleagues against each other, and after a Vanity Fair investigation blamed it in part for the company's "lost decade."

Calibration aims for consistent ratings across teams, not a curve. If a team is full of strong performers, the ratings should say so.

## Handling Underperformance Humanely

When someone isn't meeting the bar, the review is far too late to start. The work happens early, in 1:1s:

1. **Name it clearly and specifically.** The gap, with examples, against which part of the ladder. Vague concern helps nobody.
2. **Look for the cause.** Unclear expectations, the wrong project, a skill gap, something going on outside work. Many performance problems are management problems; the honest first question is what I've done or failed to do.
3. **Agree on what good looks like, and a timeline.** Concrete outcomes, a few weeks to a couple of months, with regular check-ins and support: pairing, a mentor, a better-scoped project.
4. **Write it down.** Shared notes after every conversation, so both know where things stand.

If it improves, say so loudly. If it doesn't, the outcome shouldn't surprise either of you, and a respectful exit is more humane than a year of slow failure. I use a formal performance plan only after the conversations above, never as the first anyone hears of a problem, and never as paperwork for a decision already made.

## Write Reviews People Can Act On

A review passes if the person knows what to do next after reading it. I check every draft:

- Does every claim have an example?
- Is the most important message clear, or buried in qualifications?
- Are the growth areas specific enough to act on? "Communicate more" isn't; "write a design doc before starting work that touches another team's service" is.
- Is there one or two things to focus on, not ten?
- Would I be comfortable if the person read it over my shoulder while I wrote it?

Then I deliver it in person, give them time to read it before we discuss it, and leave the conversation open: a review starts the next period's conversation.

## References

**Reference**

- [Scullen, Mount and Goff: Understanding the Latent Structure of Job Performance Ratings](https://doi.org/10.1037/0021-9010.85.6.956), Journal of Applied Psychology (2000), where idiosyncratic rater effects accounted for 62% and 53% of rating variance against 21% and 25% for actual performance

**In practice**

- [The Verge: Microsoft Kills Stack Ranking](https://www.theverge.com/2013/11/12/5094864/microsoft-kills-stack-ranking-internal-structure), Microsoft ending its forced-ranking system in 2013 after criticism that it set colleagues against each other
