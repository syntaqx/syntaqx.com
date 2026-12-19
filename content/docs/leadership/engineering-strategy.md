+++
title = "Engineering Strategy & Planning"
nav_title = "Strategy & Planning"
description = "Engineering strategy as diagnosis, guiding policy and coherent action, kept short and current, and the plan it drives: capacity, headcount, budget, the board."
category = "Leadership"
order = 2710
tags = ["leadership", "strategy", "planning", "budget", "headcount"]
+++

Every engineering organization has a strategy, written or not, in the decisions it repeats and the arguments it keeps reopening. Asked to write it down, leaders produce a vision statement ("world-class engineering, built to scale") or a roadmap with a strategy heading. Neither tells a team what to do when two good options conflict, the only moment a strategy earns its keep.

My default: a one- or two-page strategy naming the problem, the few policies chosen to deal with it, and the actions that follow, open to every team, revisited at least yearly, and used to set the annual plan. The plan (capacity, headcount, budget) is where a strategy becomes real or is quietly abandoned, so the same people write both and they are read together.

## What a Strategy Is

I use the structure from Richard Rumelt's *Good Strategy/Bad Strategy*. Good strategies have "a basic underlying structure", which he calls the kernel ([The perils of bad strategy](https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights/the-perils-of-bad-strategy), McKinsey Quarterly, 2011):

1. **A diagnosis:** "an explanation of the nature of the challenge." A good one "simplifies the often overwhelming complexity of reality by identifying certain aspects of the situation as being the critical ones."
2. **A guiding policy:** "an overall approach chosen to cope with or overcome the obstacles identified in the diagnosis."
3. **Coherent actions:** "steps that are coordinated with one another to support the accomplishment of the guiding policy."

