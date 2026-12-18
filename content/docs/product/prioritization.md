+++
title = "Prioritization & Outcomes"
nav_title = "Prioritization"
description = "Bets with an outcome metric and guardrails, cost of delay as the conversation and scores as tiebreakers, OKRs without the usual failures, and saying no."
category = "Product"
order = 116
tags = ["product", "prioritization", "okrs", "outcomes", "planning"]
+++

Prioritization chooses which problems get the team's time, in what order, and how anyone will know the choice was right. Most teams rank features, which gets the list in order and skips the question that matters: did any of it make a problem smaller?

My default: every item that gets real capacity is a **bet** on an outcome, written down before work starts, with a metric that says whether it paid off and guardrails for what it mustn't break. Cost of delay is how the team argues about order. A score breaks ties and is never an oracle. Every bet gets reviewed after it ships.

## Outputs Versus Outcomes

An output is what the team ships: a feature, a page, an integration. An outcome is what changes because it shipped. I use Josh Seiden's definition: "An outcome is a change in human behavior that drives business results" ([Intercom podcast, 2019](https://www.intercom.com/blog/podcasts/josh-seiden-on-why-product-teams-should-focus-on-outcome-vs-output)). His deal with leadership: "We're not promising you any features. We're promising you outcomes."

A team can ship every output and move nothing. Acceptance criteria answer whether the software works ([Acceptance Criteria Are Outcomes](/docs/product/problem-statements#acceptance-criteria-are-outcomes)); the outcome metric answers whether it was worth building.

## An Outcome Metric for Every Bet

Each bet names three kinds of number before anyone builds:

- **The outcome metric.** The behavior that should change, for whom, from what baseline, by how much. "Customers rescheduling without calling support" with today's rate beside it, not "launch self-service rescheduling." It comes from the "How will we know it's better?" line of the [problem statement](/docs/product/problem-statements#what-a-problem-statement-holds).
- **A leading indicator.** Most outcomes that matter (retention, revenue, churn) lag by months. Pick a signal visible within weeks that plausibly drives the lagging one: activation of the new flow, funnel completion, repeat use in the first week. [North-Star and Guardrail Metrics](/docs/telemetry/product-analytics#north-star-and-guardrail-metrics) covers how inputs relate to the number a product steers by.
- **Guardrails.** What must not get worse while the outcome improves: support contacts, error rates, refunds, latency, another team's metric. A bet that hits its number by breaking a guardrail hasn't paid off; it moved the cost elsewhere. [Guardrail Metrics](/docs/telemetry/experimentation#guardrail-metrics) covers the standing set.

With randomizable changes and enough traffic, an experiment is the cleanest proof; [Experimentation](/docs/telemetry/experimentation) covers when that works and when the numbers say it can't. When it can't, say so in the bet and decide what before-and-after evidence will count.

## Cost of Delay

Every prioritization method answers one question: what does it cost to do this later instead of now? Don Reinertsen, as SAFe quotes *The Principles of Product Development Flow*: "If you only quantify one thing, quantify the Cost of Delay" ([SAFe: WSJF](https://framework.scaledagile.com/wsjf)). Black Swan Farming defines it as "a way of communicating the impact of time on the outcomes we hope to achieve" ([Cost of Delay](https://blackswanfarming.com/cost-of-delay/)).

It puts urgency and value in one unit. A valuable feature worth the same next quarter can wait; a smaller one tied to a contract renewal, a regulation or a seasonal peak can't. Asking "what does a month's delay cost?" turns an argument about whose request matters into one about evidence.

**CD3 and WSJF** divide cost of delay by duration, so short, valuable jobs go first. Black Swan Farming's CD3, Cost of Delay Divided by Duration, is "a prioritisation/scheduling method that maximises the value delivered in a given time period" ([CD3](https://blackswanfarming.com/cost-of-delay-divided-by-duration/)). Its worked example: three features costing $1,000, $4,000 and $5,000 a week in delay, taking 5, 1 and 2 weeks. In arrival order they cost $69,000 in total delay; by CD3 score, $27,000. SAFe's WSJF is "relative cost of delay divided by the relative job duration", with cost of delay built from "relative user and business value, time criticality, risk reduction and/or opportunity enablement" ([SAFe: WSJF](https://framework.scaledagile.com/wsjf)).

The honest limits:

- **The inputs are guesses.** $4,000 a week is an estimate, and so is "1 week." Dividing one guess by another gives a confident-looking number carrying both errors.
- **Relative scoring hides the reasoning.** WSJF's relative points let teams score without saying why something is urgent, and that argument is the valuable part.
- **It ranks what's on the list.** Nothing in the formula asks whether the problem is real; that's [discovery's](/docs/product/discovery) job.

## RICE

Intercom's RICE scores a project on Reach, Impact, Confidence and Effort ([RICE](https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers/), Sean McBride, 2018). Reach is people affected in a period; Impact is a multiplier, "Massive = 3x, High = 2x, Medium = 1x, Low = 0.5x, Minimal = 0.25x"; Confidence is "High = 100%, Medium = 80%, Low = 50%"; Effort is person-months. The first three multiply, and because "more effort is a bad thing", effort divides the result, giving "total impact per time worked."

RICE's best idea is Confidence: the team says out loud how much of the estimate is evidence. Otherwise it has every score's limits: Impact is a five-step guess, Reach rewards whatever touches the most people whether or not it matters to them, and nothing captures urgency. Intercom agrees: "RICE scores shouldn't be used as a hard and fast rule," and dependencies or customer commitments can justify a lower-scoring project first.

## Opportunity Scoring

Opportunity scoring, from Tony Ulwick's Outcome-Driven Innovation, ranks customer needs rather than solutions. Customers rate each outcome's importance and their satisfaction with today's options; Strategyn's formula is Opportunity = Importance + (Importance - Satisfaction), each being the percentage rating it "very or extremely" important or satisfied ([Quantify Your Customer's Unmet Needs](https://strategyn.com/quantify-your-customers-unmet-needs)). High scores are needs that matter and are badly served.

It's the only method here that starts from the customer's side, so it's a good input to an [opportunity solution tree](/docs/product/discovery#opportunity-solution-trees). The limits: it needs enough survey respondents to mean something, the outcome list is only as good as the interviews behind it, and [surveys have their own limits](/docs/product/discovery#surveys-and-their-limits). It tells you where the pain is, not what to build or when.

## My Default: Conversation First, Score Second

- **Cost of delay is the conversation.** For each candidate bet, someone says in a sentence or two what waiting a quarter would cost and why: lost revenue, a contract date, a growing support load, a regulation. Use a figure where one exists; otherwise state the reasoning.
- **A simple score breaks ties.** When two bets are close, a CD3-style "value over duration" or a RICE score is a fine tiebreaker. Keep the inputs visible beside the score so anyone can dispute a specific guess.
- **Never an oracle.** If the score disagrees with the people closest to the customer, that's a sign an input is wrong, not a reason to overrule them. Fix the input or write down why the score lost.
- **Same method across the portfolio.** Everything competing for the same capacity is scored the same way, so the comparison is honest.
- **Confidence is part of the bet.** A low-confidence bet with a big payoff deserves a cheap test first, not a quarter of work. [Test Assumptions, Not Whole Ideas](/docs/product/discovery#test-assumptions-not-whole-ideas) covers how.

## OKRs

OKRs, Objectives and Key Results, are a goal-setting method John Doerr's What Matters credits to Andy Grove at Intel: an Objective is "simply what is to be achieved, no more and no less", and Key Results "benchmark and monitor how we get to the Objective" ([What Matters: OKR meaning](https://www.whatmatters.com/faqs/okr-meaning-definition-example)). Google's re:Work guide adds the rules most teams skip ([Set goals with OKRs](https://rework.withgoogle.com/en/guides/set-goals-with-okrs)):

- "Key results should describe outcomes, not activities."
- "Pick just three to five objectives - more can lead to over-extended teams and a diffusion of effort," with "around three key results per objective."
- Grading runs 0.0 to 1.0, and "the expectation is to get an average of 0.6 to 0.7 across all OKRs." Hitting every one means the goals weren't ambitious enough.
- "OKRs are not synonymous with employee evaluations."

Used that way, an objective is the problem and its key results are outcome metrics, like a bet. The common failures:

- **Too many.** Ten objectives per team is a renamed to-do list. Google's own ceiling is three to five.
- **Output key results.** "Launch self-service rescheduling" is a deliverable that scores 1.0 the day it ships whether or not anyone uses it. If a key result can be completed without the outcome moving, rewrite it as the outcome.
- **Cascading.** Each layer turns the key results above into its own objectives until the bottom team gets a feature list with percentages. Marty Cagan describes each manager creating "their own organizational objectives, which are then cascaded down to their employees", and says OKRs in companies still run as feature teams "almost certainly prove a waste of time and effort" ([Team Objectives, Overview](https://www.svpg.com/team-objectives-overview/), 2020). Re:Work's alternative is "a mix of top-down and bottom-up suggestions": leadership states the objectives, teams propose the key results they can move.
- **KPIs relabeled.** A health metric the team already tracks, with no change targeted, isn't a key result. What Matters: OKRs are "measures for change, whereas KPIs are measures of health."
- **Tied to pay.** Once key results feed performance reviews, everyone sandbags, and the 0.6 to 0.7 target stops meaning anything.

My default: OKRs are optional. For a single team, a short list of bets with outcome metrics does the same job. If the company runs OKRs, each team's objectives are its top bets for the quarter, and each key result is a bet's outcome metric.

## Saying No, and the "Not Now" List

Every yes is a no to something else. Getting Real: "Each time you say yes to a feature, you're adopting a child", and "The initial response is 'not now'" ([Start With No](https://basecamp.com/gettingreal/05.3-start-with-no)). Then: "If a request for a feature keeps coming back, that's when we know it's time to take a deeper look."

My default is to make the no visible. Beside the cycle's bets, keep a short **"not now" list**: candidates that were considered and lost, each with one line on why (low cost of delay, weak evidence, someone else's problem). It does three things a silent no doesn't:

- **Stakeholders see their request was weighed,** and on what grounds, instead of learning a year later it was never touched.
- **Next cycle starts from the reasoning,** not from scratch. If the cost of delay changed (the contract got signed, complaint volume doubled), the item returns with new evidence.
- **It stays short.** The last cycle or two of decisions, not an archive. Older items close as in [Backlogs](/docs/product/backlogs#stale-then-closed) and come back if they matter. How to tell a customer no is in [Saying No](/docs/product/problem-statements#saying-no).

## Capacity Comes Off the Top

Prioritization spends feature capacity, not all capacity. Maintenance, upgrades and tech debt don't compete in the ranking, because a sponsored bet would beat them every time. They're funded first, from a fixed share engineering spends as it sees fit: [Engineering Gets a Share Off the Top](/docs/product/roadmaps#engineering-gets-a-share-off-the-top) sets it and [Tech Debt](/docs/development/tech-debt#budget-for-it-continuously) says what it buys. Bugs are the exception; they're ranked against features ([Backlogs](/docs/product/backlogs#one-backlog-three-kinds-of-work)).

Each cycle: take the engineering share off the top, hold the real committed dates (contracts, regulations), then rank bets for what's left.

## Measure After Shipping

A bet is done when someone has checked whether the outcome moved, not when it ships. My default:

- **Review date set with the bet.** When the leading indicator should show something, usually a few weeks after general availability, and again when the lagging metric should. [Release Stages](/docs/product/release-stages#ask-the-right-questions-at-each-stage) hands the question to product analytics at GA.
- **Three possible verdicts.** It worked: keep it, and stop investing unless there's more to win. Moving but not enough: iterate, as a new bet with its own outcome metric. No movement, or a broken guardrail: kill it, and remove the code rather than maintain a feature nobody uses.
- **Most bets miss.** That's normal; [Expect Small Effects](/docs/telemetry/experimentation#expect-small-effects) shows how small typical wins are even at companies that test everything. A team whose bets all succeed isn't measuring or isn't taking risks.
- **Credit the learning.** A bet that missed, was measured honestly and was killed cheaply is a good result. A feature shipped on time and never checked is the bad one.
- **Look at the portfolio, too.** Once a quarter, read the bets together: hit rate, how far off the estimates were, which kind keeps missing. That calibrates the next round of cost-of-delay guesses. [Holdouts](/docs/telemetry/experimentation#holdouts) can check that a quarter of wins added up.

## A Bet, on One Page

```markdown
# Bet: <short name>

**Problem:** <link to the problem statement; one sentence on who has it and what it costs them>

**Outcome metric:** <behavior that should change, for whom>
- Baseline: <today's value, with its source>
- Target: <value> by <date>
- Leading indicator: <earlier signal, and when it should show>

**Guardrails:** <metrics that must not get worse, with today's values>

**Cost of delay:** <what waiting a quarter costs, and why now; a figure where one exists>

**Appetite:** <how much time this deserves, not an estimate>

**Confidence:** high | medium | low, because <the evidence, or what's still a guess>
- Cheapest test if low: <assumption test before committing>

**Measured by:** <experiment, or before/after with what comparison>
**Review on:** <date>   **Verdict:** keep | iterate | kill
```

## References

**Reference**

- [Josh Seiden on why product teams should focus on outcome vs output](https://www.intercom.com/blog/podcasts/josh-seiden-on-why-product-teams-should-focus-on-outcome-vs-output), Intercom (2019): an outcome as a change in human behavior that drives business results
- [WSJF](https://framework.scaledagile.com/wsjf), SAFe: WSJF as relative cost of delay over job duration, its components, and Reinertsen's "quantify the Cost of Delay"
- [Cost of Delay](https://blackswanfarming.com/cost-of-delay/), Black Swan Farming: the definition and why time belongs in the value estimate
- [Cost of Delay Divided by Duration (CD3)](https://blackswanfarming.com/cost-of-delay-divided-by-duration/), Black Swan Farming: CD3 and the worked three-feature example
- [RICE: Simple prioritization for product managers](https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers/), Sean McBride, Intercom (2018): the four factors, their scales, and "not a hard and fast rule"
- [Quantify Your Customer's Unmet Needs](https://strategyn.com/quantify-your-customers-unmet-needs), Strategyn: the opportunity algorithm and how importance and satisfaction are measured
- [Set goals with OKRs](https://rework.withgoogle.com/en/guides/set-goals-with-okrs), Google re:Work: outcomes not activities, three to five objectives, 0.6 to 0.7 grading, not evaluations
- [What is an OKR?](https://www.whatmatters.com/faqs/okr-meaning-definition-example), What Matters: objectives and key results defined, Andy Grove's origin, OKRs versus KPIs
- [Team Objectives, Overview](https://www.svpg.com/team-objectives-overview/), Marty Cagan, SVPG (2020): cascaded objectives and why OKRs fail on feature teams

**In practice**

- [Start With No](https://basecamp.com/gettingreal/05.3-start-with-no), Getting Real (37signals): "not now" as the default, and requests that keep coming back
