+++
title = "Engineering Strategy & Planning"
nav_title = "Strategy & Planning"
description = "Engineering strategy as diagnosis, guiding policy and coherent action, kept short and current, and the plan it drives: capacity, headcount, budget, the board."
category = "Leadership"
order = 1310
tags = ["leadership", "strategy", "planning", "budget", "headcount"]
+++

Most engineering organizations have a strategy whether or not anyone wrote it down. It lives in the decisions that keep getting made the same way, and in the arguments that keep getting reopened because nobody settled them. Asked for the written version, leaders tend to produce one of two things: a vision statement ("world-class engineering, built to scale") or a roadmap with a strategy heading on it. Neither tells a team what to do when two good options conflict, which is the only moment a strategy earns its keep.

My default: a strategy of one or two pages that names the problem, the few policies chosen to deal with it, and the actions that follow, written down where every team can read it, revisited at least once a year, and used to set the annual plan. The plan (capacity, headcount, budget) is where a strategy becomes real or gets quietly abandoned, so the two are written by the same people and read together.

## What a Strategy Is

Richard Rumelt's *Good Strategy/Bad Strategy* gives the structure I use. In his 2011 McKinsey Quarterly article adapted from the book, good strategies have "a basic underlying structure", which he calls the kernel ([The perils of bad strategy](https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights/the-perils-of-bad-strategy)):

1. **A diagnosis:** "an explanation of the nature of the challenge." A good one "simplifies the often overwhelming complexity of reality by identifying certain aspects of the situation as being the critical ones."
2. **A guiding policy:** "an overall approach chosen to cope with or overcome the obstacles identified in the diagnosis."
3. **Coherent actions:** "steps that are coordinated with one another to support the accomplishment of the guiding policy."

