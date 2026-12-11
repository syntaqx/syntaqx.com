+++
title = "Multi-Region & Active-Active"
nav_title = "Multi-Region"
description = "When a second region earns its cost, the four DR patterns, single-writer versus multi-writer data, failover without split brain, cells, and region drills."
category = "Architecture"
order = 210
tags = ["architecture", "multi-region", "active-active", "disaster-recovery", "replication", "reliability"]
aliases = ["multi-region", "active-active"]
+++

Running in a second region sounds like the obvious answer to "what if the region goes down?" It's an expensive one. Every component now exists twice, every write has to reach a place hundreds or thousands of kilometers away, and the failover path is code that only runs on the worst day of the year. AWS's multi-Region guidance puts the bill plainly: "A typical multi-Region architecture can incur a cost that's twice as large as a single-Region approach," and its first piece of key guidance is that "most availability and continuity of operations goals can be met within a single Region" ([AWS: Multi-Region fundamental 1](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-1.html)).

This page is the application side: deciding whether you need a second region, choosing a pattern, the data problem that decides everything else, routing and failover, and how to prove any of it works. Recovery targets, backups and the DR strategy table are in [Disaster Recovery](/docs/operations/disaster-recovery); what regions, zones and cells physically are, and why their boundaries leak, is the Hosting & Cloud volume's [Regions, Zones, Cells & Quotas](/books/hosting-and-cloud/regions-zones-and-cells).

## Multi-AZ First

My default: **multiple availability zones in one region, and a second region only when something specific demands it.** Zones are separate buildings close enough for synchronous replication, so a zone-redundant managed database survives a building failure with no data loss and no application changes. A second region is asynchronous by physics, which means data loss, conflict handling or added write latency, and that is an application change.

Three things justify the second region:

- **An SLO a single region can't meet.** At 99.99%, the error budget is about 4 minutes a month ([SLOs & Error Budgets](/docs/operations/slos#setting-targets)). AWS's arithmetic: it "can take at least 5 minutes to detect a failure and another 10 minutes for an operator to engage," and "it's not unusual to take 30 to 45 minutes to recover from a single issue." If waiting out a regional event blows the budget, you need somewhere else to go. If your RTO is hours, AWS's advice is that "it might be a better approach to wait for a Regional disruption to the application to be remediated within the affected Region."
- **A regulator or contract that pins data to a place.** Data residency usually means *more* regions, each holding its own users' data, not one system replicated everywhere. See [Data Residency](#data-residency).
- **Latency for users far from your region.** A user on another continent pays the round trip on every request. Static content belongs on a CDN first; regional read replicas or regional stacks come after a measurement says the CDN isn't enough.

"We might need it someday" is not on the list. A region you add without one of these reasons is a second system to patch, deploy, monitor and pay for, with a failover path nobody has exercised.

## Patterns in Order of Cost

