+++
title = "Multi-Region & Active-Active"
nav_title = "Multi-Region"
description = "When a second region earns its cost, the four DR patterns, single-writer versus multi-writer data, failover without split brain, cells, and region drills."
category = "Architecture"
order = 210
tags = ["architecture", "multi-region", "active-active", "disaster-recovery", "replication", "reliability"]
aliases = ["multi-region", "active-active"]
+++

A second region is the obvious, expensive answer to "what if the region goes down?" Every component exists twice, every write travels hundreds or thousands of kilometers, and the failover path runs only on the worst day of the year. AWS: "A typical multi-Region architecture can incur a cost that's twice as large as a single-Region approach," and "most availability and continuity of operations goals can be met within a single Region" ([AWS: Multi-Region fundamental 1](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-1.html)).

This page is the application side. Recovery targets, backups and the DR strategy table are in [Disaster Recovery](/docs/operations/disaster-recovery); what regions, zones and cells physically are is in the Hosting & Cloud volume's [Regions, Zones, Cells & Quotas](/books/hosting-and-cloud/regions-zones-and-cells).

## Multi-AZ First

My default: **multiple availability zones in one region, and a second region only when something specific demands it.** Zones are separate buildings close enough for synchronous replication, so a zone-redundant managed database survives a building failure with no data loss or application changes. A second region is asynchronous by physics, so it brings data loss, conflict handling or write latency, and each is an application change.

Three things justify the second region:

- **An SLO a single region can't meet.** At 99.99%, the error budget is about 4 minutes a month ([SLOs & Error Budgets](/docs/operations/slos#setting-targets)). AWS: it "can take at least 5 minutes to detect a failure and another 10 minutes for an operator to engage," and "it's not unusual to take 30 to 45 minutes to recover from a single issue." If waiting out a regional event blows the budget, you need somewhere to go. If your RTO is hours, "it might be a better approach to wait for a Regional disruption to the application to be remediated within the affected Region."
- **A regulator or contract that pins data to a place.** Residency usually means *more* regions, each holding its own users' data, not one system replicated everywhere ([Data Residency](#data-residency)).
- **Latency for distant users.** Static content goes on a CDN first; regional replicas or stacks come after a measurement says the CDN isn't enough.

"We might need it someday" isn't on the list. Without one of these reasons, a region is a second system to patch, deploy, monitor and pay for, with an unexercised failover path.

## Patterns in Order of Cost

Climb one rung at a time, only as far as the RTO and RPO require:

| Pattern | What the second region costs you | What it asks of the application |
| --- | --- | --- |
| **Backup and restore** | Storage for copied backups | Nothing, beyond infrastructure as code that can target another region |
| **Pilot light** | Replicated data, core infrastructure provisioned but off | A tested scale-up and cutover runbook |
| **Warm standby** | A scaled-down working copy | The same, plus deploying to two regions every release |
| **Active-active** | Full capacity in each region, serving traffic | Routing, conflict handling, idempotency and reconciliation everywhere |

AWS: "most workloads that use a multi-Region approach for resilience won't require an active-active approach," because the workload "has to be rewritten to handle intelligent routing to Regions, establish session affinity, ensure idempotent transactions, and handle potential conflicts" ([AWS: Multi-Region fundamental 2](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-2.html)).

Read-only traffic is the exception: static pages, catalogs and public content can be active-active cheaply because nothing conflicts. Serve them from a CDN with origin failover, or stateless compute per region behind latency routing.

The pattern names are AWS's ([Disaster recovery options in the cloud](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html)), and [Disaster Recovery](/docs/operations/disaster-recovery#strategies) has what runs where and how long recovery takes. Google Cloud says "cold, warm, or hot" ([Google Cloud: DR planning guide](https://docs.cloud.google.com/architecture/dr-scenarios-planning-guide)); Azure splits active-passive into *warm spare* and *cold spare* and active-active into *at capacity* and *overprovisioned* ([Azure: Designing for redundancy](https://learn.microsoft.com/en-us/azure/well-architected/reliability/redundancy)).

## Data Is the Hard Part

Compute is easy to copy; data isn't, because keeping distant regions in agreement costs time. AWS: "By definition, a multi-Region architecture includes network partitions between Regions, so you have to choose between availability and consistency." Asynchronous replication keeps writes fast and loses whatever hadn't crossed when the primary fails; synchronous loses nothing but adds the inter-region round trip, so write latency, in AWS's words, "increases by an order of magnitude." Both change application behavior.

### Single Writer, Replicas Elsewhere