Will Larson applies the kernel to engineering: "Your engineering strategy is how you approach your current challenges" ([Writing an engineering strategy](https://lethain.com/eng-strategies/), 2023). In engineering terms:

| Part | Engineering example |
| --- | --- |
| Diagnosis | Billing lead time is four times the rest of the product's, because every change touches a shared schema three teams edit, and the next two business priorities both need billing changes. |
| Guiding policy | Billing becomes one team's service with its own schema; other teams use an API, and new billing features wait until the boundary exists. |
| Coherent actions | Move the schema behind the API over two quarters with a [strangler fig](/docs/technical-decisions/tech-debt#rewrite-or-strangle); reassign two engineers to the owning team; freeze direct writes to billing tables from other services. |

The diagnosis does most of the work. Rumelt's first hallmark of bad strategy is "failure to face the problem": "if you fail to identify and analyze the obstacles, you don't have a strategy. Instead, you have a stretch goal or a budget or a list of things you wish would happen." His other three are the ones I see most in engineering documents:

- **Mistaking goals for strategy.** "Ship twice as fast" or "99.99% availability" is a goal. The strategy argues how, given what's in the way.
- **Bad strategic objectives.** A long list of initiatives "is not a strategy. It is just a list of things to do." His example: a city plan with 47 strategies and 178 action items, one of them "create a strategic plan."
- **Fluff.** "A restatement of the obvious, combined with a generous sprinkling of buzzwords." "Cloud-native, platform-first engineering excellence" commits nobody to anything.

A strategy also has to choose. Rumelt: "Strategy involves focus and, therefore, choice. And choice means setting aside some goals in favor of others." My test: does the draft name something good the organization will not do? If every team's current plan fits inside it, it's a description.

## Strategy, Vision and Roadmap

Each of these fails when it does another's job.

| | Answers | Changes | Owned by |
| --- | --- | --- | --- |
| **Vision** | Where the organization is going, in a few years | Rarely | Leadership |
| **Strategy** | What's in the way, and the approach chosen to get past it | When the diagnosis changes; reviewed at least yearly | Engineering leadership, with product |
| **Roadmap** | Which problems are worked on now, next and later | Every cycle | Product and engineering together ([Roadmaps & Capacity](/docs/product/roadmaps)) |

A vision without a strategy is Rumelt's template trap: vision, mission, values, then "some aspirations/goals but call them strategies." A roadmap without a strategy is a queue: it says what's next but not why, so every new request reopens the order. The strategy explains the roadmap's "now" column and guides a team when something unplanned arrives mid-cycle.

An engineering strategy sits under the company's. It doesn't pick the market or the product's bets ([Prioritization & Outcomes](/docs/product/prioritization)); it diagnoses what in engineering blocks those bets: delivery speed, reliability, a platform that can't carry the next product, an architecture that forces [cross-team coordination](/docs/leadership/team-structure#conway-s-law-is-a-constraint-not-a-curiosity) on every change, a cost curve growing faster than revenue.

## Writing One Short

Larson's method starts from decisions already made, not a blank page: "To write an engineering strategy, write five design documents, and pull the similarities out" ([Write five, then synthesize](https://lethain.com/good-engineering-strategy-is-boring/), 2020). A discussion rehashed three or four times, he says, is due a design document. He adds: "Specific statements create alignment; generic statements create the illusion of alignment."

What I hold a draft to:

- **One or two pages.** If it needs more, the diagnosis hasn't picked the critical issues yet.
- **Policies that decide real cases.** "Prefer managed services over self-hosting" applies to next week's design review. "Choose the right tool for the job" doesn't.
- **Reasoning shown.** Each policy says why, so a team can tell when it's the exception. A rule without a reason gets followed too far, or ignored.
- **Write down what's already true first.** Larson suggests starting by "simply documenting your existing, implicit strategies".
- **Feedback on a short clock.** His process workshops the draft with three to five people, then takes organization-wide feedback over "roughly a week or so." A strategy in review for a quarter is one nobody is following.
- **A named owner and a review date,** like any decision ([A Decider and a Date](/docs/technical-decisions/design-docs#a-decider-and-a-date)).

```markdown
# Engineering strategy: <period>

Owner: <name> · Last reviewed: <date> · Next review: <date>

## Diagnosis
The one to three issues that matter most, with the evidence.
What we are deliberately not treating as critical, and why.

## Guiding policies
- <Policy>, because <reasoning>. Exceptions: <when it doesn't apply>.

## Actions
- <Action>, owner, by when. Each one traces to a policy.

## What we're not doing
Good ideas set aside this period, and the condition that would bring each back.

## How we'll know
The signals that say it's working, and the ones that say the diagnosis was wrong.
```

The "not doing" section holds most of the value: the engineering [not now list](/docs/product/prioritization), sparing teams from rediscovering that their favorite initiative lost.

## Annual and Quarterly Planning

Planning turns the strategy into commitments. Larson describes the annual financial plan as three documents: a P&L by business line and function, a budget of expenses by function (vendors, contractors, headcount), and a headcount plan of specific roles, emphasizing new hires ([How to plan as an engineering executive](https://lethain.com/planning/), 2023). He advises to "operate as if the plan is fixed" for the year and refresh roadmaps and allocations quarterly or by half.

My default too: **money and headcount set yearly, work set each cycle.**

- **Start from capacity, not demand.** Count engineers who will be working: today's team, plus hires realistically landed and onboarded (a third-quarter hire adds little that year; see [Onboarding](/docs/leadership/onboarding)), minus leave, on-call, support rotations and interviewing. Not org-chart headcount.
- **Take the engineering share off the top.** Before any feature is ranked, the share for tech debt, upgrades and platform work comes out ([Engineering Gets a Share Off the Top](/docs/product/roadmaps#engineering-gets-a-share-off-the-top)); my floor is 20%. Strategy work that needs more (a migration, a platform build) is its own committed item, not squeezed into the share.
- **Then the real dates.** Contracts, regulations, partner launches: the only dated commitments ([Commit to Problems, Not Features](/docs/product/roadmaps#commit-to-problems-not-features)).
- **Then the bets, for what's left.** Ranked on cost of delay ([Capacity Comes Off the Top](/docs/product/prioritization#capacity-comes-off-the-top)).
- **Commit to less than the total.** Plans that fill every week fail on the first incident. Leave slack, as roadmaps leave variable scope, and state how much.
- **Trace every large commitment to the strategy.** If a big item can't name the policy it serves, the item or the strategy is wrong, and planning is when to find out which.

Each quarter (or cycle), review the plan like a roadmap: what's done, what moved, what the strategy says next. If the company runs OKRs, engineering's objectives are the strategy's actions for that quarter ([OKRs](/docs/product/prioritization#okrs)).

## Headcount and Budget

Engineering's budget is mostly people, then infrastructure and vendors. Larson lists Finance's three standing questions: actual versus budgeted headcount, actual versus budgeted vendor costs, and which engineering costs can be capitalized instead of expensed, and how to justify that in an audit ([Measuring an engineering organization](https://lethain.com/measuring-engineering-organizations/), 2023). A plan that answers all three before Finance asks gets trusted with the next one.

**Headcount.** Each new role traces to the strategy: which policy or action needs this person, on which team. Two habits keep the plan honest:

- **Plan against hiring capacity.** Larson suggests checking the hiring plan against historical recruiting capacity before debating headcount that won't be filled. Plan twenty hires from a process that has never closed more than ten, and you get ten hires and a year of plans built on the other ten. [Hiring](/docs/leadership/hiring) is the constraint, not the budget line.
- **Headcount isn't the cure.** He warns against planning that "treats headcount as a universal cure". An overloaded team often needs less to own, not more people ([Cognitive Load Sets the Size](/docs/leadership/team-structure#cognitive-load-sets-the-size)); new people slow a team before they speed it up.

**Infrastructure and vendors.** Forecast cloud spend from unit cost times expected volume, not last year's bill plus a percentage ([Measure Cost per Unit](/docs/operations/cost-and-finops#measure-cost-per-unit-not-just-in-total)), with load growth from [Capacity Planning](/docs/operations/capacity-planning). Vendor spend is a line per contract with its renewal date, assuming price increases at renewal ([Renewals and Price Increases](/docs/technical-decisions/build-vs-buy#renewals-and-price-increases)).

Build-vs-buy appears in both columns: the build's yearly people cost, which is never invoiced, and the buy's fees, integration and exit ([Total Cost of Ownership, Both Ways](/docs/technical-decisions/build-vs-buy#total-cost-of-ownership-both-ways)). A policy like "buy utilities, build the pricing engine" shows up as headcount on one side and contracts on the other.

### Opex, Capex and Software Capitalization

Finance splits spend into operating expense, hitting the income statement in the year spent, and capital expenditure, amortized from the balance sheet. Some software development cost can be capitalized, so Finance asks which work was new capability and which maintenance. I'm not an accountant: which costs qualify and how they're amortized is your finance team's and auditor's call. Engineering's job is the same as for revenue: [keep the facts, let finance pick the policy](/docs/money/accounting#the-product-keeps-facts-finance-picks-policy).

The US GAAP rule for internal-use software just changed. FASB's ASU 2025-06, issued September 18, 2025, removes "all references to software development project stages" from Subtopic 350-40, because entities struggled to tell stages apart "particularly in an iterative development environment (for example, agile)". An entity now capitalizes software costs when both of these hold:

- "Management has authorized and committed to funding the software project"
- "It is probable that the project will be completed and the software will be used to perform the function intended", considering "whether there is significant uncertainty associated with the development activities."

The standard is effective for annual periods beginning after December 15, 2027, with early adoption permitted as of the start of an annual period ([FASB news release](https://www.fasb.org/news-and-meetings/in-the-news/fasb-issues-standard-that-makes-targeted-improvements-to-internal-use-software-guidance-423046)). Other reporting frameworks and tax rules differ; ask finance which apply.

What engineering supplies, whatever the policy:

- **Work tracked by project or initiative,** at the grain the tracker already has (epics, bets, the strategy's actions), so time can be allocated without hourly timesheets.
- **Which work is new capability and which is maintenance or bug fixing,** recorded at planning, not reconstructed at year end.
- **When a project was authorized and funded,** and when it was abandoned or shipped. Those dates matter under the new rule, and the plan and decision log already hold them ([Decision Logs](/docs/leadership/communication#decision-logs)).

## Communicating It Upward

Executives and boards read engineering through the business: cost, what it enables, what could go wrong. Larson advises reusing the measures you plan and operate with, and reporting contribution to the business strategy rather than efficiency ([Measuring an engineering organization](https://lethain.com/measuring-engineering-organizations/)).

What I put in front of them:

- **The diagnosis in a paragraph,** in business terms. "Billing changes take four times longer than anything else, and the next two revenue bets both need billing" lands in a board room; "schema coupling" doesn't.
- **What engineering is doing and what it isn't.** The not-doing list shows executives what the plan costs them.
- **Spend against plan:** headcount and vendor costs, budgeted and actual, with the reason for any gap.
- **Progress on the actions and the signals that show whether they're working,** trends rather than targets ([Rolling Metrics Out](/docs/leadership/measuring-engineering#rolling-metrics-out)).
- **Risks with an ask.** Security, reliability, key-person dependencies, vendor concentration, each with the decision or money needed, shaped like a [status update](/docs/leadership/communication#status-updates-that-lead-with-the-ask).

Write it first and send it ahead; the meeting is for questions. The same document, minus anything confidential, goes to the engineering organization ([All-Hands and Transparency](/docs/leadership/communication#all-hands-and-transparency)). A strategy the engineers haven't read isn't being followed.

## Measuring Whether It's Working

Every strategy is a bet on its diagnosis. The "how we'll know" section names the evidence in advance:

- **Signals tied to the diagnosis.** If the problem was billing lead time, measure billing lead time, per service ([DORA: The Delivery System](/docs/leadership/measuring-engineering#dora-the-delivery-system)). If reliability, the named services' [SLOs](/docs/operations/slos). If cost, the unit cost.
- **Actions done is not the measure.** All actions done and the signal unmoved means the diagnosis was wrong or the policy missed it. Larson suggests checking impact about two months after rollout.
- **Developer experience as a check.** A strategy that hits delivery numbers by burning people out shows up in the [developer survey](/docs/leadership/measuring-engineering#developer-surveys) before attrition.
- **Watch for policies people route around.** Weekly exception requests mean the policy is wrong for the case or its reasoning wasn't explained.

## Revisiting It

Larson recommends updating a strategy at least annually while keeping guiding policies stable: they "should persist for many months or even years." The yearly review rechecks the diagnosis; policies change only when it does.

- **Yearly, before the annual plan.** Is the diagnosis still the critical issue? Did the signals move? What does next year's plan need the strategy to say?
- **Early, when the diagnosis breaks:** a new product line, an acquisition, a funding change, a regulation, a team that doubled.
- **Supersede, don't edit silently.** Mark what changed and why, the way decisions are superseded rather than rewritten ([Documentation First, ADRs Rarely](/docs/technical-decisions/design-docs#documentation-first-adrs-rarely)). Teams that chose under the old policy need to see it moved.
- **Retire actions that are done.** A finished action leaves the document; a policy that has become how everyone works can move into the playbook or team docs.
- **Change it once, then hold still.** A strategy rewritten every quarter is the planning version of serial reorgs ([When and How to Reorganize](/docs/leadership/team-structure#when-and-how-to-reorganize)).

## Checklist

- **A written strategy with a diagnosis, guiding policies and coherent actions,** one or two pages, with an owner and a review date.
- **A diagnosis that names the critical issues** and the evidence, not goals or a list of initiatives.
- **Policies specific enough to decide a real design review,** each with its reasoning and exceptions.
- **A "not doing" list** of good ideas set aside, with what would bring each back.
- **Vision, strategy and roadmap kept separate,** with the roadmap's "now" traceable to the strategy.
- **Annual plan for money and headcount, cycle plans for work,** starting from realistic capacity.
- **The engineering share off the top** before features are ranked, with large strategic work committed separately.
- **Headcount traced to the strategy and planned against hiring capacity.**
- **Infrastructure and vendor spend forecast** from unit cost and contract renewals, build-vs-buy costs in both columns.
- **Capitalization facts recorded as work is planned,** with policy left to finance under the current standard.
- **A written update upward** with the diagnosis, spend against plan, progress signals and risks with asks, shared with engineering too.
- **Signals chosen in advance,** checked a couple of months after rollout and at the yearly review.
- **Reviewed yearly before planning, or sooner when the diagnosis breaks;** superseded visibly, not edited silently.

## References

**Reference**

- [The perils of bad strategy](https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights/the-perils-of-bad-strategy), Richard Rumelt, McKinsey Quarterly (2011), adapted from *Good Strategy/Bad Strategy*: the four hallmarks of bad strategy and the kernel of diagnosis, guiding policy and coherent actions
- [FASB Issues Standard That Makes Targeted Improvements to Internal-Use Software Guidance](https://www.fasb.org/news-and-meetings/in-the-news/fasb-issues-standard-that-makes-targeted-improvements-to-internal-use-software-guidance-423046), FASB (2025): ASU 2025-06, removal of project stages, the capitalization threshold and effective dates

**In practice**

- [Writing an engineering strategy](https://lethain.com/eng-strategies/), Will Larson (2023): Rumelt's kernel applied to engineering, the writing process, feedback windows, and review cadence
- [Write five, then synthesize: good engineering strategy is boring](https://lethain.com/good-engineering-strategy-is-boring/), Will Larson (2020): strategy from design documents, and specific statements over generic ones
- [How to plan as an engineering executive](https://lethain.com/planning/), Will Larson (2023): the P&L, budget and headcount plan, a fixed annual plan, and headcount as a false cure
- [Measuring an engineering organization](https://lethain.com/measuring-engineering-organizations/), Will Larson (2023): Finance's questions on headcount, vendors and capitalization, and what to report to executives and the board
