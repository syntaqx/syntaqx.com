+++
title = "Deployment Strategies"
description = "Recreate, rolling, blue-green, canary and dark launches: how each one rolls back, what it costs, and why the database is usually the real constraint."
category = "Delivery"
order = 2302
tags = ["deployment", "delivery", "rollback", "canary"]
+++

A deployment strategy decides how much damage a bad release does before you notice and how fast you can undo it. Strategies differ in how much traffic sees the new version, how long old and new run together, and what that costs in capacity. With [continuous deployment](/docs/delivery/ci-pipelines), every merge goes through one.

Pick by the cost of a bad release: an internal tool can redeploy in place; a payment API should show a new version to a few percent of traffic first.

## The Strategies

### Recreate

Stop the old version, start the new one. [Kubernetes](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) `Recreate` terminates every old instance before creating any new one.

- **Rollback:** recreate with the old version, with the same downtime.
- **Costs:** downtime on every deploy; no extra capacity.
- **Use it when** versions can't coexist and a short outage is fine, like a batch worker between runs.

### Rolling

Replace instances a few at a time. Kubernetes' default `RollingUpdate` allows at most 25% unavailable and 25% extra (`maxUnavailable`, `maxSurge`), so capacity stays near normal.

- **Rollback:** roll the old version forward, as slowly as the rollout.
- **Costs:** little extra capacity, but old and new **serve traffic at the same time**, so they must be compatible with each other and the database.
- **Blind spot:** nothing judges the release. A bad version keeps rolling until every instance is bad, unless something stops it.

### Blue-Green