Will Larson applies the same kernel to engineering and puts the scope plainly: "Your engineering strategy is how you approach your current challenges" ([Writing an engineering strategy](https://lethain.com/eng-strategies/), 2023). In engineering terms the three parts look like this:

| Part | Engineering example |
| --- | --- |
| Diagnosis | Lead time on the billing system is four times the rest of the product's, because every change touches a shared schema three teams edit, and the next two business priorities both need billing changes. |
| Guiding policy | Billing becomes one team's service with its own schema; other teams reach it through an API, and new billing features wait until the boundary exists. |
| Coherent actions | Move the schema behind the API over two quarters with a [strangler fig](/docs/development/tech-debt#rewrite-or-strangle); reassign two engineers to the owning team; freeze direct writes to billing tables from other services. |

The diagnosis does most of the work. Rumelt's first hallmark of bad strategy is "failure to face the problem": "if you fail to identify and analyze the obstacles, you don't have a strategy. Instead, you have a stretch goal or a budget or a list of things you wish would happen." His other three are the ones I see most in engineering documents:

- **Mistaking goals for strategy.** "Ship twice as fast" or "99.99% availability" is a goal. The strategy is the argument for how, given what's in the way.
- **Bad strategic objectives.** A long list of initiatives "is not a strategy. It is just a list of things to do." His example is a city plan with 47 strategies and 178 action items, one of which was "create a strategic plan."
- **Fluff.** "A restatement of the obvious, combined with a generous sprinkling of buzzwords." "Cloud-native, platform-first engineering excellence" commits nobody to anything.

A strategy also has to choose. Rumelt: "Strategy involves focus and, therefore, choice. And choice means setting aside some goals in favor of others." The test I apply to a draft: does it name something good the organization will not do? If every team's current plan fits inside it, it's a description, not a strategy.

## Strategy, Vision and Roadmap

Three documents get confused, and each fails when it tries to do another's job.

| | Answers | Changes | Owned by |
| --- | --- | --- | --- |
| **Vision** | Where the organization is trying to get to, in a few years | Rarely | Leadership |
| **Strategy** | What's in the way, and the approach chosen to get past it | When the diagnosis changes; reviewed at least yearly | Engineering leadership, with product |
| **Roadmap** | Which problems are being worked on now, next and later | Every cycle | Product and engineering together ([Roadmaps & Capacity](/docs/product/roadmaps)) |

A vision without a strategy is Rumelt's template trap: vision, mission, values, then "some aspirations/goals but call them strategies." A roadmap without a strategy is a queue: it says what's next but not why this and not that, so every new request reopens the order. The strategy sits between them. It's the reason the roadmap's "now" column holds what it holds, and the policy a team falls back on when something arrives mid-cycle that the roadmap never anticipated.

An engineering strategy also sits under the company's. It doesn't pick the market or the product's bets ([Prioritization & Outcomes](/docs/product/prioritization)); it diagnoses what in engineering stands between the company and those bets: delivery speed, reliability, a platform that can't carry the next product, an architecture that forces [cross-team coordination](/docs/leadership/team-structure#conway-s-law-is-a-constraint-not-a-curiosity) on every change, a cost curve that grows faster than revenue.

## Writing One Short

Larson's advice to staff engineers is the most practical I know: "To write an engineering strategy, write five design documents, and pull the similarities out" ([Write five, then synthesize](https://lethain.com/good-engineering-strategy-is-boring/), 2020). Strategy written that way starts from decisions the organization has actually made, not from a blank page, and he notes that when a discussion has been rehashed three or four times, it's time to write one. His other line I keep coming back to: "Specific statements create alignment; generic statements create the illusion of alignment."

What I hold a draft to:

- **One or two pages.** If it needs more, the diagnosis hasn't picked the critical issues yet.
- **Policies that decide real cases.** "Prefer managed services over self-hosting" is a policy a team can apply to next week's design review. "Choose the right tool for the job" isn't.
- **Reasoning shown.** Each policy says why, so a team can tell when its situation is the exception. A rule without its reason gets followed past the point it makes sense, or ignored.
- **Write down what's already true first.** Larson suggests starting by "simply documenting your existing, implicit strategies". The first draft is usually the decisions the organization already makes, written so the next person can find them.
- **Feedback on a short clock.** His process workshops the draft with a working group of three to five people, then takes organization-wide feedback over a window of "roughly a week or so." A strategy in review for a quarter is a strategy nobody is following.
- **A named owner and a review date,** the same as any decision ([A Decider and a Date](/docs/development/design-docs#a-decider-and-a-date)).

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

The "not doing" section is where most of the strategy's value is. It's the engineering version of the product [not now list](/docs/product/prioritization), and it saves every team from rediscovering that their favorite initiative lost.

## Annual and Quarterly Planning

Planning turns the strategy into commitments. Larson describes the annual financial plan as three documents: a P&L "broken down by business line and function", a budget "showing more detailed expenses by function, including vendors, contractors, and headcount", and a headcount plan "showing the specific roles in the organization, with an emphasis on the new roles to be hired" ([How to plan as an engineering executive](https://lethain.com/planning/), 2023). His advice for the year is to "operate as if the plan is fixed", and refresh roadmaps and allocations more often, quarterly or by half.

That's my default too: **money and headcount set yearly, work set each cycle.**

- **Start from capacity, not demand.** Count the engineers who will actually be working: people on the team today, plus hires that are realistically landed and onboarded (a hire made in the third quarter contributes little that year; see [Onboarding](/docs/leadership/onboarding)), minus leave, on-call, support rotations and interviewing. Plan against that number, not against headcount on the org chart.
- **Take the engineering share off the top.** Before any feature is ranked, the share for tech debt, upgrades and platform work comes out ([Engineering Gets a Share Off the Top](/docs/product/roadmaps#engineering-gets-a-share-off-the-top)); my floor is 20%. Strategy work that needs more than that share (a migration, a platform build) is planned as its own committed item, not squeezed into the share.
- **Then the real dates.** Contracts, regulations, partner launches. Those are the only dated commitments ([Commit to Problems, Not Features](/docs/product/roadmaps#commit-to-problems-not-features)).
- **Then the bets, for what's left.** Ranked on cost of delay ([Capacity Comes Off the Top](/docs/product/prioritization#capacity-comes-off-the-top)).
- **Commit to less than the total.** Plans that fill every week fail on the first incident. Leave slack inside commitments the way roadmaps leave variable scope, and say in the plan how much was left uncommitted.
- **Trace every large commitment to the strategy.** If a big item can't name the policy it serves, either the item or the strategy is wrong, and planning is when to find out which.

Quarterly (or per cycle), the plan gets the same treatment as a roadmap: what's done, what moved, what the strategy now says about the next cycle. If the company runs OKRs, the engineering objectives are the strategy's actions for that quarter ([OKRs](/docs/product/prioritization#okrs)).

## Headcount and Budget

Engineering's budget is mostly people, then infrastructure and vendors. Larson lists Finance's three standing questions for engineering: "how is actual headcount trending compared to budgeted headcount?", "how are actual vendor costs trending compared to budgeted vendor costs?", and "which engineering costs can be capitalized instead of expensed, and how do we justify that in the case of an audit?" ([Measuring an engineering organization](https://lethain.com/measuring-engineering-organizations/), 2023). A plan that can answer all three before Finance asks gets trusted with the next one.

**Headcount.** New roles in the plan trace to the strategy: which policy or action needs this person, on which team. Two habits keep the plan honest:

- **Plan against hiring capacity.** Larson suggests comparing the hiring plan with historical recruiting capacity before debating headcount that won't be filled. A plan for twenty hires from a process that has never closed more than ten produces ten hires and a year of plans built on the other ten. [Hiring](/docs/leadership/hiring) is the constraint, not the budget line.
- **Headcount isn't the cure.** He warns against planning that "treats headcount as a universal cure". An overloaded team often needs less to own, not more people ([Cognitive Load Sets the Size](/docs/leadership/team-structure#cognitive-load-sets-the-size)); new people slow a team before they speed it up.

**Infrastructure and vendors.** Cloud spend is forecast from unit cost times expected volume, not last year's bill plus a percentage ([Measure Cost per Unit](/docs/operations/cost-and-finops#measure-cost-per-unit-not-just-in-total)), with load growth from [Capacity Planning](/docs/operations/capacity-planning). Vendor spend is a line per contract with its renewal date, assuming price increases at renewal ([Renewals and Price Increases](/docs/development/build-vs-buy#renewals-and-price-increases)). Build-vs-buy decisions land in the budget in both columns: the build's yearly people cost, which never shows as an invoice, and the buy's fees, integration and exit ([Total Cost of Ownership, Both Ways](/docs/development/build-vs-buy#total-cost-of-ownership-both-ways)). A strategy policy like "buy utilities, build the pricing engine" shows up here as headcount on one side and contracts on the other.

### Opex, Capex and Software Capitalization

Finance splits engineering spend into operating expense, which hits the income statement in the year it's spent, and capital expenditure, which goes on the balance sheet and is amortized over time. Some software development cost can be capitalized, which is why Finance asks engineering which work was new capability and which was maintenance. I'm not an accountant: which costs qualify and how they're amortized is your finance team's and auditor's call. Engineering's job is the same as for revenue: [keep the facts, let finance pick the policy](/docs/money/accounting#the-product-keeps-facts-finance-picks-policy).

The US GAAP rule for internal-use software just changed. FASB's ASU 2025-06, issued September 18, 2025, removes "all references to software development project stages" from Subtopic 350-40, because entities had trouble telling stages apart "particularly in an iterative development environment (for example, agile)". Under it, an entity capitalizes software costs when both "Management has authorized and committed to funding the software project" and "It is probable that the project will be completed and the software will be used to perform the function intended", considering "whether there is significant uncertainty associated with the development activities." It's effective for annual periods beginning after December 15, 2027, and early adoption is permitted as of the start of an annual period ([FASB news release](https://www.fasb.org/news-and-meetings/in-the-news/fasb-issues-standard-that-makes-targeted-improvements-to-internal-use-software-guidance-423046)). Other reporting frameworks and tax rules treat software spend differently; ask finance which apply.

What engineering supplies, whatever the policy:

- **Work tracked by project or initiative,** at the grain the tracker already has (epics, bets, the strategy's actions), so time can be allocated without timesheets by the hour.
- **Which work is new capability and which is maintenance or bug fixing,** recorded as the work is planned, not reconstructed at year end.
- **When a project was authorized and funded,** and when it was abandoned or shipped. Under the new rule those dates matter, and the plan and the decision log already hold them ([Decision Logs](/docs/leadership/communication#decision-logs)).

## Communicating It Upward

Executives and boards read engineering through the business's lens: what engineering costs, what it makes possible, and what could go wrong. Larson's advice for those audiences is to reuse the measures you already plan and operate with, and to report engineering's contribution to the business strategy rather than its efficiency ([Measuring an engineering organization](https://lethain.com/measuring-engineering-organizations/)).

What I put in front of them:

- **The diagnosis in a paragraph,** in business terms. "Billing changes take four times longer than anything else, and the next two revenue bets both need billing" is understood in a board room; "schema coupling" isn't.
- **What engineering is doing and what it isn't.** The not-doing list is where executives learn what the plan costs them.
- **Spend against plan:** headcount and vendor costs, budgeted and actual, with the reason for any gap.
- **Progress on the actions and the signals that show whether they're working,** trends rather than targets ([Rolling Metrics Out](/docs/leadership/measuring-engineering#rolling-metrics-out)).
- **Risks with an ask.** Security, reliability, key-person dependencies, vendor concentration, each with the decision or money needed, in the same shape as a [status update](/docs/leadership/communication#status-updates-that-lead-with-the-ask).

Write it first and send it ahead; the meeting is for questions. The same document, minus anything genuinely confidential, goes to the engineering organization ([All-Hands and Transparency](/docs/leadership/communication#all-hands-and-transparency)). A strategy the engineers haven't read isn't being followed.

## Measuring Whether It's Working

Every strategy is a bet on its diagnosis. The "how we'll know" section names the evidence in advance:

- **Signals tied to the diagnosis.** If the problem was billing lead time, measure billing lead time, per service ([DORA: The Delivery System](/docs/leadership/measuring-engineering#dora-the-delivery-system)). If it was reliability, the [SLOs](/docs/operations/slos) of the services named. If it was cost, the unit cost.
- **Actions done is not the measure.** Completing every action while the signal doesn't move means the diagnosis was wrong or the policy didn't reach it. Larson suggests checking impact about two months after rollout.
- **Developer experience as a check.** A strategy that hits its delivery numbers by burning people out shows up in the [developer survey](/docs/leadership/measuring-engineering#developer-surveys) before it shows up in attrition.
- **Watch for policies people route around.** Exceptions requested every week mean the policy is wrong for the case or the reasoning wasn't explained.

## Revisiting It

Larson recommends updating a strategy at least annually, and keeping guiding policies stable: they "should persist for many months or even years." Those fit together. The yearly review rechecks the diagnosis against what happened; the policies change only when the diagnosis does.

- **Yearly, before the annual plan.** Is the diagnosis still the critical issue? Did the signals move? What does next year's plan need the strategy to say?
- **Early, when the diagnosis breaks.** A new product line, an acquisition, a funding change, a regulation, a team that doubled. Don't wait for the calendar when the facts changed.
- **Supersede, don't edit silently.** Mark what changed and why, the way decisions are superseded rather than rewritten ([Documentation First, ADRs Rarely](/docs/development/design-docs#documentation-first-adrs-rarely)). Teams that made choices under the old policy need to see that it moved.
- **Retire actions that are done.** A finished action leaves the document; a policy that has become how everyone works can move into the playbook or team docs and out of the strategy.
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
