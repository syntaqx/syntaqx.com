+++
title = "Waiting Rooms & Admission Control"
nav_title = "Admission Control"
description = "Admitting users at the rate a system can serve: capacity per scope, queues with ceilings, honest wait estimates, signed admission tokens and fairness."
category = "Architecture"
order = 207
tags = ["architecture", "admission-control", "waiting-room", "capacity", "reliability"]
aliases = ["admission-control", "waiting-rooms"]
+++

Some demand arrives all at once, on purpose: a game launch, a ticket on-sale, a sneaker drop, a vaccine appointment window, open enrollment, a flash sale, the first morning after a long outage. Capacity planning can't fix it; the peak is many times anything worth provisioning and lasts an hour. Either admit everyone and fail for everyone, or admit people at the rate the system can serve and tell the rest, honestly, how long they'll wait. A store's peak sales and limited drops are the Commerce volume's [Waiting Rooms and Queues](/books/commerce/peak-season#waiting-rooms-and-queues).

The second choice is admission control; a waiting room or login queue is admission control with a UI. This chapter covers what to admit, where the queue lives, what it tells people, how admission is proven downstream, and fairness.

## Admission, Rate Limiting and Load Shedding

Three mechanisms protect a system from more work than it can do, each answering a different question:

| | Question | Unit | What the user sees |
| --- | --- | --- | --- |
| **[Rate limiting](/docs/requests/rate-limiting)** | Is this client asking too often? | Requests per client per window | `429` and `Retry-After` |
| **Admission control** | Is there room for one more user right now? | Sessions admitted, at a rate and up to a total | A place in line and an estimate |
| **Load shedding** | The system is past capacity; what do I drop? | Requests, by priority | Errors or degraded features |

A rate limit is per client and fair to well-behaved ones, but useless when a million of them arrive together. Load shedding is the last line, dropping work already arrived. Admission control sits in front, deciding who starts a session at all so work behind the gate stays inside capacity. A system facing spikes needs all three.

## Capacity per Scope

Admission needs a number, set from load tests rather than discovered by a database falling over ([Load Testing](/docs/quality/load-testing#capacity-planning)).

- **Two limits:** maximum concurrent active sessions and maximum rate of new admissions. Cloudflare's Waiting Room uses exactly these: total active users ("how many simultaneous users you want to allow") and new users per minute, and "a sharp spike in either of these values might result in queuing." The rate matters as much as the total: new sessions are expensive (login, loading state, warming caches), so a burst hurts more than the same number of settled users.
- **Per scope:** per shard or data center for a game, per event for ticketing, per drop for a store. A global number lets one hot scope starve the rest.
- **Define "active."** Cloudflare counts a user as active for a configurable session duration after their last request; a game counts a logged-in character. It's what frees room for the next person.

## Admitting: a Rate or a Line

**A token bucket** admits at a steady rate: each admission takes a token, tokens refill at the admission rate, and the bucket size allows a small burst. Anyone without a token retries. It's simple, stateless per user and fine under mild contention, but it's a lottery won by retry timing, which favors scripts and tells humans nothing about their wait.

**A queue** gives each arrival a position and admits from the front as room frees. The AWS Virtual Waiting Room is a public reference design: a visitor "requests a number in line," the browser "polls regularly for updates" showing the number being served, and when their number comes up they exchange it and a device ID for a session token. Admission advances one serving counter, so admitting the next 100 people is one increment. (AWS deprecated the solution and archived its repository on November 4, 2025, so it gets no updates, but it's the clearest public write-up of the pattern.)

My default is the queue whenever waits exceed a few seconds, with the bucket behind it as the inlet: the queue decides order, the bucket how fast the front moves.

## FIFO or Random

Order is a policy that depends on what's rationed. Cloudflare's queueing methods lay out the choice:

- **First in, first out** rewards "visitors who get in the queue first and wait longer." It fits service access (logging into a game, a support portal), where arrival order is fair.
- **Random** picks from everyone waiting when spots open, for when you "want to distribute products or services more equitably." It fits scarce goods with a known start time (tickets, limited drops), where FIFO becomes a first-second race won by the fastest script.

For a scheduled event, combine them: a pre-queue opens early and is shuffled once at start time, so 9:59:59 is no worse than 9:45, then FIFO from that order. State the method on the waiting page; people accept a lottery they were told about far better than one they discover.

## The Queue Has a Ceiling

An unbounded queue fills memory and promises waits nobody will sit through. Set a limit and decide what happens past it. Square Enix's notes on the *Final Fantasy XIV: Endwalker* launch (December 2021) are a public example: every World hit its login cap for long periods, and error 2002 appeared when logging into a logical data center with "more than 17,000 players in the login queue," so new players couldn't even join the line. A ceiling working as designed, with an error message that didn't say so.

Past the ceiling, say plainly the queue is full and when to retry (with jitter in the suggestion), not a generic error that invites refreshing.

## Position and Wait Messages

People tolerate a long, known wait far better than a short, unknown one. During a launch, the waiting page is the product:

- **Show position and an estimate** from the recent admission rate (people per minute over the last few minutes), not the configured maximum. Show a range or round generously; a growing estimate is worse than a pessimistic one that shrinks.
- **Refresh calmly.** Cloudflare's waiting page refreshes every 20 seconds with an updated estimate. Polling every second multiplies load at the worst time; jitter the interval.
- **Make leaving and returning safe.** A signed token or cookie holds the place, so a refresh, closed tab or network blip doesn't send someone to the back. Cloudflare issues each user a cookie that manages their exit from the queue; AWS's design ties the number to a device ID.
- **Say what happens next:** how long they'll have once admitted, whether idle sessions are reclaimed, and whether the event might sell out first.

## The Admission Token

Admission only works if the systems behind the gate refuse anyone who skipped it.

- **Admitted users get a signed, time-limited token.** In AWS's design, the backend's authorizer requires every call to carry "a validated time-limited token issued by the waiting room core API," and users who reach the backend directly are sent back to the waiting room.
- **One token per place in line.** Issuing is idempotent on the queue number, so polling twice doesn't mint two admissions; bound to the queuing device or session, a token can't be reused elsewhere.
- **Validate at the edge, statelessly.** A signature and expiry check at the CDN or gateway is cheap enough for every request and spares the overloaded systems behind it.
- **Expiry returns capacity.** An ended or idle session's slot goes back to the inlet. A token that never expires is a permanent seat.

## Fairness and Bots

Anything scarce enough to queue for is worth automating against. Assume bots will queue.

- **One place per identity.** Limit places per account, device and payment instrument where you have them, and dedupe at checkout as well as the gate.
- **Challenge at the entrance, not the front.** A bot check on joining costs a human seconds; one after an hour's wait is cruel when it misfires.
- **Randomize timed drops,** so early arrival and raw speed stop winning.
- **Rate-limit the queue's own endpoints** (join, status, token exchange) keyed on the same identities ([Rate Limiting](/docs/requests/rate-limiting#what-to-key-on)), and watch for one identity holding many places.
- **Don't trust the client's position or timestamp.** Both come from the server, signed.

## Priority Classes

Treating arrivals unequally is a legitimate business decision: paying subscribers before free trials, existing customers before new sign-ups, accessibility needs, staff and support sessions. Model priority as separate queues or weighted admission, never a bypass, and store the rule with an effective date and owner like any business rule ([Rules as Data](/docs/building-blocks/rules-as-data)). Publish it: unexplained priority looks like a bug, or favoritism.

## Reclaiming Idle Sessions

During a spike, every idle admitted session is someone in the queue not served. Square Enix's notes say FFXIV logs out inactive players after 30 minutes and that emote loops and attacking training dummies "cannot bypass the automatic logout." Whatever the product:

- **Define idle by meaningful activity,** not any request (an open page polling isn't a user).
- **Shorten idle timeouts during events,** as configuration, and say so on the waiting page.
- **Warn before reclaiming,** and where possible let a reclaimed user rejoin near the front.

## Protecting What's Downstream

The capacity number stands in for what actually breaks: a database, a payment provider, a matchmaker, an inventory service. Tie admission to their health, not only a fixed count.

- **Slow the inlet when dependencies degrade.** If database latency or errors climb, lower the admission rate automatically; raise it slowly on recovery. Last week's load-test rate is a guess about today.
- **Let clients back off on their own.** Google's SRE book describes adaptive client-side throttling: each client tracks requests and accepts over two minutes, and once requests reach K times accepts (K typically 2) it rejects locally with rising probability, so an overloaded backend stops receiving traffic it would only reject.
- **Make rejection cheap.** Per the SRE book, rejecting only protects when it costs much less than serving. A CDN-served waiting page is cheap; a rejection that first loads the user's profile isn't.
- **Shed by criticality behind the gate.** Admitted users' requests still carry priority, so under pressure recommendations and analytics drop before checkout ([Retries & Timeouts](/docs/architecture/retries-and-timeouts#retry-budgets) covers keeping retries from becoming the overload).

## Ramping After an Outage

An outage is an unplanned launch. On recovery every client reconnects at once, and the reconnect storm is often the second outage.

- **Open the gate in steps:** admit a fraction of normal capacity, watch databases and caches warm at each step, then widen.
- **Put the waiting room in front during recovery,** even if it's normally in passthrough. Cloudflare's methods include passthrough (no queueing) and a reject mode showing a static page, so the gate is switched on in an incident, not built during one.
- **Clients reconnect with jittered backoff,** never in lockstep ([Retries & Timeouts](/docs/architecture/retries-and-timeouts#exponential-backoff-with-jitter); [Realtime Connections](/docs/architecture/realtime-connections#reconnecting-without-a-stampede)).

## Checklist

- Admission, rate limiting and load shedding are all present, each doing its own job.
- Capacity is two numbers per scope (concurrent sessions, admission rate), set from load tests.
- Waits over a few seconds use a queue with a serving counter; a token bucket sets the pace.
- FIFO for access, random for scarce goods with a start time, with the method stated on the page.
- The queue has a ceiling with a clear message past it.
- Position and estimate come from the recent admission rate; refreshes are calm and jittered; a place survives a reload.
- Admission is a signed, time-limited token validated at the edge; backends refuse requests without it.
- Places are limited per identity, bots are challenged on entry, and position comes only from the server.
- Priority classes are configured, effective-dated and published.
- Idle sessions are reclaimed, with shorter timeouts during events.
- The admission rate follows downstream health, and outage recovery ramps through the same gate.

## References

**Reference**

- [Cloudflare: About Waiting Room](https://developers.cloudflare.com/waiting-room/about/), total active users and new users per minute, session duration, a cookie per user and a 20-second refresh of the estimated wait
- [Cloudflare: Queueing methods](https://developers.cloudflare.com/waiting-room/reference/queueing-methods/), FIFO, random, passthrough and reject, and when to use each
- [Google SRE Book: Handling Overload](https://sre.google/sre-book/handling-overload/), adaptive client-side throttling with K times accepts, criticality, per-customer limits and the cost of rejecting

**In practice**

- [AWS Compute Blog: Introducing AWS Virtual Waiting Room](https://aws.amazon.com/blogs/compute/introducing-aws-virtual-waiting-room/), numbers in line, polling a serving counter, exchanging a number and device ID for a session token, and an authorizer requiring a time-limited token
- [AWS Solutions: Virtual Waiting Room on AWS (GitHub)](https://github.com/aws-solutions/virtual-waiting-room-on-aws), the solution's source, its deprecation notice and the archive date
- [Square Enix: Ongoing Congestion Situation and Compensation](https://na.finalfantasyxiv.com/lodestone/news/detail/1c59de837cc84285ad1cdb4c9a9cad782363f25b), login caps on every World, error 2002 past 17,000 queued players and the 30-minute idle logout (Naoki Yoshida, December 2021)