The names are AWS's ([Disaster recovery options in the cloud](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html)); [Disaster Recovery](/docs/operations/disaster-recovery#strategies) has the table of what runs where and how long recovery takes. Other providers use other words for the same ladder: Google Cloud calls its DR patterns "cold, warm, or hot" ([Google Cloud: DR planning guide](https://docs.cloud.google.com/architecture/dr-scenarios-planning-guide)), and Azure's Well-Architected guidance splits active-passive into a *warm spare* and a *cold spare* and active-active into *at capacity* and *overprovisioned* ([Azure: Designing for redundancy](https://learn.microsoft.com/en-us/azure/well-architected/reliability/redundancy)).

| Pattern | What the second region costs you | What it asks of the application |
| --- | --- | --- |
| **Backup and restore** | Storage for copied backups | Nothing, beyond infrastructure as code that can target another region |
| **Pilot light** | Replicated data, core infrastructure provisioned but off | A tested scale-up and cutover runbook |
| **Warm standby** | A scaled-down working copy | The same, plus deploying to two regions every release |
| **Active-active** | Full capacity in each region, serving traffic | Routing, conflict handling, idempotency and reconciliation everywhere |

AWS's guidance is that "most workloads that use a multi-Region approach for resilience won't require an active-active approach," because active-active means the workload "has to be rewritten to handle intelligent routing to Regions, establish session affinity, ensure idempotent transactions, and handle potential conflicts" ([AWS: Multi-Region fundamental 2](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-2.html)). Climb the ladder one rung at a time, and only as far as the RTO and RPO require.

Read-only traffic is the exception. Static pages, product catalogs and public content can be active-active cheaply because there's nothing to conflict: serve them from a CDN with origin failover, or deploy stateless compute in each region behind latency routing.

## Data Is the Hard Part

Compute is easy to copy. Data isn't, because the regions are far enough apart that keeping them in agreement costs time. AWS states the tradeoff directly: "By definition, a multi-Region architecture includes network partitions between Regions, so you have to choose between availability and consistency." Asynchronous replication keeps writes fast and loses whatever hadn't crossed when the primary fails; synchronous replication loses nothing and adds the inter-region round trip to every write, which AWS describes as write latency that "increases by an order of magnitude." Neither can be retrofitted quietly: both change how the application behaves.

### Single Writer, Replicas Elsewhere

One region takes writes; the others hold asynchronous copies that serve local reads and can be promoted. This is the default I'd reach for, because it keeps the database's normal transaction semantics and makes conflicts impossible by construction.

- **Amazon Aurora Global Database:** one primary region and up to 10 read-only secondary regions, replicated "with latency typically under a second." A *switchover* moves the primary while everything is healthy with "no data loss"; a *failover* recovers from an outage with an RPO "typically ... measured in seconds," and the old primary's unreplicated writes survive only in a snapshot Aurora tries to take when that region returns ([Aurora Global Database](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database.html); [switchover and failover](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database-disaster-recovery.html)). On Aurora PostgreSQL, `rds.global_db_rpo` sets an upper bound on lag by pausing commits on the primary until a secondary catches up, which trades availability for a guaranteed RPO.
- **Cloud SQL cross-region read replicas:** replication is asynchronous, so promoting a replica after an outage can lose recent commits, and promotion is a manual step. The Enterprise Plus edition adds a designated DR replica with replica failover and a zero-data-loss switchover back ([Cloud SQL: Cross-region replicas](https://docs.cloud.google.com/sql/docs/postgres/replication/cross-region-replicas)).

The application rules are the ones for any replica, at larger lag: read your own writes from the writer, send lag-tolerant reads to the local replica, and alert on replication lag ([Read Replicas](/docs/database/performance#read-replicas)). Users far from the writer pay the round trip on every write, which is usually acceptable because most traffic is reads.

### Multiple Writers

Every region accepts writes. The databases that do this fall into two families, and the difference is what happens when two regions change the same row.

| Database | How regions agree | Concurrent writes to one item | Cost of the guarantee |
| --- | --- | --- | --- |
| **Spanner** multi-region | Synchronous quorum across regions; serializable, externally consistent transactions | Ordinary transaction conflicts, as in one database | Write latency includes inter-region quorum; Google quotes 99.999% availability against 99.99% for regional ([Spanner: Instance configurations](https://docs.cloud.google.com/spanner/docs/instance-configurations)) |
| **CockroachDB** with region survival | Synchronous consensus; `SERIALIZABLE` by default | Ordinary transaction conflicts | At least three regions, and write latency rises "by at least as much as the round-trip time to the nearest region" ([CockroachDB: Survival goals](https://docs.cockroachlabs.com/docs/stable/multiregion-survival-goals)) |
| **DynamoDB global tables**, strong consistency (MRSC) | Synchronous replication to at least one other region; exactly three regions | The second writer fails with `ReplicatedWriteConflictException` and can retry | Higher write latency; no transactions or TTL; RPO of zero |
| **DynamoDB global tables**, eventual consistency (MREC, the default) | Asynchronous, "typically within a second or less" | **Last writer wins** per item, by internal timestamp | Silent loss of the earlier write; transactions atomic only in the region that ran them |
| **Azure Cosmos DB** with multiple write regions | Asynchronous | Last writer wins by `_ts` or a numeric path you choose, or a custom merge procedure with a conflicts feed | Deletes always beat inserts and replaces under last writer wins |

Sources: [DynamoDB: How global tables work](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/V2globaltables_HowItWorks.html), [Cosmos DB: Conflict resolution policies](https://learn.microsoft.com/en-us/azure/cosmos-db/conflict-resolution-policies).

The consensus databases (Spanner, CockroachDB, DynamoDB MRSC) give you one logical database and charge for it in write latency. The asynchronous multi-writer stores give you fast local writes and charge for it in conflicts. Last writer wins is a policy for deciding which write to throw away. It's fine for a user's display name or a last-seen timestamp, where the later value is the right one. It is wrong for a counter, a balance, an inventory level or anything computed from its previous value, because two concurrent `balance = balance - 10` updates converge to one decrement. AWS's own advice for global tables is to avoid "non-idempotent updates such as Bookmark = Bookmark + 1, in favor of static updates such as Bookmark=25" ([DynamoDB global tables, legacy version](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/globaltables_HowItWorks.html)).

### Avoiding Conflicts Instead of Resolving Them

The cheapest conflict is the one that can't happen. Ways to get there, roughly in order of preference:

- **A home region per record.** Each customer, tenant or account is written in exactly one region at a time, and the others hold read copies. This is single-writer per partition: you get local writes for most users and no conflicts, and moving a customer is a planned switchover. It's the same move as [cells](#cells-instead-of-active-active-regions).
- **Append, don't overwrite.** Record events or ledger entries with unique IDs and compute state from them. Two regions appending different entries don't conflict; the merge is a union.
- **Commutative updates.** If an update must happen in two places, make it one whose order doesn't matter (a set add, a per-region counter summed on read) rather than a read-modify-write.
- **Pick a strongly consistent store for the parts that need it,** and accept its latency there only.

### Money and Idempotency

Money doesn't tolerate last writer wins or lost writes, so it gets the strictest arrangement in the system: one writer per account at a time, a double-entry ledger that only appends ([Double-Entry Ledger](/docs/money/payment-states#double-entry-ledger)), and reconciliation against the processor as the source of truth for what happened ([Reconciliation](/docs/money/payment-states#reconciliation)).

Failover adds a specific hazard. A charge request was accepted in the old region, the processor captured it, and the region failed before the idempotency record replicated. The client retries against the new region, which has never seen the key. Two defenses, both needed:

- **Pass the idempotency key through to the processor,** derived from the client's ([Idempotency Beyond the API](/docs/requests/idempotency#idempotency-beyond-the-api)), so the processor deduplicates even when your regions disagree.
- **Reconcile the failover window.** Everything in the RPO window is suspect. AWS is explicit that "a data reconciliation process will be needed" after an asynchronous failover and that it "is not something that is handled by the data store itself" ([AWS: Multi-Region fundamental 2](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-2.html)). Write the reconciliation job before you need it: compare the old primary's recovered data (Aurora's failover snapshot, for example) and the processor's records against the new primary, and repair by appending, never by editing.

Events have the same problem: messages buffered in the failed region's queue are delayed or lost, so consumers must be idempotent and producers must be able to replay from the [transactional outbox](/docs/architecture/events).

## Routing and Failover

### Getting Traffic to a Region

| Mechanism | How it moves traffic | Watch for |
| --- | --- | --- |
| **DNS with health checks** (Route 53, Cloud DNS failover routing) | Answers change when a region's health check fails | Cached answers keep sending clients to the old region until they expire, so keep TTLs short on failover records |
| **Global edge load balancer** (Google Cloud global external Application Load Balancer, Azure Front Door) | One entry point at the edge; the edge picks a healthy backend | The global layer is itself a shared dependency |
| **Client-side** (SDKs or apps holding a list of regional endpoints) | The client retries the next region | Every client version has to behave; hard to steer centrally |

Route 53 supports both shapes: *active-passive* with the failover routing policy, where "if all the primary resources are unhealthy, Route 53 begins to include only the healthy secondary resources," and *active-active* with latency or weighted records, where any healthy record can answer ([Route 53: Active-active and active-passive failover](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover-types.html)). Two behaviors surprise people: when every record is unhealthy, Route 53 "reverts to considering all records healthy," and during internet partitions each location treats an endpoint as healthy when only some checkers can reach it ([Route 53: How it averts failover problems](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover-problems.html)). Both are sensible defaults that mean a health check alone won't drain a region you want drained.

Google's global external Application Load Balancer gives clients one anycast IP and routes each request to the Google Front End closest to the client; cross-region failover of the global layer itself is something you configure, for example with Cloud DNS failover routing to regional load balancers ([Google Cloud: External Application Load Balancer overview](https://docs.cloud.google.com/load-balancing/docs/https)). Azure's guidance uses Front Door with priority routing for active-passive and latency or weighted routing for active-active ([Azure: Designing for redundancy](https://learn.microsoft.com/en-us/azure/well-architected/reliability/redundancy)).

### Failover Through the Data Plane

The recovery path should depend on as little as possible, and least of all on a control plane that might be in the failed region. The Hosting & Cloud volume covers why: several global services have their control plane in a single region, and AWS's own advice is "Do not rely on the control planes of partitional services in your recovery path" ([Control Plane and Data Plane](/books/hosting-and-cloud/regions-zones-and-cells#control-plane-and-data-plane)). In practice:

- **Pre-provision** the capacity, IAM roles, quotas and certificates in the standby region; don't plan to create them during the event. AWS lists quota parity across regions as the first operational task ([AWS: Multi-Region fundamental 4](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-4.html)).
- **Flip something that already exists** (a health check's state, a routing control, a weight) instead of editing DNS records or creating resources. Amazon Application Recovery Controller's routing controls are built for this, and its *Region switch* plans orchestrate a multi-step regional failover ([ARC overview](https://docs.aws.amazon.com/r53recovery/latest/dg/what-is-route53-recovery.html)).
- **Watch from outside the region.** Canaries and alarms in the standby region measure the primary as customers see it, because "if there is a problem in the primary Region, the observability in the primary could be impaired" ([AWS: Multi-Region fundamental 4](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-4.html)).

### Avoiding Split Brain

Split brain is two regions both believing they're the writer, each accepting writes the other will never see. With single-writer databases it happens when the old primary comes back, or never fully went away, after you promoted the replica. Aurora names the risk in its own failover docs: its "write fencing" of the old primary is "a best-effort attempt," so "writes might be momentarily accepted in the old primary Region, causing split-brain issues." Its recommendations are the general ones ([Aurora: switchover and failover](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database-disaster-recovery.html)):

- **Stop writes to the old primary first:** take the writing applications in that region offline, or fence them at the routing layer.
- **Connect through one stable writer endpoint,** not region-specific hostnames scattered through configuration.
- **Keep DNS caching short** on that endpoint (Aurora suggests a TTL "such as 5 seconds") and confirm the application has picked up the change before resuming writes.

Make the rule mechanical where you can. ARC routing controls support safety rules such as "only one of your application replicas, active or standby, is enabled and in use." Consensus databases avoid split brain by requiring a majority, which is why they need three regions: with two, neither side can tell a dead peer from a broken link.

### Failover, Failback and Who Decides

**Failover** is the unplanned move away from a failing region, usually with some data loss. **Failback** is the return, and it's a planned operation with its own risks: the old region has to be rebuilt from the new primary, the RPO-window writes reconciled, and then traffic moved back with a switchover that loses nothing. Aurora's documentation lists exactly this as a use for switchover: "a zero-data-loss method to fail back to the original primary Region after a failover." Don't fail back in the same incident; run it as a scheduled change once the old region has been healthy for a while.

AWS's guidance on the decision is the one I follow: "The failover action itself should be 100 percent automated, but the decision to activate the failover should be made by humans, usually a small number of predetermined individuals in the organization," with criteria "clearly defined and globally understood" in advance ([AWS: Multi-Region fundamental 4](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-4.html)). A regional failover with asynchronous data loses writes on purpose, and that's a business decision. Name the people who can make it in the runbook, make the incident commander's job to get them the facts (replication lag, what's failing, expected recovery in place), and let one command do the rest ([Incident Response: Roles](/docs/operations/incident-response#roles)). Automatic regional failover on a health check is a way to fail over on a false positive and turn a brownout into data loss.

## Cells Instead of Active-Active Regions

Whole-region active-active makes every region a full copy of every user. The alternative is to split users into **cells**: complete, independent copies of the workload, each serving a fixed subset of customers, with a thin router in front. A failure, bad deploy or poison request in one cell reaches only that cell's customers. AWS's multi-Region guidance points at the same move across regions: shard clients so "half of the clients are aligned to Region one and half are aligned to Region two," and "by treating Regions as cells" each region is the writer for its own customers, with a standby elsewhere for failover ([AWS: Multi-Region fundamental 2](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-2.html)).

That gets most of what active-active promises (every region serving traffic, a regional failure affecting a fraction of customers) while keeping single-writer data. Azure calls the same idea Deployment Stamps. The design detail (partition keys, router, sizing, moving customers between cells, shuffle sharding) is in [Cells and Shuffle Sharding](/books/hosting-and-cloud/regions-zones-and-cells#cells-and-shuffle-sharding); the tenant isolation side is [Multi-Tenancy](/docs/architecture/multi-tenancy).

## Data Residency

Residency is the reason for multi-region that pulls in the opposite direction from resilience. Resilience wants every region to hold everything; residency wants a customer's data to stay where it belongs. The usual design is a cell per jurisdiction: EU customers homed in an EU region, with their backups, replicas, logs, search indexes and support tooling there too, and failover only to another region in the same jurisdiction. Under the GDPR, keeping data in the EU isn't strictly required, since transfers are lawful with an adequacy decision or safeguards, but residency removes most of the transfer questions ([GDPR: International Transfers](/docs/compliance/gdpr#international-transfers)). Provider sovereign regions and partitions are covered in the Hosting & Cloud volume's [Shared Responsibility & Compliance Programs](/books/hosting-and-cloud/compliance-programs).

I'm not a lawyer; what a contract or regulator actually requires (storage only, or processing and access too) is a question for counsel before it becomes an architecture.

The traps are the global pieces: a single identity provider, a global search cluster, a central analytics pipeline, an observability vendor in another country. Map every copy of the data, not just the primary database.

## Testing: Region Evacuation

AWS's line is the one to put at the top of the runbook: "Having an untested recovery approach is equal to not having a recovery approach." The basic test is to move the application's operating region on purpose; AWS calls it *application rotation* and recommends building that ability "into your normal operating posture" ([AWS: Multi-Region fundamental 4](https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/fundamental-4.html)). Some regulated firms are expected to go further: Aurora's documentation cites financial regulations that "might want tier-0 systems to switch to a different Region for several months."

A region evacuation game day ([Runbooks and Game Days](/docs/operations/disaster-recovery#runbooks-and-game-days)):

1. **Announce it,** with a decision-maker from the runbook and a rollback point.
2. **Evacuate with the real runbook.** AWS's rule: "Runbooks for testing and live events should not be different."
3. **Inject the failure, don't just reroute.** A clean switchover doesn't test the messy case. Fault injection can isolate a region, for example pausing DynamoDB global table replication with AWS Fault Injection Service ([DynamoDB: Fault injection testing](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/V2globaltables_HowItWorks.html)).
4. **Measure** detection time, decision time, time to serve from the new region, and the actual data lost against RTO and RPO.
5. **Run the reconciliation job** on the failover window and check that it found what it should.
6. **Serve from the new region for a while,** at full production load, to prove its capacity and quotas are real.
7. **Fail back** with a switchover, and write up the gaps like any [postmortem](/docs/operations/incident-response#the-postmortem).

## Checklist

- **A written reason for the second region:** an SLO, a residency requirement, or measured latency, with the RTO and RPO it has to meet.
- **Multi-AZ done properly first,** with zone-redundant data stores and enough capacity to lose a zone.
- **The cheapest pattern that meets the targets,** not active-active by default.
- **A data model per store:** single writer with replicas, a home region per record, or a consensus database, chosen deliberately. Last writer wins only for values where the later write is the right answer.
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
