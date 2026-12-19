+++
title = "Where to Run It"
description = "Choosing compute: a platform first, managed containers next, Kubernetes only with a platform team, and what functions, VMs and metal cost to own in people."
category = "Delivery"
order = 2304
tags = ["delivery", "infrastructure", "containers", "kubernetes", "serverless"]
+++

Where code runs is about ownership, not technology. Every option runs a container or function well enough; they differ in how much machinery becomes your job (upgrades, patching, scaling, logs, the 3 a.m. pager), paid in engineers, the scarcest thing most teams have. Teams often revisit it for the wrong reasons: a conference talk, a résumé, one high bill.

**Climb a ladder, one rung at a time, only when your rung stops fitting.** Start on a platform, move to managed containers when its limits bind, and run Kubernetes only with a platform team to own it.

![A three-rung ladder from left to right. The first rung, platform, is accented and marked start here: you own code and config, and move on when limits, the bill or compliance bind. The second, managed containers, is marked next: you own the image, service, network and IAM, and move on when a platform team exists to own more. The third, Kubernetes, is marked with a platform team: you own upgrades, add-ons, observability, policy and the cluster's on-call. A line under all three says one OCI image runs on every rung, and that is the exit path.](/diagrams/where-to-run-ladder.svg "The compute ladder. Each rung hands you more of the machinery to own; the container image is what lets you climb, or come back down, without a rewrite.")

## Rung One: A Platform

A platform (Vercel, Render, Fly.io, Heroku, Railway and peers) takes a repository or image and returns a URL. Builds, TLS, routing, scaling, rollbacks, preview environments, logs and hosts are the provider's problem; you own code and configuration.

**This is my default for every new product,** and for most long after launch:

- **Attention is scarce.** A team of five has no spare person for infrastructure, and on a platform needs none.
- **Platforms already do what this playbook asks:** immutable deploys, [preview environments](/docs/operations/environments) per pull request, instant rollback, health-checked rollouts. Rebuilding those takes months.
- **The bill is honest at small scale.** The compute margin is real, but at a few services it's less than one engineer's time spent replacing it.

The signals to move:

- **Limits.** Request timeouts, function durations, memory ceilings, no long-running workers, no GPUs, fixed regions. Workarounds pile up fast.
- **Unit price at scale.** A platform resells someone's cloud with a margin, and at steady, high utilization that margin becomes the biggest line on the bill ([PaaS & Frontend Clouds](/books/hosting-and-cloud/paas-and-frontend-clouds) breaks down the meters).
- **Compliance and networking.** Private connectivity to a database in your cloud account, data residency, a regulator's control list. Some platforms offer these on enterprise plans; some not at all.
- **The platform's own lifecycle.** Platforms get repriced, sold and wound down. AWS closed App Runner to new customers; existing ones keep it, AWS does "not plan to introduce new features," and recommends ECS Express Mode ([AWS: App Runner availability change](https://docs.aws.amazon.com/apprunner/latest/dg/apprunner-availability-change.html)). Hence the exit path, below, is part of the default.

## Rung Two: Managed Containers

Next is the provider's own container service: **Google Cloud Run, AWS ECS on Fargate, Azure Container Apps.** You hand over an OCI image, a size and a scaling rule; no cluster, nodes or control plane in sight. You own the service definition, networking, IAM and load balancer settings (often in [Terraform](/docs/delivery/infrastructure-as-code)), not the orchestrator.

Per their documentation:

- **Cloud Run** runs containers per request or as jobs, with a request timeout of 5 minutes by default and up to 60 ([Cloud Run: Request timeout](https://docs.cloud.google.com/run/docs/configuring/request-timeout)), and is "automatically integrated with Cloud Monitoring with no setup or configuration required," with no charge for its metrics ([Cloud Run: Monitoring](https://docs.cloud.google.com/run/docs/monitoring)).
- **ECS Express Mode** takes a container image and two IAM roles and provisions "a Fargate-based ECS service with a unique accessible URL, load balancer with SSL/TLS, auto scaling policies, monitoring, and networking components," all in your own account and visible there, at no charge beyond the resources ([Amazon ECS Express Mode](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/express-service-overview.html)). Underneath is plain ECS on Fargate, so you can take over any piece later.
- **Azure Container Apps** is "a serverless platform for running containerized applications without managing the underlying infrastructure," scaling on HTTP traffic, events or any KEDA-supported scaler, and to zero for most apps ([Azure Container Apps overview](https://learn.microsoft.com/en-us/azure/container-apps/overview)).

I'd expect most companies to spend most of their life here. Long-lived services, workers and scheduled jobs run in your own account, with private networking and your IAM, at provider prices, while the provider patches hosts, runs the orchestrator and collects basic logs and metrics. A few engineers can run dozens of services with nobody whose job is infrastructure.

## Rung Three: Kubernetes, With a Platform Team

Kubernetes is a good platform for building platforms: a uniform API for scheduling, service discovery, configuration and rollout across a fleet, plus an ecosystem. It fits many services with varied needs, specific hardware or network requirements, workloads beyond managed limits, or a platform team running it as an internal product. [Kubernetes Operations](/docs/operations/kubernetes) covers running it well.

**My rule: Kubernetes only when there's a platform team to own it,** managed Kubernetes included. EKS, GKE and AKS take the control plane and etcd: real help, but the smallest part of the job. What stays with you:

- **The upgrade treadmill.** The project maintains the three most recent minor releases, each with "approximately 1 year of patch support" ([Kubernetes: Releases](https://kubernetes.io/releases/)). Every cluster is upgraded at least yearly, usually more, with removed APIs cleared from every manifest and chart first. Providers add their own calendars and eventually upgrade for you on their schedule.
- **Add-ons.** Ingress or Gateway controller, cert-manager, DNS automation, node autoscaler, CSI drivers, secrets operator, policy engine, each with its own releases, compatibility matrix and way of breaking.
- **Observability, which isn't built in.** "Kubernetes does not provide a native storage solution for log data," and cluster-level logging "require[s] a separate backend to store, analyze, and query logs" ([Kubernetes: Logging architecture](https://kubernetes.io/docs/concepts/cluster-administration/logging/)). Metrics too need scraping, storage, graphs and alerts. You build and upgrade that stack or pay for the provider's telemetry; on Cloud Run it arrives with the first deploy.
- **Security and policy.** RBAC, network policies, pod security, image admission, secrets, all yours to configure and keep current ([Host & Container Hardening](/docs/security/host-and-container-hardening)).
- **The pager.** When a node pool won't drain or in-cluster DNS fails, you're paged, not the provider.

[What You Still Own on a Managed Cluster](/books/hosting-and-cloud/managed-kubernetes#what-you-still-own-on-a-managed-cluster) splits this provider by provider; it reads as a platform team's backlog. Without that team, the work lands on product engineers, who learn it during incidents.

The pager is also where the people math gets hard. Google's SRE book puts the minimum single-site 24-hour on-call rotation at eight engineers, so nobody spends more than a quarter of their time on call ([Google SRE: Being On-Call](https://sre.google/sre-book/being-on-call/)). Infrastructure that pages at night needs that many people, whether or not the work fills their week. Below that size, choose business-hours infrastructure or infrastructure whose failures page the provider. Rungs one and two buy the second.

## Serverless Functions

Functions (AWS Lambda, Cloud Run functions, Azure Functions, frontend clouds' edge runtimes) run code per event with no server and no idle cost. They're a different shape, not a rung, and fit:

- **Event glue:** a file lands in storage, a queue message or webhook arrives, a schedule fires. Short, stateless, bursty work that would otherwise keep a service idling.
- **Spiky or low traffic:** an internal tool used twice a day, an API with a hundred requests one hour and none the next.
- **Edge logic:** redirects, header rewrites, auth checks near the user.

The limits are built in. Lambda "is designed for short-lived compute tasks that do not retain or rely upon state between invocations"; a function runs up to 15 minutes, with up to 10,240 MB of memory and synchronous requests and responses up to 6 MB each ([AWS Lambda quotas](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html)). Cold starts slow the first request on a new instance. Connection-heavy work (a connection-limited database, WebSockets) needs a pooler or another home. Hundreds of event-wired functions are a distributed system whose behavior lives in configuration: hard to run locally, and hard to trace without deliberate [tracing](/docs/observability/tracing).

My default: functions for glue and spiky edges, a container for the core service. When a web app grows to dozens of functions, one container on rung two is usually simpler, cheaper and faster to debug. [Functions, Isolates & Edge Compute](/books/hosting-and-cloud/functions-and-edge-compute) compares runtimes and meters.

## VMs and Bare Metal

VMs and dedicated servers are the floor under every rung, and occasionally the right place to stand:

- **Software that needs a whole machine:** a licensed product on a VM, a self-run database, kernel modules, specific hardware.
- **Steady, heavy, predictable load** where owning or renting machines is much cheaper than any managed markup and the team can run them. [Repatriation](/books/hosting-and-cloud/repatriation) has the cost model; this trade most often forgets the people.
- **GPUs and specialized hardware,** where managed availability and price may not fit.

Everything a platform did is now yours: OS and patches, images, configuration management, scaling, load balancing, failover, monitoring agents, and on metal the hardware lifecycle. Go immutable: build machine images in a pipeline and replace hosts instead of patching them ([Containers & Immutable Infrastructure](/docs/delivery/containers), [Host & Container Hardening](/docs/security/host-and-container-hardening)). Counting people, a hand-tended server is the most expensive option here.

## What It Costs to Own

Cloud bills compare easily and mislead badly; the largest cost is rarely on the bill. Count the recurring work: who upgrades, patches, runs observability, and is on call when the infrastructure (not the application) fails.

| | Platform | Managed containers | Managed Kubernetes | VMs | Bare metal |
| --- | --- | --- | --- | --- | --- |
| **Orchestrator upgrades** | Provider | Provider | You, on the provider's calendar | None | None |
| **OS and host patching** | Provider | Provider | Shared (node images) | You | You |
| **Add-ons and ingress** | Provider | Mostly provider | You | You | You |
| **Logs and metrics baseline** | Provider | Provider | You, or paid add-ons | You | You |
| **Scaling** | Provider | Provider, by your rule | You (pods and nodes) | You | You, plus buying hardware |
| **Infrastructure on-call** | Provider | Mostly provider | You | You | You |
| **Hardware** | Provider | Provider | Provider | Provider | You or a remote-hands contract |

No standards body or neutral survey publishes a headcount per platform, and I won't invent one. If a budget needs a number, [Staffing by Platform](/books/hosting-and-cloud/total-cost-of-ownership#staffing-by-platform) estimates one from the task list above, with its assumptions shown. What decides it is how the work scales: per-cluster work grows with the number of clusters, per-host work with hosts until it's automated, and per-service work (alerts, dashboards, policy) exists on every rung. That's why Kubernetes looks expensive small and reasonable large, while managed containers stay cheapest in people at every size they fit. [Cost & FinOps](/docs/operations/cost-and-finops) covers the dollars once you've chosen.

## Lock-In and the Exit Path

Every option locks you in somewhere; what matters is the cost of leaving. Choose a portable unit and keep everything non-portable thin.

- **The container image is the portable unit.** The Open Container Initiative maintains open specifications for image format, runtime and distribution ([OCI: About](https://opencontainers.org/about/overview/)), and every rung runs an OCI image: platforms build from a Dockerfile, Cloud Run, ECS, Container Apps and Kubernetes run images, and a VM runs one with a single command. Build one image per service in your pipeline, push it to a registry you control, and the compute becomes replaceable.
- **Configuration from the environment,** never baked in, twelve-factor style: stateless processes, logs to stdout, state in backing services. An app that meets [Environments & Configuration](/docs/operations/environments) runs on any rung unchanged.
- **Infrastructure in code.** Service definitions, networking and IAM live in [Terraform or OpenTofu](/docs/delivery/infrastructure-as-code), so changing rungs is a reviewed change, not archaeology.
- **Proprietary services where they earn it.** A platform KV store, cloud queue or function trigger is fine when it saves real work; wrap it behind your own interface and write down what replaces it.
- **The exit written before you need it.** Per service: the target rung, what changes (DNS, secrets, networking, data), and roughly how long. App Runner's customers got a migration guide; a smaller platform's might get a notice period. Data is the hard part, egress fees included ([Egress & Switching](/books/hosting-and-cloud/egress-and-switching)).

Portability doesn't argue against the managed rungs; it makes them safe to choose.

## Choosing

| Situation | Where it runs | Why |
| --- | --- | --- |
| New product, small team, web app and API | A platform | Nothing to operate; previews and rollback included |
| Front end with server rendering | A frontend platform | Built for the framework; CDN and functions included |
| Services need private networking, your cloud's IAM, workers, or long requests | Managed containers | Your account, the provider's operations |
| Platform bill dominated by steady compute | Managed containers on the same cloud | Provider prices without the reseller margin |
| Event glue, webhooks, schedules, spiky internal tools | Functions | No idle cost; fits short stateless work |
| Many services, varied needs, and a platform team that owns a cluster | Managed Kubernetes | A uniform platform, staffed |
| Licensed software, self-run databases, special kernels or hardware | VMs, built as images | Needs a whole machine |
| Large steady load, GPUs, or owning hardware beats renting, with people to run it | Dedicated servers or colocation | Unit cost, after counting the team |
| Kubernetes without anyone who owns it | Move down a rung | The work doesn't go away; it lands on the pager |

## Moving Between Rungs

Move up when a concrete limit binds, not when the next rung looks more serious: a timeout you're working around, a compliance control the platform can't meet, a monthly markup clearly above an engineer's time, a workload (GPUs, long jobs) the rung can't run. Write the reason and the move's ongoing cost in a [design doc](/docs/technical-decisions/design-docs).

Move down when you carry more than you need. Running six stateless services on a cluster only one person understands is paying platform-team costs for managed-container needs. Down is the same migration as up, since the image doesn't change: deploy on the new rung, shift traffic gradually, keep the old one until the new one has been boring a while ([Deployment Strategies](/docs/delivery/deployment-strategies)).

Mixed is normal: a frontend on a platform, core services on managed containers, functions for glue and a GPU box for one model, each on the lowest rung that fits.

## Checklist

- **Start on a platform** and stay while it fits.
- **Managed containers next,** in your own cloud account, when a limit, the bill or compliance binds.
- **Kubernetes only with a platform team** that owns upgrades, add-ons, observability, policy and the cluster's on-call.
- **Functions for glue and spiky work,** a container for the core service.
- **VMs and metal for what needs a machine,** built as images and replaced, never tended.
- **Cost counted in people,** not just the bill.
- **One OCI image per service,** config from the environment, infrastructure in code.
- **A written exit** per service, and a written reason for every move between rungs.

## References

**Specifications**

- [Open Container Initiative: About](https://opencontainers.org/about/overview/), the open image, runtime and distribution specifications

**Reference**

- [AWS: App Runner availability change](https://docs.aws.amazon.com/apprunner/latest/dg/apprunner-availability-change.html), closed to new customers, no new features, ECS Express Mode as the recommended move
- [Amazon ECS Express Mode](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/express-service-overview.html), a Fargate service, load balancer, scaling and monitoring from an image, in your own account
- [AWS Lambda quotas](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html), the 15-minute timeout, 10,240 MB memory and 6 MB synchronous payloads
- [Cloud Run: Request timeout](https://docs.cloud.google.com/run/docs/configuring/request-timeout), 5 minutes by default, up to 60
- [Cloud Run: Monitoring](https://docs.cloud.google.com/run/docs/monitoring), built-in metrics with no setup and no charge
- [Azure Container Apps overview](https://learn.microsoft.com/en-us/azure/container-apps/overview), serverless containers, KEDA scaling and scale to zero
- [Kubernetes: Releases](https://kubernetes.io/releases/), three maintained minor releases with about a year of patch support each
- [Kubernetes: Logging architecture](https://kubernetes.io/docs/concepts/cluster-administration/logging/), no native log storage; cluster logging needs a separate backend

**In practice**

- [Google SRE: Being On-Call](https://sre.google/sre-book/being-on-call/), eight engineers as the minimum for a single-site 24-hour rotation
- [The Twelve-Factor App](https://12factor.net/), the stateless, config-from-environment shape that runs on any rung