One region takes writes; the others hold asynchronous copies that serve local reads and can be promoted. This is my default: it keeps normal transaction semantics and makes conflicts impossible by construction.

- **Amazon Aurora Global Database:** one primary region and up to 10 read-only secondaries, replicated "with latency typically under a second." A *switchover* moves the primary while healthy with "no data loss"; a *failover* recovers from an outage with an RPO "typically ... measured in seconds," and the old primary's unreplicated writes survive only in a snapshot Aurora tries to take when that region returns ([Aurora Global Database](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database.html); [switchover and failover](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database-disaster-recovery.html)). On Aurora PostgreSQL, `rds.global_db_rpo` bounds lag by pausing primary commits until a secondary catches up, trading availability for a guaranteed RPO.
- **Cloud SQL cross-region read replicas:** asynchronous, so promoting after an outage can lose recent commits, and promotion is manual. Enterprise Plus adds a designated DR replica with replica failover and a zero-data-loss switchover back ([Cloud SQL: Cross-region replicas](https://docs.cloud.google.com/sql/docs/postgres/replication/cross-region-replicas)).

Application rules are those for any replica, at larger lag: read your own writes from the writer, send lag-tolerant reads to the local replica, alert on lag ([Read Replicas](/docs/database/performance#read-replicas)). Distant users pay the round trip on writes, usually fine since most traffic is reads.

### Multiple Writers

Every region accepts writes. These databases split into two families by what happens when two regions change the same row:

| Database | How regions agree | Concurrent writes to one item | Cost of the guarantee |
| --- | --- | --- | --- |
| **Spanner** multi-region | Synchronous quorum across regions; serializable, externally consistent transactions | Ordinary transaction conflicts, as in one database | Write latency includes inter-region quorum; Google quotes 99.999% availability against 99.99% for regional ([Spanner: Instance configurations](https://docs.cloud.google.com/spanner/docs/instance-configurations)) |
| **CockroachDB** with region survival | Synchronous consensus; `SERIALIZABLE` by default | Ordinary transaction conflicts | At least three regions, and write latency rises "by at least as much as the round-trip time to the nearest region" ([CockroachDB: Survival goals](https://docs.cockroachlabs.com/docs/stable/multiregion-survival-goals)) |
| **DynamoDB global tables**, strong consistency (MRSC) | Synchronous replication to at least one other region; exactly three regions | The second writer fails with `ReplicatedWriteConflictException` and can retry | Higher write latency; no transactions or TTL; RPO of zero |
| **DynamoDB global tables**, eventual consistency (MREC, the default) | Asynchronous, "typically within a second or less" | **Last writer wins** per item, by internal timestamp | Silent loss of the earlier write; transactions atomic only in the region that ran them |
| **Azure Cosmos DB** with multiple write regions | Asynchronous | Last writer wins by `_ts` or a numeric path you choose, or a custom merge procedure with a conflicts feed | Deletes always beat inserts and replaces under last writer wins |

Sources: [DynamoDB: How global tables work](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/V2globaltables_HowItWorks.html), [Cosmos DB: Conflict resolution policies](https://learn.microsoft.com/en-us/azure/cosmos-db/conflict-resolution-policies).

Consensus databases (Spanner, CockroachDB, DynamoDB MRSC) give one logical database and charge in write latency; asynchronous multi-writer stores give fast local writes and charge in conflicts.

Last writer wins decides which write to throw away. That's fine where the later value is the right one (a display name, a last-seen timestamp), but wrong for a counter, balance, inventory level or anything computed from its previous value, because two concurrent `balance = balance - 10` updates converge to one decrement. AWS advises avoiding "non-idempotent updates such as Bookmark = Bookmark + 1, in favor of static updates such as Bookmark=25" ([DynamoDB global tables, legacy version](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/globaltables_HowItWorks.html)).

### Avoiding Conflicts Instead of Resolving Them

Better to make conflicts impossible. In rough order of preference:

- **A home region per record.** Each customer, tenant or account is written in one region at a time; others hold read copies. Local writes for most users, no conflicts, and moving a customer is a planned switchover. Same move as [cells](#cells-instead-of-active-active-regions).
- **Append, don't overwrite.** Record events or ledger entries with unique IDs and compute state from them; the merge is a union.
- **Commutative updates.** If an update must happen in two places, make its order irrelevant (a set add, a per-region counter summed on read) rather than a read-modify-write.
- **Pick a strongly consistent store for the parts that need it,** and accept its latency there only.

### Money and Idempotency

Money tolerates neither last writer wins nor lost writes, so it gets the strictest arrangement: one writer per account at a time, an append-only double-entry ledger ([Double-Entry Ledger](/docs/money/payment-states#double-entry-ledger)), and reconciliation against the processor as the source of truth ([Reconciliation](/docs/money/payment-states#reconciliation)).

Failover adds a hazard: a charge was accepted in the old region and captured by the processor, and the region failed before the idempotency record replicated. The client retries against a new region that has never seen the key. Two defenses, both needed:

- **Pass the idempotency key through to the processor,** derived from the client's ([Idempotency Beyond the API](/docs/requests/idempotency#idempotency-beyond-the-api)), so the processor deduplicates even when your regions disagree.
- **Reconcile the failover window.** Everything in the RPO window is suspect. AWS: "a data reconciliation process will be needed" after an asynchronous failover, and it "is not something that is handled by the data store itself" ([AWS: Multi-Region fundamental 2](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-2.html)). Write the job before you need it: compare the old primary's recovered data (Aurora's failover snapshot, for example) and the processor's records against the new primary, and repair by appending, never editing.

Events have the same problem: messages buffered in the failed region's queue are delayed or lost, so consumers must be idempotent and producers able to replay from the [transactional outbox](/docs/architecture/events).

## Routing and Failover

### Getting Traffic to a Region

| Mechanism | How it moves traffic | Watch for |
| --- | --- | --- |
| **DNS with health checks** (Route 53, Cloud DNS failover routing) | Answers change when a region's health check fails | Cached answers keep clients on the old region until they expire; keep TTLs short on failover records |
| **Global edge load balancer** (Google Cloud global external Application Load Balancer, Azure Front Door) | One entry point at the edge; the edge picks a healthy backend | The global layer is itself a shared dependency |
| **Client-side** (SDKs or apps holding a list of regional endpoints) | The client retries the next region | Every client version has to behave; hard to steer centrally |

Route 53 supports *active-passive* with failover routing, where "if all the primary resources are unhealthy, Route 53 begins to include only the healthy secondary resources," and *active-active* with latency or weighted records, where any healthy record can answer ([Route 53: Active-active and active-passive failover](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover-types.html)). Two surprises: when every record is unhealthy, Route 53 "reverts to considering all records healthy," and during internet partitions each location treats an endpoint as healthy when only some checkers can reach it ([Route 53: How it averts failover problems](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover-problems.html)). So a health check alone won't drain a region you want drained.

Google's global external Application Load Balancer gives clients one anycast IP and routes each request to the nearest Google Front End; cross-region failover of the global layer is something you configure, for example with Cloud DNS failover routing to regional load balancers ([Google Cloud: External Application Load Balancer overview](https://docs.cloud.google.com/load-balancing/docs/https)). Azure uses Front Door with priority routing for active-passive and latency or weighted routing for active-active ([Azure: Designing for redundancy](https://learn.microsoft.com/en-us/azure/well-architected/reliability/redundancy)).

### Failover Through the Data Plane

The recovery path should depend on as little as possible, least of all a control plane in the failed region. Several global services have single-region control planes, and AWS advises "Do not rely on the control planes of partitional services in your recovery path" ([Control Plane and Data Plane](/books/hosting-and-cloud/regions-zones-and-cells#control-plane-and-data-plane)). So:

- **Pre-provision** capacity, IAM roles, quotas and certificates in the standby region; don't create them during the event. AWS lists quota parity across regions as the first operational task ([AWS: Multi-Region fundamental 4](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-4.html)).
- **Flip something that already exists** (a health check's state, a routing control, a weight) instead of editing DNS or creating resources. Amazon Application Recovery Controller's routing controls are built for this, and its *Region switch* plans orchestrate multi-step regional failover ([ARC overview](https://docs.aws.amazon.com/r53recovery/latest/dg/what-is-route53-recovery.html)).
- **Watch from outside the region.** Canaries and alarms in the standby region measure the primary as customers see it, because "if there is a problem in the primary Region, the observability in the primary could be impaired" ([AWS: Multi-Region fundamental 4](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-4.html)).

### Avoiding Split Brain

Split brain is two regions both acting as writer, each accepting writes the other never sees. With single-writer databases it happens when the old primary returns, or never fully left, after promotion. Aurora's "write fencing" of the old primary is "a best-effort attempt," so "writes might be momentarily accepted in the old primary Region, causing split-brain issues." Its recommendations generalize ([Aurora: switchover and failover](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database-disaster-recovery.html)):

- **Stop writes to the old primary first:** take that region's writing applications offline, or fence them at the routing layer.
- **Connect through one stable writer endpoint,** not region-specific hostnames scattered through configuration.
- **Keep DNS caching short** on that endpoint (Aurora suggests a TTL "such as 5 seconds") and confirm the application picked up the change before resuming writes.

Make the rule mechanical where you can. ARC routing controls support safety rules such as "only one of your application replicas, active or standby, is enabled and in use." Consensus databases avoid split brain by requiring a majority, hence three regions: with two, neither side can tell a dead peer from a broken link.

### Failover, Failback and Who Decides

**Failover** is the unplanned move off a failing region, usually with some data loss. **Failback** is a planned return: rebuild the old region from the new primary, reconcile RPO-window writes, then switch over losslessly. Aurora lists this as a switchover use: "a zero-data-loss method to fail back to the original primary Region after a failover." Don't fail back in the same incident; schedule it once the old region has been healthy for a while.

On the decision, I follow AWS: "The failover action itself should be 100 percent automated, but the decision to activate the failover should be made by humans, usually a small number of predetermined individuals in the organization," with criteria "clearly defined and globally understood" in advance ([AWS: Multi-Region fundamental 4](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-4.html)). An asynchronous failover loses writes on purpose: a business decision. Name the deciders in the runbook, have the incident commander get them the facts (replication lag, what's failing, expected recovery in place), and let one command do the rest ([Incident Response: Roles](/docs/operations/incident-response#roles)). Automatic failover on a health check fails over on false positives and turns a brownout into data loss.

## Cells Instead of Active-Active Regions

Whole-region active-active copies every user everywhere. The alternative is **cells**: complete, independent copies of the workload, each serving a fixed subset of customers, behind a thin router. A failure, bad deploy or poison request in one cell reaches only its customers. AWS applies this across regions: shard clients so "half of the clients are aligned to Region one and half are aligned to Region two," and "by treating Regions as cells" each region writes for its own customers, with a standby elsewhere ([AWS: Multi-Region fundamental 2](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-2.html)).

That gets most of active-active's promise (every region serving, a regional failure hitting a fraction of customers) with single-writer data. Azure calls it Deployment Stamps. Design detail (partition keys, router, sizing, moving customers, shuffle sharding) is in [Cells and Shuffle Sharding](/books/hosting-and-cloud/regions-zones-and-cells#cells-and-shuffle-sharding); tenant isolation is [Multi-Tenancy](/docs/architecture/multi-tenancy).

## Data Residency

Residency pulls against resilience, which wants every region to hold everything. The usual design is a cell per jurisdiction: EU customers homed in an EU region, with their backups, replicas, logs, search indexes and support tooling there too, and failover only within the jurisdiction. The GDPR doesn't strictly require EU storage, since transfers are lawful with an adequacy decision or safeguards, but residency removes most transfer questions ([GDPR: International Transfers](/docs/compliance/gdpr#international-transfers)). Provider sovereign regions and partitions are in the Hosting & Cloud volume's [Shared Responsibility & Compliance Programs](/books/hosting-and-cloud/compliance-programs).

I'm not a lawyer; what a contract or regulator requires (storage only, or processing and access too) is a question for counsel before it becomes an architecture.

The traps are global pieces: one identity provider, a global search cluster, a central analytics pipeline, an observability vendor abroad. Map every copy of the data, not just the primary.

## Testing: Region Evacuation

Put AWS's line at the top of the runbook: "Having an untested recovery approach is equal to not having a recovery approach." The basic test is moving the operating region on purpose; AWS calls it *application rotation* and recommends building it "into your normal operating posture" ([AWS: Multi-Region fundamental 4](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-4.html)). Some regulated firms are expected to go further: Aurora's documentation cites financial regulations that "might want tier-0 systems to switch to a different Region for several months."

A region evacuation game day ([Runbooks and Game Days](/docs/operations/disaster-recovery#runbooks-and-game-days)):

1. **Announce it,** with a decision-maker from the runbook and a rollback point.
2. **Evacuate with the real runbook.** AWS: "Runbooks for testing and live events should not be different."
3. **Inject the failure, don't just reroute.** Fault injection can isolate a region, for example pausing DynamoDB global table replication with AWS Fault Injection Service ([DynamoDB: Fault injection testing](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/V2globaltables_HowItWorks.html)).
4. **Measure** detection time, decision time, time to serve from the new region, and actual data lost, against RTO and RPO.
5. **Run the reconciliation job** on the failover window and check it found what it should.
6. **Serve from the new region for a while** at full production load, to prove its capacity and quotas are real.
7. **Fail back** with a switchover, and write up the gaps like any [postmortem](/docs/operations/incident-response#the-postmortem).

## Checklist

- **A written reason for the second region:** an SLO, a residency requirement, or measured latency, with the RTO and RPO it must meet.
- **Multi-AZ done properly first,** with zone-redundant data stores and capacity to lose a zone.
- **The cheapest pattern that meets the targets,** not active-active by default.
- **A data model per store:** single writer with replicas, a home region per record, or a consensus database, chosen deliberately. Last writer wins only where the later write is the right answer.
- **Money single-writer per account,** idempotency keys passed through to processors, and a reconciliation job for the RPO window.
- **Standby region pre-provisioned:** quotas, roles, certificates, secrets and capacity in place, deployed one region at a time every release.
- **Failover by data-plane actions** (routing controls, health checks, weights), with no control-plane calls in the recovery path.
- **Split-brain guards:** writes stopped in the old region before promotion, one writer endpoint, short DNS TTLs, and a quorum of three where the database votes.
- **Named people who decide,** fully automated steps once they do, and one runbook for drills and incidents.
- **Monitoring from outside each region,** including replication lag.
- **Residency mapped for every copy:** replicas, backups, logs, search, analytics and vendors.
- **Region evacuation drilled on a schedule,** including failback, with measured RTO and RPO.

## References

**Reference**

- [AWS: Multi-Region fundamental 1: Understanding the requirements](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-1.html), single region first, the twofold cost, and detection and recovery timing
- [AWS: Multi-Region fundamental 2: Understanding the data](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-2.html), availability versus consistency, reconciliation after asynchronous failover, and regions as cells
- [AWS: Multi-Region fundamental 4: Operational readiness](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-4.html), quota parity, observing from outside the region, humans decide and automation acts, and testing
- [AWS: Disaster recovery options in the cloud](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html), backup and restore, pilot light, warm standby, multi-site active/active
- [Azure Well-Architected: Designing for redundancy](https://learn.microsoft.com/en-us/azure/well-architected/reliability/redundancy), active-active and active-passive variants, Deployment Stamps, and global routing choices
- [Google Cloud: Disaster recovery planning guide](https://docs.cloud.google.com/architecture/dr-scenarios-planning-guide), cold, warm and hot patterns and regular testing
- [Amazon Aurora Global Database](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database.html), one primary and up to 10 secondary regions, sub-second typical replication
- [Aurora Global Database: switchover and failover](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database-disaster-recovery.html), RPO behavior, best-effort write fencing, split-brain precautions, failback by switchover, and `rds.global_db_rpo`
- [Cloud SQL: Cross-region read replicas](https://docs.cloud.google.com/sql/docs/postgres/replication/cross-region-replicas), asynchronous replication, manual promotion, and DR replicas
- [DynamoDB: How global tables work](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/V2globaltables_HowItWorks.html), MREC last writer wins, MRSC with three regions and `ReplicatedWriteConflictException`, transactions, and fault injection
- [DynamoDB: Global tables, legacy version](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/globaltables_HowItWorks.html), avoiding non-idempotent updates across regions
- [Spanner: Instance configurations](https://docs.cloud.google.com/spanner/docs/instance-configurations), multi-region quorum, external consistency, and 99.999% availability
- [CockroachDB: Multi-region survival goals](https://docs.cockroachlabs.com/docs/stable/multiregion-survival-goals), three regions for region survival and the write latency it costs
- [CockroachDB: Serializable transactions](https://docs.cockroachlabs.com/docs/stable/demo-serializable), `SERIALIZABLE` as the default isolation
- [Azure Cosmos DB: Conflict resolution policies](https://learn.microsoft.com/en-us/azure/cosmos-db/conflict-resolution-policies), last writer wins, custom merge procedures and the conflicts feed
- [Route 53: Active-active and active-passive failover](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover-types.html), failover routing and health-checked records
- [Route 53: How it averts failover problems](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover-problems.html), all-unhealthy fallback and partition behavior
- [Amazon Application Recovery Controller](https://docs.aws.amazon.com/r53recovery/latest/dg/what-is-route53-recovery.html), routing controls with safety rules, Region switch, and readiness checks kept off the critical path
- [Google Cloud: External Application Load Balancer overview](https://docs.cloud.google.com/load-balancing/docs/https), global anycast addresses and configuring failover of the global layer
- [Azure Front Door overview](https://learn.microsoft.com/en-us/azure/frontdoor/front-door-overview), a global edge entry point with health probes across origins
