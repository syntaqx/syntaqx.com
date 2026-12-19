+++
title = "Analyzing Product Data"
description = "What product analytics answers and how: funnels, cohorts and retention curves, active users and stickiness, segments, attribution, north stars and pitfalls."
category = "Product Analytics"
order = 1254
tags = ["analytics", "metrics", "retention", "funnels", "cohorts", "telemetry"]
aliases = ["telemetry/product-analytics"]
+++

Product analytics turns a product's events into answers: how many came, how far they got, whether they came back, and which of them did better. It sits between [collecting events](/docs/product-analytics/collection) and deciding what to build. The charts are easy; the failure is two teams reading the "same" retention chart built on two different definitions. The examples span a SaaS app, a store, a game, a field service platform and a banking app: the same five questions with different nouns.

## The Questions It Answers

Almost every product analytics question is one of these:

- **How many?** Active users per day, week and month, and the trend. The headline, and the least informative number on the page.
- **How far?** Of the people who started a flow (signup, checkout, onboarding, booking a visit, opening an account), what share finished each step. That is a funnel.
- **Did they come back?** Of the people who started in a given week, what share was still active a week, a month, a quarter later. That is retention, measured on cohorts.
- **Who?** Which segments (plan, platform, country, acquisition channel, device class) behave differently on any of the above.
- **Why?** Which change, campaign or feature caused a difference. Analytics only suggests an answer; proving it takes a controlled experiment ([Experimentation & A/B Testing](/docs/product-analytics/experimentation)), and understanding it takes [talking to users](/docs/product/discovery).

Keeping the last one separate is the field's most useful discipline. Users of feature X retaining better than those who never touched it is correlation: the users who found X were probably more engaged to begin with.

## Active Users and Stickiness

DAU, WAU and MAU count distinct users active on a day, in a 7-day window and in a 30-day window. The hard part is defining active, and vendors disagree. Google Analytics 4 separates **total users**, "the number of unique users who triggered any event," from **active users**, "the number of unique users who engaged with your site or app," where an engaged session "lasted 10 seconds or longer, or had 1 or more conversion events or 2 or more page or screen views." One property reports two user counts for the same day, by design.

My rule: **active means performed a value event, from a named list in the definition.** For a project tool, created or edited a task; for a store, viewed a product or added to a cart; for a game, started a match; for a field service customer portal, booked, rescheduled or paid; for a bank, checked a balance or moved money. App opens, background refreshes, push-notification taps that bounce, and failed logins are excluded: each can rise while nobody gets value.

**Stickiness** is DAU divided by MAU: the share of the month's users who show up on a typical day. A messaging app may run high; a tax app is low by nature, and that's fine. A wave of new users inflates DAU and MAU together and can hide churn, so read stickiness next to the share of actives who are new. Analytics tools use the same name for a different, more useful chart: a distribution of days active, which shows whether there's a core of daily users or a long tail of occasional ones. Amplitude's Stickiness chart shows "how often users fire specific events over a given time period," and PostHog's shows "how many times users perform an event within a specific time period," not the ratio.

Name the **unit** in every definition: person, account, device, workspace or household. One person on a phone and a laptop is two devices and one account. A B2B product usually wants both "active users" and "active accounts," and never divides one by the other by accident. For merging identities across devices and logins, see [Matching & Merging](/docs/building-blocks/record-linkage).

## Funnels

A funnel is an ordered list of steps and the share of entrants who reach each one. Tool settings change its numbers; Mixpanel's documentation lists them:

- **Conversion window.** "By default, all customers have 7 days to complete a funnel from the timestamp they perform the Step 1 event." A B2B trial that converts in 21 days looks broken in a 7-day funnel.
- **Order.** "Specific Order Funnels require the user to complete each of the funnel steps in the order laid out," while in "Any Order Funnels, users can complete unanchored funnel steps in any particular sequence and still convert."
- **Uniques or totals.** Uniques count a user's first step 1 in the period; totals let them re-enter after converting or timing out. Browsing ten products and buying once is one entry or ten.
- **Holding a property constant.** "Holding a property constant in a funnel requires that a user retain the same value for a given event property for each step to convert." Without it, a shopper who views product A and buys product B converts.
- **Exclusion steps** "operate as a 'did not do' filter," so a user who contacted support between steps can be counted as a drop-off.

![A funnel sheet: four bars for one weekly cohort of 10,000 entrants narrowing to 4,000 who started, 1,600 who completed the key action and 400 who paid, with step conversion dimensions between bars and an overall conversion of 4 percent highlighted, plus a variable table.](/diagrams/tm-product-analytics-funnel.svg "A funnel is a chain of step rates whose product is the overall rate; the step with the biggest loss is where to look first (illustrative values).")