Run two full environments. Blue serves production; deploy to green, test it with production configuration, then switch all traffic in one step ([Martin Fowler](https://martinfowler.com/bliki/BlueGreenDeployment.html)).

- **Rollback:** switch back to blue, still running. The fastest rollback of any strategy.
- **Costs:** double capacity, and the switch is all-or-nothing.
- **The catch:** both environments share data. A database migration green already ran isn't reversed by switching back.

### Canary

Send a small slice of traffic to the new version, compare it to the old, and expand only if it behaves: 1%, 10%, 50%, everyone ([Fowler](https://martinfowler.com/bliki/CanaryRelease.html)).

![Dimensional drawing of a canary release. Traffic to the new version steps from 1 to 10 to 50 percent, with an automated verdict gate after each stage and an illustrative 30-minute bake per stage, reaching everyone 90 minutes after the first canary. A second view shows a release judged bad at the second gate: it served 1 and then 10 percent of traffic before being routed back, an exposure of 3.3 minutes of full traffic, while the planned later stages never run. A detail view enlarges those two slices, whose areas sum to the exposure, and a table gives the shares, the bake, the rollout time and the exposure formula.](/diagrams/pb-delivery-canary.svg "Each stage has to earn the next; a release that fails a gate has only ever reached the canary's share.")

- **Rollback:** route the slice back. A bad release only hurt the canary's share.
- **Costs:** percentage-based routing, monitoring that separates the two populations, and time.
- **Why it's the default for high-stakes services:** it's the only strategy that limits blast radius *and* gives a comparison. Not "are errors up?" but "are errors higher on the new version than the old one right now?", which cancels out everything else that changed.

### Shadow and Dark Launches

Run the new code path on real traffic without users seeing its results. A [dark launch](https://martinfowler.com/bliki/DarkLaunching.html) calls new back-end behavior invisibly; a shadow deployment copies real requests to the new version and discards its responses.

- **Use them for** load and correctness before launch: a rewritten service, a new database, a search index.
- **Costs:** double the work for shadowed traffic, and **side effects must be impossible.** A shadow that sends emails or charges cards isn't a shadow.

### Feature Flags

Deploy the code everywhere, turned off, then release it to a percentage of users. Rollback is flipping the flag for one feature. [Feature Flags](/docs/delivery/feature-flags) covers rollout and cleanup.

## Comparing Them

| Strategy | Blast radius of a bad release | Rollback | Extra capacity | Old and new live together? |
| -------- | ----------------------------- | -------- | -------------- | -------------------------- |
| Recreate | Everyone | Redeploy, with downtime | None | No |
| Rolling | Grows to everyone unless stopped | Roll forward again | Small | Yes, throughout |
| Blue-green | Everyone, instantly | Switch back, seconds | Double | Briefly, at the switch |
| Canary | The canary's share | Shift the slice back | Small to moderate | Yes, deliberately |
| Feature flag | Whoever the flag targets | Flip the flag | None | Yes, in the same code |

## Let the Canary Be Judged Automatically

Nobody watches a canary at 2 a.m. The [Google SRE workbook](https://sre.google/workbook/canarying-releases/) treats canarying as an A/B test against a control:

- **Judge on SLIs** like error ratio and latency, not CPU or memory ([SLOs & Error Budgets](/docs/operations/slos)).
- **Compare canary to control at the same time,** not today to yesterday.
- **Keep the metric set small** (a dozen at most) and **run one canary at a time.**
- **Automate the verdict:** roll back on divergence without waiting for a human.

## The Database Is the Real Constraint

Every strategy except recreate runs old and new code against one database. Code swaps in seconds; a schema doesn't. A renamed column breaks the old version mid-rollout, and rolling back the code doesn't un-rename it. With every change backward compatible through [expand and contract](/docs/database/zero-downtime-migrations), every strategy can roll back. Without it, none can.

## Immutable Deploys Make All of This Easier

Rollback assumes the old version still exists exactly as it was. With [immutable artifacts](/docs/delivery/containers), rolling back is pointing at the previous image. Serverless platforms go furthest: every deploy is a separately addressable build.

## Versioning a Set of Services Together

Some changes span several services at once: a client, a server and three backends that changed their contract the same day. Rolled out independently, they produce combinations nobody tested. Riot puts it bluntly: "Allowing unaligned streams of changes into a distributed system will eventually lead to preventable incidents," and its partner-operated shards, where operators assembled versions themselves, had more incidents from incompatible microservice versions.

The fix is to version the set. Riot's unit is an environment holding "all the declarative metadata required to fully specify, deploy, configure, run, and operate" a product's services, versioned as a whole and never changed in place:

```json
{
  "environment": "prod-eu",
  "version": "2026.10.27-3",
  "services": {
    "accounts": { "image": "accounts@sha256:4c1d...e2", "replicas": 12 },
    "orders":   { "image": "orders@sha256:9a07...51",   "replicas": 20 },
    "billing":  { "image": "billing@sha256:b3f2...0c",  "replicas": 6 }
  },
  "config_overrides": ["base", "region/eu"]
}
```

- **Pin by digest, not tag.** Kubernetes notes that tags "can be moved to point to different images, but digests are fixed," so a set of mutable tags is not a version.
- **One version per environment.** Rollback moves the whole set; a hotfix is a new set version, not a side-channel deploy.
- **Layer overrides** for what legitimately differs (region, credentials, scale) on the versioned base, as Riot does.
- **Roll the set out with the strategies above:** one region or shard first, the previous set ready to switch back to.

A **release train** is the same idea on a calendar: whatever is ready by the cut-off ships together, and the rest waits. Chrome ships a stable milestone every two weeks, and incomplete features "should be punted to the following milestone." Trains suit products where each release is expensive (store-reviewed apps, game clients, appliances, on-premises software; see [Mobile Releases](/docs/delivery/mobile-releases#release-trains)). Backend services that deploy many times a day should stay independently deployable with backward-compatible contracts ([API Versioning](/docs/api-design/versioning)), with set versioning reserved for changes that must move together.

## References

**Reference**

- [Kubernetes: Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/), Recreate and RollingUpdate, with maxUnavailable and maxSurge defaults of 25%
- [Vercel: Instant Rollback](https://vercel.com/docs/instant-rollback), rolling back by reassigning domains to a previous deployment, and what it does and doesn't restore
- [Kubernetes: Images](https://kubernetes.io/docs/concepts/containers/images/), mutable tags, immutable digests and pinning an image by digest
- [Chromium: Release cycle](https://chromium.googlesource.com/chromium/src/+/master/docs/process/release_cycle.md), a stable milestone every two weeks and features punted past the branch point

**In practice**

- [Martin Fowler: Blue Green Deployment](https://martinfowler.com/bliki/BlueGreenDeployment.html), two environments and a single traffic switch
- [Martin Fowler: Canary Release](https://martinfowler.com/bliki/CanaryRelease.html), exposing a release to a small subset first
- [Martin Fowler: Dark Launching](https://martinfowler.com/bliki/DarkLaunching.html), exercising new back-end behavior with real traffic, invisibly
- [Google SRE Workbook: Canarying Releases](https://sre.google/workbook/canarying-releases/), canary versus control, SLI-based evaluation and automated verdicts
- [Riot Games: Running Online Services at Riot, Part VI](https://www.riotgames.com/en/news/running-online-services-riot-part-vi), deploying a product as one immutably versioned environment with layered overrides, and incidents from unaligned changes
