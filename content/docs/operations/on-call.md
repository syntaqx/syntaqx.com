+++
title = "On-Call & Runbooks"
description = "A sustainable on-call rotation: who carries the pager, paging and escalation, written handoffs, a runbook for every alert, and time budgeted to drive toil down."
category = "Operations"
order = 1234
tags = ["operations", "on-call", "incidents", "runbooks"]
aliases = ["on-call"]
+++

Every alert from [Observability](/docs/observability/overview) and every fast [SLO](/docs/operations/slos) burn ends at a person. On-call gets customers help fast, and it only lasts if it's sustainable: few pages, every one actionable, and time set aside to make next week quieter.

## Rotations

- **The team that ships the service carries its pager.** A team paged for its own bugs fixes them; a team that hands the pager to someone else ships them.
- **One-week shifts,** primary and secondary, handed off on a weekday morning, never on a Friday evening. A week builds context on what's flaky and is short enough to recover from.
- **Enough people.** Around the clock at one site takes about eight engineers; two sites splitting the day by time zone, about six each ([Google SRE Book](https://sre.google/sre-book/being-on-call/)). Fewer, and people can't recover between shifts, and tired engineers make slow, bad decisions at the worst time.
- **Follow the sun when you can.** Nights are the exception, not the job.
- **On-call is the shift's main work.** Feature work is a bonus; the rest goes to toil and alert hygiene.

## On-Call for Small Teams

[Team Structure](/docs/leadership/team-structure) sizes a team at five to nine people, the team that ships a service carries its pager, and a 24/7 rotation at one site takes about eight. Most teams can't have both, so I pick from these, in order:

- **Page at night only for what can't wait.** Most services don't need a 3am response. Page around the clock only for SLOs whose burn hurts customers within hours; everything else becomes a business-hours ticket, best-effort outside them. The SRE Workbook's examples route a failing backup to a ticket during work hours and put lower priorities on "the next business day" ([Google SRE Workbook: On-Call](https://sre.google/workbook/on-call/)).
- **Share one out-of-hours rotation across teams.** Two or three small teams that each keep their business-hours pager can pool nights and weekends. It works only if every service has a runbook another team can follow, and escalation reaches the owning team when the runbook runs out.
- **Follow the sun when the company spans time zones.** Two sites each covering their own daytime remove night shifts; the SRE Book puts a reasonable minimum at six engineers per site.
- **Buy coverage for the first response.** A vendor, MSP or NOC can acknowledge, triage, run runbook steps and escalate to the team. It doesn't own the service, so it only works for well-documented alerts.

Whichever you pick, pay for it. Out-of-hours on-call is work: Google offers "time-off-in-lieu or straight cash compensation, capped at some proportion of overall salary," and the cap also limits how much on-call any one person takes ([Google SRE Book: Being On-Call](https://sre.google/sre-book/being-on-call/)).

## Paging and Escalation

Severity levels, incident roles and running an incident are in [Incidents & Postmortems](/docs/operations/incident-response); on-call gets the right person there.

- **Primary acknowledges a page within 5 minutes.** Otherwise it escalates automatically to secondary, then the engineering manager.
- **Escalating is never a failure.** Pulling in the database owner at 3am is cheaper than guessing for two hours.
- **Every service's runbook says who to escalate to,** not someone's memory.
- **Count the pages.** A rotation paged more than it can act on stops reading pages; [Alert Fatigue](/docs/observability/dashboards-and-alerts#alert-fatigue) has the measures.

## Handoffs

Every shift ends with a short written handoff:

```markdown
## Handoff 2026-10-19 to 2026-10-26

Pages: 3 (2 actionable, 1 noisy: see ticket)
Open incidents: none
Ongoing: payments-db replica lag alerts after Tuesday's index build, watching
Changes to know about: processor failover flag is ON for EU traffic
Toil worth fixing: manual webhook redelivery for disabled endpoints
```

## Runbooks

Every alert links to a runbook; an alert without one doesn't page anyone.

```markdown
# Alert: PaymentsAuthorizationBurnRateHigh

## What it means
Authorization failures are spending the 30-day error budget at 14.4x or more.

## Impact
Customers can't pay. Merchants see failed checkouts.

## Triage
1. Check the authorization rate dashboard by processor and card brand.
2. One processor? Check its status page, then step 1 of Mitigation.
3. All processors? Check the most recent deploy and roll it back.

## Mitigation
1. Fail over the affected processor: flip the `processor-failover` flag.
2. ...

## Escalation
Payments team secondary, then the processor's support line (in the vendor doc).
```

Runbooks live next to the code, get reviewed in pull requests, and are updated after every incident that found them wrong or missing.

## Toil

Toil is manual, repetitive, automatable work that grows with the system and leaves nothing behind. It scales with traffic while the team doesn't, so left alone it eats the time that would remove it. Google's SRE teams cap it at [50% of an engineer's time](https://sre.google/sre-book/eliminating-toil/): a ceiling, not a target.

- **Track it.** Every manual intervention on shift gets a tally in the handoff.
- **Fix the top item every rotation.** Automate it, or make the alert that caused it go away.
- **Delete noisy alerts.** An alert that's acknowledged and ignored twice gets fixed or removed.

## References

**In practice**

- [Google SRE Book: Being On-Call](https://sre.google/sre-book/being-on-call/), rotation size and load, and compensation
- [Google SRE Workbook: On-Call](https://sre.google/workbook/on-call/), handoffs, sustainable rotations, and tickets for what can wait
- [Google SRE Book: Eliminating Toil](https://sre.google/sre-book/eliminating-toil/), the 50% toil cap