Read the step rates, not only the overall rate (their product): the steepest drop is where to look. Then segment. A checkout funnel converting 4% overall may convert 6% on desktop and 2% on mobile, a different problem from 4% everywhere.

## Cohorts and Retention Curves

A **cohort** is a group of users who share a starting point: signed up in the week of 6 April, first played on a launch day, first booked in March. Retention follows each cohort over time, so a good month of acquisition doesn't hide a bad product.

There are two common definitions, named differently by each tool:

| Question | Amplitude | Mixpanel | Counts as retained on day N |
| --- | --- | --- | --- |
| Were they active on that exact day? | Return On (formerly N-Day) | On | Returned on day N itself |
| Have they come back since? | Return On or After (formerly Unbounded) | On or After | Returned on day N or any later day |

Exact-day retention is the conservative headline, and it punishes products used every few days: a weekly grocery app has low day-7 exact retention and fine weekly retention. Match the bucket to the product's natural cadence (daily for a game or messaging, weekly for a project tool, monthly for a bill-pay app, per service interval for a quarterly maintenance plan), and name the variant. Amplitude's Return On (Custom) lets you define your own brackets (day 0, days 1 to 3, days 4 to 6) for this reason.

A retention curve plots one cohort's retention against time since start. Its shape matters more than any point:

- **A curve that flattens** means some users found lasting value: a retained core that growth adds to.
- **A curve that keeps falling toward zero** means every cohort eventually leaves, and growth is a treadmill.
- **Cohorts that shift up over time** (later curves above earlier ones) are the strongest evidence, short of an experiment, that product changes are working.

Cohort tables put cohorts in rows and periods in columns. A bad release appears as a diagonal: every cohort drops in the same calendar week. A better onboarding appears as a step up in the early columns for every cohort after the change.

Cohorts can also be **behavioral**: users who did X in their first week versus those who didn't. These produce the "users of X retain better" charts, the most misread in analytics. Use them to pick hypotheses, then test them.

## Segmentation

Every number above should break down by the dimensions that change behavior: platform, plan, country, acquisition channel, device class, account size, cohort. Three rules:

