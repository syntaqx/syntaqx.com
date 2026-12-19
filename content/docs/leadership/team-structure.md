+++
title = "Team Structure"
description = "Designing teams on purpose: Conway's law, stream-aligned teams that own services end to end, platforms run as products, and cognitive load as the sizing limit."
category = "Leadership"
order = 2706
tags = ["leadership", "management", "organization", "team-topologies"]
+++

Team shape decides more than most managers admit. Org charts are architecture diagrams nobody reviews: wherever you draw lines between teams, the system grows seams, because that's where communication is expensive. I design teams like services: deliberately, around the flow of work, with clear ownership and few handoffs.

## Conway's Law Is a Constraint, Not a Curiosity

In 1968 Melvin Conway argued that organizations which design systems are constrained to produce designs that copy their own communication structures. Two people on one team change a shared interface over lunch; two teams need tickets, meetings and a release plan. The cheap path wins, so code coupling mirrors social coupling.

So team design is a technical decision. Three teams each owning a slice of checkout produce a checkout in three pieces with negotiated contracts, whether or not that shape fits. Split frontend and backend teams, and every feature crosses a boundary that becomes an API to schedule.

## The Inverse Conway Maneuver

Run Conway's law the other way: decide the architecture you want, then shape teams so the easy communication paths are the ones the design needs. Thoughtworks named this the Inverse Conway Maneuver and has recommended it since 2014.

I draw the [service boundaries](/docs/architecture/service-boundaries) and team boundaries in the same conversation. A boundary that's good in code but splits a team, or that two teams coordinate across for every change, isn't good yet. Reorganizing teams without touching the architecture just moves the coordination cost.

## Four Team Types, Three Ways to Interact

I use Team Topologies' vocabulary directly, because it forces the question "what is this team *for*?":

- **Stream-aligned teams** deliver a flow of work for a product, a customer journey or a business domain. Most teams should be these.
- **Platform teams** provide internal services that make stream-aligned teams faster.
- **Enabling teams** help other teams pick up a capability (observability, accessibility, a new framework), then step away.
- **Complicated-subsystem teams** own something that needs specialist knowledge, like a pricing engine or a video codec.

Teams interact in three modes: **collaboration** (working closely for a while, usually to discover something), **X-as-a-Service** (consuming another team's offering with minimal contact) and **facilitation** (one team coaches another). The modes matter as much as the types. Collaboration is expensive and should be temporary and deliberate; two teams "collaborating" for a year is a missing boundary.

## Cognitive Load Sets the Size

I size teams by how much they can hold in their heads, not headcount. Per Team Topologies, teams can only handle so much complexity before breaking down, and overloaded teams decide poorly and move slowly. A team owning six services, two legacy systems and on-call for all of them will be slow at each, however good the people.

When a team struggles, I look at what it owns before who's on it. Symptoms: nobody can explain part of their system, on-call is a lottery, every estimate says "depends on what we find". The fix is giving work away, retiring things or adding a platform underneath, not adding people to an overloaded scope.

## Stream-Aligned Teams Own Services End to End

A stream-aligned team owns its services from design through production: code, schema, pipeline, dashboards, the [pager](/docs/operations/on-call). It's the owner in [code ownership](/docs/technical-decisions/code-ownership) and ships to its customers without waiting on anyone. A team that throws code to ops never learns what it does at 3am; the people who know the trade-offs should live with them.

## Platform Teams Are Product Teams

A platform team's customers are other engineers, and I hold it to any product team's standard: users, a roadmap driven by their problems, documentation, and success measured by adoption and time saved, not features shipped. The failure mode is a mandatory, poorly documented platform built for problems nobody had; engineers route around it, and now you have two platforms. A platform that must mandate its own adoption isn't good enough yet.

## Small Teams

Amazon's two-pizza rule caps a team at what two pizzas can feed. I read that as roughly five to nine people, because coordination cost grows faster than the team: past a point it's two teams sharing a standup. Below about four, vacations and on-call make it fragile ([On-Call for Small Teams](/docs/operations/on-call#on-call-for-small-teams)), and one departure takes half its knowledge. Past nine, I split along a seam in the work so each half owns something whole. Where I can, I keep a team within a few time zones for [overlap hours](/docs/leadership/communication#working-across-time-zones).

## Avoid Component Teams and Handoffs

A component team owns a layer (database, frontend, API) instead of an outcome. Every feature needs several of them, each handoff adds a queue and a priority negotiation, and delivery moves at the slowest backlog's speed.

I organize around outcomes, with specialists in stream-aligned teams or enabling teams that spread the skill. The exception is real depth: a complicated subsystem that would overwhelm any stream-aligned team. I make that choice rarely and deliberately, with a clear X-as-a-Service interface so others don't wait on it.

## When and How to Reorganize

Every reorg resets relationships, ownership and context that took months to build, and people stop doing their best work while they wait to see where they'll land. I reorganize only for a one-sentence reason about the work: unsustainable cognitive load, a boundary forcing constant cross-team coordination, or a product strategy that has changed shape.

When I do:

- **Start from the architecture and the flow of work**, then fit people to it, not the reverse.
- **Move ownership explicitly.** Every service, alert and on-call rotation has a named new owner on day one, written down. Orphaned systems are how reorgs cause incidents.
- **Tell people early and in person.** Rumors do more damage than the change. Each person hears what changes for them from their manager, before the announcement.
- **Make it once, then hold still.** A series of small reorgs is worse than one considered one; teams need time to become teams again.

## References

**Reference**

- [Mel Conway: How Do Committees Invent?](http://www.melconway.com/Home/Committees_Paper.html), the 1968 Datamation paper arguing that system designs copy the communication structure of the organizations that build them
- [Team Topologies: Key Concepts](https://teamtopologies.com/key-concepts), the four team types, three interaction modes, and cognitive load as the limit on what a team can own
- [Thoughtworks Technology Radar: Inverse Conway Maneuver](https://www.thoughtworks.com/radar/techniques/inverse-conway-maneuver), evolving team structure to promote the architecture you want

**In practice**

- [Martin Fowler: Conway's Law](https://martinfowler.com/bliki/ConwaysLaw.html), why the law holds and how teams use it deliberately
- [AWS: Two-Pizza Teams](https://docs.aws.amazon.com/whitepapers/latest/introduction-devops-aws/two-pizza-teams.html), Amazon's rule of keeping teams small enough to feed with two pizzas, with ownership end to end
