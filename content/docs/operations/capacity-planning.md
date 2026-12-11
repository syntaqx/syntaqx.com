+++
title = "Capacity Planning"
description = "Forecasting organic and launch demand, headroom to lose a zone, finding the bottleneck, autoscaling's limits, cloud quotas, commitments and quarterly reviews."
category = "Operations"
order = 1239
tags = ["capacity", "reliability", "operations", "autoscaling", "quotas"]
+++

Capacity planning answers one question ahead of time: when demand arrives, will there be enough of the thing it runs out of first? Google's SRE book defines the job as making sure there is "sufficient capacity and redundancy to serve projected future demand" at the availability the service needs, and lists three mandatory parts: an organic demand forecast "which extends beyond the lead time required for acquiring capacity", inorganic demand folded into that forecast, and "regular load testing of the system to correlate raw capacity (servers, disks, and so on) to service capacity" ([SRE Book: Introduction](https://sre.google/sre-book/introduction/)). The rest of this page is those three parts, plus the limits that the cloud adds: autoscaling that lags, databases that don't scale writes, and quotas that say no.

The elastic cloud doesn't remove the job. It moves it: from buying servers months ahead to knowing your quotas, your scale-up time, your database ceiling and the date of the next launch.

## Organic and Inorganic Demand

The SRE book splits growth in two ([Introduction](https://sre.google/sre-book/introduction/)):

| Kind | Where it comes from | How to forecast it |
| --- | --- | --- |
| **Organic** | "Natural product adoption and usage by customers" | Extrapolate from metrics: the trend in peak load, by week and by season |
| **Inorganic** | "Feature launches, marketing campaigns, or other business-driven changes" | Ask: a calendar of launches, campaigns, migrations, big customers onboarding |

Organic growth is a curve you can fit. Inorganic growth is a date someone else knows, which is why capacity planning is partly a conversation with product, marketing and sales, not only a query. A campaign email to every customer, a partner integration going live, a large tenant importing five years of history, or a batch job moved to the top of the hour are all inorganic demand, and none of them shows up in last month's graph.

Seasonality is the organic curve's shape within a year: retail peaks, tax deadlines, open enrollment, the start of a school term, month-end close. Forecast from the same week last year, not last week, and keep enough history to do it.

## Forecast From Metrics

The forecast needs the right series, enough history, and a horizon longer than your lead time.

- **Forecast the peak, not the average.** Capacity fails at the busiest five minutes. Track the daily or weekly peak of the load signal and fit the trend to that.
- **Forecast in the unit the bottleneck consumes.** Google's overload chapter warns against modeling capacity in queries per second because "different queries can have vastly different resource requirements," and recommends measuring "capacity directly in available resources" instead, CPU being a good signal in most cases ([SRE Book: Handling Overload](https://sre.google/sre-book/handling-overload/)). Requests per second is the demand; CPU-seconds, connections, IOPS or rows written per second is what runs out.
- **Keep the history.** Prometheus keeps 15 days by default (`--storage.tsdb.retention.time`, [storage docs](https://prometheus.io/docs/prometheus/latest/storage/)), which can't show a seasonal peak. My default: downsample the few capacity series into long-term storage and keep them for at least a year and a half, so last year's peak is still there when this year's approaches.
- **Horizon past the lead time.** If a quota increase, a reserved-capacity request or a database migration takes six weeks, a four-week forecast is too short to act on.

A linear fit of daily peaks is a reasonable first model. In PromQL, with a [recording rule](/docs/observability/metrics#recording-rules-and-pre-aggregation) for the request rate, `max_over_time` gives the daily peak and `predict_linear` fits it "using simple linear regression" ([Prometheus functions](https://prometheus.io/docs/prometheus/latest/querying/functions/)):

```promql
# Daily peak of the request rate
max_over_time(job:http_requests:rate5m[1d])

# Where that peak is heading 90 days out, fitted on the last 90 daily peaks
predict_linear(max_over_time(job:http_requests:rate5m[1d])[90d:1d], 90 * 86400)
```

A straight line is wrong for anything seasonal or growing on a curve, and it is still more forecast than most teams have. Add inorganic events on top as known steps. Spreadsheets work for the arithmetic, with the SRE book's caveat that they "suffer severely from scalability problems and have limited error-checking abilities" once the plan spans many services ([SRE Book: Software Engineering in SRE](https://sre.google/sre-book/software-engineering-in-sre/)).

## Find the Bottleneck Resource

Capacity is set by the first thing to saturate, and it's rarely the thing on the dashboard. Walk every resource on the request path with the [USE method](/docs/observability/metrics#what-to-measure-golden-signals-red-and-use): utilization, saturation and errors for each CPU, memory, disk, connection pool, worker pool, queue and downstream rate limit. Brendan Gregg's notes on reading it: "high utilization (eg, beyond 70%) can begin to be a problem" because queueing grows, and "100% utilization is usually a sign of a bottleneck" ([The USE Method](https://www.brendangregg.com/usemethod.html)).

Little's Law sizes the pools and the concurrency on that path. The average number of items in a system equals the arrival rate times the average time each spends there, `L = λW`, and it "holds under remarkably general conditions" ([Little, 2011](https://projectproduction.org/journal/reprint-littles-law-as-viewed-on-its-50th-anniversary/)). At 2,000 requests per second and 50 ms of database time per request, there are on average 100 queries in flight; a pool of 40 connections is the bottleneck before the database's CPU is. The same arithmetic warns that when latency doubles under load, concurrency doubles with it, which is how a slow dependency exhausts a pool that was sized for a good day. Pool sizing itself is [Connections and Pooling](/docs/database/performance#connections-and-pooling).

Limits you don't control count too: a payment provider's rate limit, an email provider's sending quota, a third-party API plan. Your capacity is the smallest of them.

## Load Tests Are the Capacity Model

A forecast says how much demand is coming; a load test says how much the system can serve. The second number comes from a [breakpoint test](/docs/quality/load-testing#test-types) on a production-like environment: raise load until the budget breaks, record what saturated first, fix it if it's cheap, and test again. The result is a capacity per unit of infrastructure (requests per second per pod at the SLO, writes per second per database instance), which turns the forecast into a count of things to provision. How to run the tests honestly is [Load & Performance Testing](/docs/quality/load-testing#capacity-planning).

Re-run the model after anything that changes the cost of a request: a new feature on a hot path, a framework upgrade, an ORM change, a new index or a removed cache. The SRE book's point is that the correlation from raw capacity to service capacity is something you measure regularly, not once.

## Headroom and Zone Loss

Headroom is the gap between forecast peak and what you can serve, and it has two jobs: absorbing forecast error and surviving failure.

**Survive losing a zone at peak.** With N zones, the remaining N-1 must carry the whole peak. Across three zones that means each zone carries half the peak when one is gone, so the fleet is provisioned at 1.5 times peak and runs at about 67% of its capacity on the busiest normal day. Across two zones it's twice peak and 50%. That's N+1. Google plans some services at N+2: Auxon's example intent is "I want to meet service Foo's demand in each geographic region, and have N + 2 redundancy," with the caution that N+2 is a per-service decision, not a universal rule ([SRE Book: Software Engineering in SRE](https://sre.google/sre-book/software-engineering-in-sre/)). N+2 covers a zone that's down for maintenance or a bad deploy when a second one fails. Zone and region layout is [Multi-Region & Active-Active](/docs/architecture/multi-region#multi-az-first).

**My default:** N+1 zones for every service, sized so that at forecast peak with one zone lost, no resource is above about 70% utilization. N+2 only for the services whose SLO can't survive a deploy going wrong during a zone outage. The 70% line is Gregg's queueing warning above, applied to the worst case rather than the average.

The capacity to fail over must exist before the failover. AWS's reliability guidance notes that failed or inaccessible resources still count against quotas until terminated, so plan quota for "the overlap of inaccessible resources and their replacements," with an example buffer of 15%, and consider On-Demand Capacity Reservations to hold capacity ahead of a failover ([AWS Well-Architected REL01-BP06](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_manage_service_limits_suff_buffer_limits.html)).

## Autoscaling and Its Limits

Autoscaling handles the daily curve. It doesn't replace the plan, because it has a ceiling and a delay. The Kubernetes mechanics and `minReplicas` are [Kubernetes Operations](/docs/operations/kubernetes#autoscaling); the provider machinery is the Hosting & Cloud volume's [Autoscaling & Cost](/books/hosting-and-cloud/autoscaling-and-cost).

- **Scale-up lag is a chain.** The metric has to move, the controller has to notice, a pod has to start and become ready, and if the cluster is full, a node has to be provisioned first. The Kubernetes HPA checks metrics every 15 seconds by default and, by default, adds at most 100% of current pods or 4 pods per 15 seconds, whichever is more ([HPA docs](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/)). A spike that doubles in less time than that chain takes is served by whatever was already running.
- **Cold starts.** Instances and pods that load large images, warm caches or JIT-compile serve slowly at first. AWS offers warm pools of pre-initialized instances for applications "that have exceptionally long boot times"; when the pool is depleted, instances launch cold, and cold starts can also happen "if an Availability Zone is out of capacity" ([EC2 Auto Scaling warm pools](https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-warm-pools.html)). Scheduled scaling ahead of a known peak beats reactive scaling during it.
- **The database doesn't autoscale writes.** Stateless tiers scale out; the primary database usually can't. In Aurora, each cluster has one primary that "performs all of the data modifications," and up to 15 replicas that support "only read operations" ([Aurora DB clusters](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Aurora.Overview.html)). Read replicas scale reads ([Read Replicas](/docs/database/performance#read-replicas)); write capacity grows by a bigger instance, and on RDS some modifications "result in downtime because Amazon RDS must reboot your DB instance" ([Modifying an RDS instance](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Overview.DBInstance.Modifying.html)). Scaling out the app tier also multiplies connections against the database. Plan the primary's headroom separately and longer ahead; the operational side is [Postgres Operations](/docs/database/postgres-operations#connections-replicas-and-failover).
- **Max replicas is a capacity decision.** Set it from the downstream limits (database connections, third-party rate limits), not from the budget alone, or the autoscaler will happily scale the app into the database's ceiling.

## Quotas and Service Limits Are Capacity

A cloud quota is capacity you don't have until someone approves it, and it fails exactly when you scale. AWS reports hitting a per-Region instance limit as `InstanceLimitExceeded`; a different error, `InsufficientInstanceCapacity`, means "AWS does not currently have enough available On-Demand capacity" for the request ([EC2 launch troubleshooting](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/troubleshooting-launch.html)). The first is permission and the second is hardware; the Hosting & Cloud volume's [Capacity Is Not Quota](/books/hosting-and-cloud/regions-zones-and-cells#capacity-is-not-quota) and [Quotas as Protection](/books/hosting-and-cloud/regions-zones-and-cells#quotas-as-protection) explain how providers set and grant both.

- **Request increases ahead, with the forecast.** On AWS, "smaller increases are usually automatically approved while larger requests are submitted to Support," which "can approve, deny, or partially approve your requests" ([Requesting a quota increase](https://docs.aws.amazon.com/servicequotas/latest/userguide/request-quota-increase.html)). On Google Cloud, "most quota adjustment requests are evaluated by automated systems," some go to human reviewers, and fixed system limits "cannot be increased or decreased" ([Google Cloud quotas overview](https://docs.cloud.google.com/docs/quotas/overview)). Neither states a turnaround time, so treat the lead time as unknown and ask weeks before a launch, not the morning of it.
- **Track quota as a capacity series.** Usage against each quota that matters (vCPUs per instance family, IPs, load balancers, API rate limits, managed database connections) on the same dashboard as utilization, with an alert well before the limit.
- **Design around fixed limits.** A limit that can't be raised is an architecture constraint: shard across accounts or projects, batch API calls, or split into [cells](/docs/architecture/multi-region#cells-instead-of-active-active-regions).
- **Quota in the failover region too.** A standby region with default quotas isn't a standby ([Multi-Region & Active-Active](/docs/architecture/multi-region#routing-and-failover)).

## Reserved Capacity and Commitments

Two different things get called "reserved", and only one of them reserves anything. AWS's comparison table is explicit: On-Demand Capacity Reservations hold "capacity reserved in a specific Availability Zone" with "no billing discount"; Savings Plans and Regional Reserved Instances provide a billing discount with "no capacity reserved"; zonal Reserved Instances do both, for a one- or three-year term ([EC2 Capacity Reservations](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-capacity-reservations.html)). Capacity Reservations can be combined with Savings Plans for the discount, and active, unused reservations still count toward On-Demand quota.

- **Commit to the floor.** Discount commitments are a cost decision for the steady baseline the forecast is confident in ([Cost & FinOps](/docs/operations/cost-and-finops#the-levers-that-actually-matter)); the provider side is [Commitments & Marketplaces](/books/hosting-and-cloud/commitments-and-marketplaces).
- **Reserve for the failure and the event.** Capacity reservations are insurance for instance types that run short, for the failover headroom above, and for a known event date. They cost the on-demand rate whether used or not, so reserve for a window, then release.
- **On-demand for the rest.** The daily curve above the floor, scaled automatically.

## Capacity for Events

A launch is inorganic demand with a date, and the date is the advantage. The SRE book's launch checklist asks three capacity questions: "Is this launch tied to a press release, advertisement, blog post, or other form of promotion?", "How much traffic and rate of growth do you expect during and after the launch?" and "Have you obtained all the compute resources needed to support your traffic?" It also warns that some launches saw spikes "up to 15 times higher than initially estimated" ([SRE Book: Reliable Product Launches at Scale](https://sre.google/sre-book/reliable-product-launches/)).

A launch review covers:

- **The demand estimate, with a range.** Expected, and a pessimistic multiple of it. The SRE book notes usage can spike at launch and subside within days, so plan for the spike and the plateau separately.
- **A load test at the pessimistic number,** on the paths the launch exercises, including the database writes it creates.
- **Pre-scaled infrastructure and approved quotas** before the event, scaled back down afterward on a date someone owns.
- **A gradual rollout** behind a [feature flag](/docs/delivery/feature-flags#progressive-rollout), one region or a percentage at a time, with a kill switch for the expensive parts.
- **A plan for more demand than capacity.** When the peak is many times anything worth provisioning (an on-sale, a drop, an enrollment window), admit users at the rate the system serves and queue the rest: [Waiting Rooms & Admission Control](/docs/architecture/admission-control). [Rate limits](/docs/requests/rate-limiting) and load shedding back it up.
- **People watching.** Who's on call, which dashboards, and the abort criteria, agreed before the event ([On-Call & Runbooks](/docs/operations/on-call)).

Infrastructure that a launch adds gets its cost and capacity estimate in the [design doc](/docs/development/design-docs), while the design can still change.

## Review Quarterly

Capacity drifts quietly: code gets slower, a customer grows, a quota stays where it was set. A quarterly review keeps the plan honest, and it fits alongside the quarterly [SLO review](/docs/operations/slos#setting-targets).

1. **Compare last quarter's forecast to what happened,** and say why it missed. A forecast that's never scored never improves.
2. **Refresh the forecast** past the longest lead time, with the inorganic calendar for the next two quarters from product, marketing and sales.
3. **Re-check the bottleneck** with a recent breakpoint test, and update capacity per unit.
4. **Recompute headroom with a zone lost** for every tier, the database primary separately.
5. **Review quotas** against forecast peak plus failover, and file increases now.
6. **Adjust commitments** to the new floor, and release reservations nobody needs.

## Checklist

- An organic forecast of peak load, in the resource that saturates first, with a horizon longer than the slowest lead time.
- A calendar of inorganic demand (launches, campaigns, migrations, large customers) folded into the forecast.
- At least a year of capacity metrics kept, so seasonal peaks can be compared.
- The bottleneck resource is known from a breakpoint test, with capacity per unit of infrastructure recorded.
- Pools and concurrency limits checked with Little's Law at peak latency, not typical latency.
- Every tier survives losing a zone at forecast peak under about 70% utilization; N+2 where the SLO demands it.
- Autoscaling has a measured scale-up time, minimum replicas that cover the gap, and maximums set from downstream limits.
- The database primary's write headroom is planned separately, months ahead.
- Quotas are tracked against forecast plus failover, with increases requested weeks ahead, in every region you'd fail over to.
- Discount commitments cover only the confident floor; capacity reservations cover failover and dated events.
- Launches have a capacity review, a load test at a pessimistic estimate, pre-approved quota and an admission-control plan.
- The forecast, headroom and quotas are reviewed quarterly, and the last forecast is scored.

## References

**Reference**

- [AWS: Amazon EC2 Capacity Reservations](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-capacity-reservations.html), what Capacity Reservations, zonal and Regional Reserved Instances and Savings Plans reserve and discount
- [AWS: Troubleshoot EC2 instance launch issues](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/troubleshooting-launch.html), `InstanceLimitExceeded` against `InsufficientInstanceCapacity`
- [AWS Service Quotas: Requesting a quota increase](https://docs.aws.amazon.com/servicequotas/latest/userguide/request-quota-increase.html), automatic approval for small increases and Support review for larger ones
- [Google Cloud: Quotas overview](https://docs.cloud.google.com/docs/quotas/overview), allocation, rate and concurrent quotas, system limits and how adjustments are reviewed
- [AWS: EC2 Auto Scaling warm pools](https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-warm-pools.html), pre-initialized instances for long boot times and when cold starts still happen
- [Kubernetes: Horizontal Pod Autoscaling](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/), the sync period and default scale-up and scale-down behavior
- [AWS: Amazon Aurora DB clusters](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Aurora.Overview.html), one writer and up to 15 read-only replicas
- [AWS: Modifying an Amazon RDS DB instance](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Overview.DBInstance.Modifying.html), modifications that reboot the instance
- [Prometheus: Query functions](https://prometheus.io/docs/prometheus/latest/querying/functions/), `predict_linear` and `max_over_time`
- [Prometheus: Storage](https://prometheus.io/docs/prometheus/latest/storage/), the default 15-day retention
- [Little's Law as Viewed on Its 50th Anniversary](https://projectproduction.org/journal/reprint-littles-law-as-viewed-on-its-50th-anniversary/), John D. C. Little, Operations Research 59(3), 2011 (reprint)

**In practice**

- [Google SRE Book: Introduction](https://sre.google/sre-book/introduction/), demand forecasting and capacity planning, organic and inorganic growth
- [Google SRE Book: Handling Overload](https://sre.google/sre-book/handling-overload/), why queries per second is a poor capacity unit
- [Google SRE Book: Software Engineering in SRE](https://sre.google/sre-book/software-engineering-in-sre/), intent-based capacity planning, Auxon and N+2 redundancy
- [Google SRE Book: Reliable Product Launches at Scale](https://sre.google/sre-book/reliable-product-launches/), capacity questions for a launch and spikes beyond estimates
- [AWS Well-Architected REL01-BP06](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_manage_service_limits_suff_buffer_limits.html), quota headroom for failover and capacity reservations ahead of it
- [Brendan Gregg: The USE Method](https://www.brendangregg.com/usemethod.html), utilization, saturation and errors for every resource