- **Segment by attributes fixed at the start,** such as signup channel or first platform, when comparing retention. A property that changes with use (current plan) mixes cause and effect: users who stayed are the ones who upgraded.
- **Watch the sample size per segment.** Twenty segments of a small product produce one that looks remarkable by chance.
- **Check the mix before the rates.** When the overall number moves, check whether the segment mix moved first (see Simpson's paradox below).

## Attribution Basics

Attribution assigns credit for a conversion to the touchpoints before it: an ad, an email, a search, a referral. Single-touch models give all credit to one touch (first or last); multi-touch models split it. The industry has moved toward last click and data-driven models: Google Analytics 4 now offers "Data-driven attribution," "Paid and organic last click," and "Google paid channels last click," and its first click, linear, time decay and position-based models are "no longer available as of November 2023."

What I keep in mind:

- **It's a model, not a measurement.** Two models give two answers from the same data, and the vendor whose channel is measured often provides the model.
- **Record the raw touches** (timestamps, campaign parameters) on your own side, so the model can change without losing history.
- **Self-reported attribution** ("How did you hear about us?") catches word of mouth and offline channels (a door hanger for a lawn care business, a streamer for a game) that click tracking never sees.
- **Incrementality needs an experiment:** a holdout region or audience that doesn't see the campaign. Attribution says who touched what; only a holdout says what would have happened anyway.

## North-Star and Guardrail Metrics

A **north-star metric** is the one number a product team steers by. Amplitude, which popularized the framework, calls it "the key measure of success for your company's product team": built from product actions that deliver customer value, legible as strategy, and a leading indicator rather than a lagging one like monthly revenue. Its **inputs** are "a set of three to five influential, complementary factors" that teams can move directly.

Examples of the shape, not prescriptions: weekly active projects with at least two collaborators (SaaS), weekly purchasing customers (commerce), weekly players who complete a match (games), completed visits per active customer (field service), monthly customers who pay a bill through the app (fintech).

**Guardrail metrics** must not get worse while the north star improves: refunds, support contacts, crash rate, unsubscribes, page latency, complaints, cancellations inside a cooling-off window. A notification change that lifts weekly actives and doubles unsubscribes has borrowed engagement from the future. Every metric review shows the north star with its guardrails, and every experiment checks them ([Guardrail Metrics](/docs/product-analytics/experimentation#guardrail-metrics)).

## Tools: Vendors or the Warehouse

There are two architectures, and most companies end up with some of both.

**Product analytics vendors** collect events through their SDKs and give non-engineers funnels, cohorts and retention in minutes.

| Tool | What its docs emphasize |
| --- | --- |
| Amplitude | Retention methods (Return On, Return On or After, custom brackets), stickiness, the North Star framework |
| Mixpanel | Funnels with conversion windows, ordering, uniques or totals, held properties and exclusion steps; On and On or After retention |
| PostHog | Product analytics with stickiness insights, plus a data warehouse that lets you query Stripe, Postgres, Salesforce and other sources "alongside your events, persons, and sessions in one SQL query" |
| Heap | Autocapture of interactions "with one snippet of code," and virtual events defined later that reach "back to the moment Heap was installed" |
| Google Analytics 4 | Web and app measurement with total, new and active users, engaged sessions, and attribution models |

**Warehouse-native analytics** keeps events in your own warehouse, models them with dbt, and charts them in a BI tool, using the pipeline in [Data Pipelines & Analytics](/docs/data/data-pipelines): raw events, staging, marts, tested transformations.

My default: **the warehouse is the source of truth for every metric that leaves the product team** (anything in a board deck, a finance report, a payout or a partner statement), because only there can events join orders, subscriptions, refunds and support tickets and reconcile to the ledger. A vendor tool earns its place for self-serve exploration when it saves real time, on two conditions: events go to the warehouse too (from your own collection or the vendor's export), and money never comes from a client event. Autocapture is useful for discovery and dangerous as a source of truth: a renamed button silently ends a metric.

## Session Replay and Heatmaps

Funnels say *where* people drop off; a replay shows *why*. Session replay records the page's DOM changes and input events and plays them back as a video-like reconstruction; heatmaps aggregate clicks, taps and scroll depth across many sessions on one screen. Use them to watch the sessions behind a leaking funnel step, reproduce a reported bug, or spot rage clicks on something that looks clickable and isn't. They don't replace metrics, and nobody should watch replays at random to "find insights."

- **Mask by default, unmask by exception.** Replay is the most sensitive telemetry a product collects: it captures whatever was on screen. Defaults differ: Sentry's replay SDK masks all text, masks input values and blocks media, "on the client, before it is sent to the server" ([Sentry: Session Replay privacy](https://docs.sentry.io/platforms/javascript/session-replay/privacy/)); PostHog's web SDK masks inputs but says "General text is not masked by default" ([PostHog: Session replay privacy controls](https://posthog.com/docs/session-replay/privacy)). Whatever the tool, I turn on full text masking, unmask specific static regions after review, and never record payment fields, messages or health data. More rules: [Collect Less](/docs/product-analytics/consent-and-privacy#collect-less).
- **Consent first.** Where consent is required, a replay SDK doesn't load until the person agrees, and withdrawal stops it ([Consent Before Collection](/docs/product-analytics/consent-and-privacy#consent-before-collection)). Say in the privacy notice that sessions may be recorded.
- **Sample.** Recording every session costs money and multiplies what you hold. Sentry separates a session sample rate ("Complete sessions from the start, error or not") from an on-error rate that buffers the last 60 seconds in memory and uploads them only on an error ([Sentry: Session Replay](https://docs.sentry.io/platforms/javascript/session-replay/)). My default is a small session sample, error-triggered replays at full rate, and a short retention window for recordings.
- **Restrict access.** Replays are personal data; viewing them is a logged permission, not something every analytics login gets.

## Metric Definitions as Code

The fix for "my retention doesn't match yours" is [One Definition per Metric](/docs/data/data-pipelines#one-definition-per-metric): each metric defined once, in version control, with a unit, numerator, denominator, inclusion rules, a clock and an owner, and every chart reads that definition. The dbt Semantic Layer is one way: MetricFlow lets you "define metrics using YAML abstractions," so downstream tools query a metric instead of reimplementing its SQL.

```yaml
# metrics/weekly_active_accounts.yml, owned by product analytics
metrics:
  - name: weekly_active_accounts
    label: Weekly active accounts
    description: >
      Distinct accounts with at least one value event in the 7 days ending on
      metric_time. Value events: task_created, task_updated, comment_added.
      Excludes internal, test and suspended accounts. Days in UTC.
    type: simple
    type_params:
      measure: active_accounts
    filter: |
      {{ Dimension('account__is_internal') }} = false
      and {{ Dimension('account__is_test') }} = false
```

The vendor tool may show its own version of the number. That's fine if everyone knows which is the definition and a reconciliation check compares them, so a job finds drift (a dropped SDK event, a timezone setting) rather than a meeting.

## Pitfalls

**Vanity metrics.** Cumulative signups, total downloads, page views and registered users only go up, so they can't show whether anything works. Prefer rates and active counts over cumulative totals, and per-cohort numbers over all-time ones.

**Survivorship.** Analyzing the users still here describes the survivors, not the product. "Our power users all use feature X" says nothing about those who left, who may have tried X and hated it. Start retention and feature analysis from everyone who entered, churned users included.

**Simpson's paradox.** A trend in every segment can reverse when segments are combined, because the mix changed. The classic case is the University of California, Berkeley's graduate admissions: men were accepted more often overall, but the authors couldn't detect a bias towards men in any single department, because women applied more often to departments with lower acceptance rates (Bickel, Hammel and O'Connell, 1975, as summarized by the Stanford Encyclopedia of Philosophy).

The product version, with illustrative numbers: a checkout redesign ships the same week a mobile campaign starts.

| Segment | Before: visits | Before: conversion | After: visits | After: conversion |
| --- | --- | --- | --- | --- |
| Desktop | 8,000 | 10.0% (800) | 3,000 | 11.0% (330) |
| Mobile | 2,000 | 3.0% (60) | 7,000 | 3.5% (245) |
| All | 10,000 | 8.6% (860) | 10,000 | 5.75% (575) |

Both segments improved; the total fell by a third, because traffic moved to the segment that always converts less. Break every top-line change down by its largest segments before explaining it, and compare like with like (or run an experiment, where randomization keeps the mix equal across arms).

**Averages of skewed data.** Session length, revenue per user and time to first value have long tails. Report medians and percentiles beside the mean.

**Changing the definition silently.** Every definition change is reviewed, has an effective date, and is annotated on charts. Otherwise a step in the line reads as a change in behavior.

## Checklist

- **Active means a value event** from a named list, per unit (person, account, device, workspace), with the unit in the metric name.
- **DAU, WAU, MAU and stickiness** reported with the share of new actives, and the days-active distribution beside the ratio.
- **Funnels state their window, order, counting mode and held properties,** and are read step by step and by segment.
- **Retention per cohort,** exact-day or on-or-after named, with buckets that match the product's natural cadence.
- **Segments by attributes fixed at the start,** with segment sizes shown.
- **Raw touches recorded,** attribution treated as a model, and incrementality measured with holdouts.
- **One north star with inputs and guardrails,** shown together.
- **The warehouse is the source of truth** for any metric that leaves the product team; vendor tools feed it and reconcile to it.
- **Every metric defined once, as code,** versioned and owned.
- **Top-line changes decomposed by segment mix** before anyone explains them.

## References

**Reference**

- [Google Analytics Help: User metrics](https://support.google.com/analytics/answer/12253918), total, new and active users and the engaged-session definition
- [Google Analytics Help: Select attribution settings](https://support.google.com/analytics/answer/10596866), the three available attribution models and the rule-based models removed in November 2023
- [Mixpanel Docs: Funnels, advanced](https://docs.mixpanel.com/docs/reports/funnels/funnels-advanced), the 7-day default conversion window, ordering, uniques and totals, held properties and exclusion steps
- [Mixpanel Docs: Retention](https://docs.mixpanel.com/docs/reports/retention), On and On or After retention and cohort buckets
- [Amplitude Docs: Interpret your retention analysis](https://amplitude.com/docs/analytics/charts/retention-analysis/retention-analysis-interpret), Return On, Return On or After and custom brackets
- [Amplitude Docs: Stickiness](https://amplitude.com/docs/analytics/charts/stickiness/stickiness-identify-features), the stickiness chart as frequency of events over a period
- [PostHog Docs: Stickiness](https://posthog.com/docs/product-analytics/stickiness), stickiness as how many times users perform an event in a period
- [PostHog Docs: Data warehouse](https://posthog.com/docs/data-warehouse), querying external sources alongside product events in SQL
- [Sentry Docs: Session Replay](https://docs.sentry.io/platforms/javascript/session-replay/), session and on-error sample rates and the 60-second error buffer
- [Sentry Docs: Session Replay privacy](https://docs.sentry.io/platforms/javascript/session-replay/privacy/), text and input masking and media blocking by default, applied in the browser
- [PostHog Docs: Session replay privacy controls](https://posthog.com/docs/session-replay/privacy), inputs masked by default, text masking opt-in on the web, and mobile defaults
- [dbt Docs: About MetricFlow](https://docs.getdbt.com/docs/build/about-metricflow), metrics defined once in YAML for the dbt Semantic Layer

**In practice**

- [Amplitude: Every product needs a North Star metric](https://amplitude.com/blog/product-north-star-metric), the north-star definition, its criteria and three to five input metrics
- [Heap: How autocapture actually works](https://heap.io/blog/how-autocapture-actually-works), autocapture and retroactive virtual events (vendor blog)
- [Stanford Encyclopedia of Philosophy: Simpson's Paradox](https://plato.stanford.edu/entries/paradox-simpson/), the Berkeley admissions example and Bickel, Hammel and O'Connell (1975)
