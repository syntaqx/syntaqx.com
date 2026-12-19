+++
title = "Kubernetes Operations"
nav_title = "Kubernetes"
description = "Running services on Kubernetes without the classic outages: requests and limits, probes, disruption budgets, graceful shutdown, secrets, GitOps and upgrades."
category = "Operations"
order = 2502
tags = ["kubernetes", "operations", "reliability", "security", "gitops"]
+++

Kubernetes is a good platform with sharp defaults. Most outages I've seen on it were mundane: a liveness probe that restarted every pod when the database slowed, a deploy that dropped requests because nothing waited for the load balancer, a node drain that took down every replica at once. Each has a well-known fix; here they are, in the order you'll need them.

## When Not to Run It

Kubernetes is an operating system for a fleet: scheduling, self-healing, service discovery and a uniform deploy API. The price is a control plane to upgrade at least yearly, a networking and security model to learn, and at least one person who understands it deeply.

That pays off for many services, long-running workloads, specific hardware or network needs, or a platform team running it as a product for everyone else. It doesn't for a handful of stateless web services, where [a managed container platform or serverless functions](/docs/delivery/where-to-run) give the same immutable deploys without the cluster. If you adopt it, use a managed control plane (EKS, GKE, AKS); running your own etcd is rarely your advantage. Either way, it runs good [container images](/docs/delivery/containers); it doesn't replace them.

## Requests and Limits

Confusing these two causes most resource problems. **Requests** are a reservation: the scheduler places a pod only where that much capacity is unreserved, and the container can use more when the node has room. **Limits** are a ceiling: exceed the memory limit and the kernel OOM-kills the container; exceed the CPU limit and it's throttled, not killed.

- **Always set requests** for CPU and memory, from measured usage (p95 under normal load is a good start). Without them the scheduler packs blind, utilization autoscaling fails, and noisy neighbors win.
- **Memory limit equals memory request.** Memory isn't compressible: a container above its request can be killed whenever the node runs short. Equal values make OOM kills predictable and aim them at your own process.
- **Be careful with CPU limits.** They're enforced as a quota per scheduling period, so a latency-sensitive service can be throttled in bursts while its average is well under the limit and the node has idle cores: unexplained p99 latency. Many teams set CPU requests and no CPU limit for latency-critical services. Keep limits for hard isolation (multi-tenant clusters, batch jobs that would starve everything else) and watch `container_cpu_cfs_throttled_periods_total` wherever you set them.
- **Enforce defaults per namespace** with a LimitRange and ResourceQuota, so a manifest without requests gets sane ones.

## Probes, and the Classic Mistakes

Each of the three probes does something different on failure:

| Probe | On failure | Use it for |
|---|---|---|
| Startup | Container is killed and restarted; the other probes wait until it passes | Slow boots: cache warming, migrations, JIT |
| Readiness | Pod is removed from Service endpoints; no restart | "Can I take traffic right now?" |
| Liveness | Container is restarted | "Am I stuck in a way only a restart fixes?" |

The mistakes are almost always in liveness:

- **Checking dependencies in a liveness probe.** The database has a slow minute, every pod fails liveness and restarts at once, and the restart storm hits an already struggling database: a slow dependency becomes a full outage. Liveness checks only the process itself (is the event loop responding, is a worker deadlocked). Per the Kubernetes docs, liveness should indicate unrecoverable application failure, and getting it wrong causes cascading failures.
- **One endpoint for liveness and readiness.** Readiness answers "should I get traffic right now?" (still starting, shutting down, overloaded); liveness answers "should I be restarted?". Neither checks a dependency every pod shares: when the database fails, every pod fails readiness together and the Service is left with no endpoints. [What Readiness Should Check](/docs/observability/frontend-and-synthetic#what-readiness-should-check) draws the line.
- **Aggressive timing on a slow starter.** A 10-second liveness budget on an app that boots in 40 seconds restarts it forever. Use a startup probe, not a bigger `initialDelaySeconds`.
- **No readiness probe.** The pod gets traffic before loading config or opening connections, and every deploy produces a burst of errors.

If unsure whether a liveness probe helps, leave it out. A missing one costs a stuck pod someone has to notice; a bad one costs the fleet.

## Graceful Shutdown

Pods are terminated constantly (deploys, scale-downs, node drains, rebalancing), and the default setup drops in-flight requests each time.

On deletion, the kubelet runs the `preStop` hook, sends `SIGTERM`, and after `terminationGracePeriodSeconds` (30 seconds by default) sends `SIGKILL`. At the same time, not before, the control plane starts removing the pod from Service endpoints, and every kube-proxy, ingress controller and load balancer picks that up on its own schedule. So new requests keep arriving for a few seconds after `SIGTERM`.

The fix has three parts:

1. **A short `preStop` sleep** (5 to 10 seconds) so the process keeps serving while endpoint removal propagates.
2. **Handle `SIGTERM` in the app:** stop accepting new connections, finish in-flight requests, close pools, exit. Many frameworks don't do this by default.
3. **Size the grace period to cover both.** The countdown includes `preStop`, so a 10-second sleep plus 25 seconds of draining needs more than the 30-second default.

Workers need the same care: stop pulling new jobs, finish or release the current one. Eventually one will be killed without warning, so an interrupted job must be safe to rerun ([Background Jobs](/docs/architecture/background-jobs)).

## Rollouts and Disruptions

For a service with real traffic, a rolling update with `maxUnavailable: 0` and a surge of one or more keeps full capacity during the deploy. Readiness probes make it safe: a new pod that never becomes ready stops the rollout instead of replacing healthy ones. Choosing among rolling, blue-green and canary is [Deployment Strategies](/docs/delivery/deployment-strategies).

**PodDisruptionBudgets** cover voluntary disruptions like node drains during upgrades. A PDB says "at most one of these may be down at a time", and drains respect it; without one, a drain can evict every replica at once. PDBs don't protect against a node dying or limit rolling updates, so pair them with **topology spread constraints** that spread replicas across nodes and zones. Every service with more than one replica gets a PDB, never one allowing zero disruptions: that blocks drains forever, stalling cluster upgrades until someone deletes it.

## Autoscaling

The HorizontalPodAutoscaler adds and removes replicas based on a metric. For CPU or memory, utilization is a percentage of the pod's **request**, another reason requests must be set and honest: with no request, the HPA does nothing.

CPU is a decent default for stateless services. Signals tied to the work are better: requests per second per pod, queue depth for workers, or concurrency. Scale on what saturates first.

Set `minReplicas` high enough to survive losing a zone and absorb a burst while new pods start: a service that needs 60 seconds to become ready can't autoscale out of a spike that peaks in 30. Keep the scale-down stabilization window long enough to stop flapping.

## Namespaces and RBAC

Namespaces are the unit of ownership: one per team or service, each with its own quotas, network policies and access rules. A namespace isn't a strong security boundary itself, but the other boundaries attach to it.

RBAC follows [least privilege](/docs/security/authorization):

- **Humans read; pipelines write.** Engineers get read access to their production namespaces; changes flow through Git and CI (below). Human write access is break-glass, time-limited and audited.
- **No `cluster-admin` for applications**, and no wildcards in roles. Service accounts get only the verbs and resources they need, usually none.
- **Disable service account token automounting** for pods that don't call the Kubernetes API, which is most. A token in a compromised pod is a foothold into the cluster.
- **Apply the restricted Pod Security Standard** to application namespaces: non-root, no privilege escalation, no host namespaces, dropped capabilities. The built-in Pod Security Admission enforces it per namespace; the rollout and the pod spec it implies are in [Host & Container Hardening](/docs/security/host-and-container-hardening).

## Network Policies

By default every pod can reach every other pod, in every namespace, so a compromised low-value service can reach your payments database directly.

NetworkPolicies fix that, with two caveats: they only work if your network plugin implements them (most do, but check: otherwise a policy silently does nothing), and they're allow-lists, so the first policy selecting a pod is what isolates it.

Put a **default-deny** policy in every namespace for ingress (and egress, if you can manage it), then explicit allows for each real path. Allow DNS when you deny egress, or nothing resolves. Test policies like firewall rules: try the connection that should fail and confirm it does. The wider network design, egress allowlists included, is [Zero Trust & Segmentation](/docs/security/zero-trust).

## Ingress and the Gateway API

The community Ingress NGINX controller (`kubernetes/ingress-nginx`) is retired. Kubernetes SIG Network and the Security Response Committee [announced in November 2025](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/) that its maintenance would halt in March 2026, after which "there will be no further releases, no bugfixes, and no updates to resolve any security vulnerabilities." Existing deployments keep running, which is the danger: nothing breaks to warn you. Check every cluster with `kubectl get pods --all-namespaces --selector app.kubernetes.io/name=ingress-nginx`.

My default: Gateway API on every new cluster, and on an Ingress NGINX cluster, migrate to it rather than another Ingress controller. The [Gateway API](https://gateway-api.sigs.k8s.io/) is the recommended replacement, and its GatewayClass, Gateway and HTTPRoute resources have been generally available since [v1.0 in October 2023](https://kubernetes.io/blog/2023/10/31/gateway-api-ga/). It splits what Ingress put in one resource: the platform team owns the Gateway (listeners, certificates, which namespaces may attach routes), and each service team owns its HTTPRoutes.

Header matching and weighted traffic splitting are in the spec, not controller-specific annotations, and those annotations are why the project says "none of the available alternatives are direct drop-in replacements" ([Kubernetes Steering and Security Response Committees](https://kubernetes.io/blog/2026/01/29/ingress-nginx-statement/)): every rewrite, timeout and auth rule they carried must be translated. [ingress2gateway](https://github.com/kubernetes-sigs/ingress2gateway) converts Ingress resources as a starting point.

## Secrets

A Kubernetes Secret is base64-encoded, not encrypted. By default Secrets sit unencrypted in etcd, and anyone who can create a pod in a namespace can mount and read every Secret in it. So:

- **Enable encryption at rest** for Secrets in etcd. Managed providers support it with a KMS key; turn it on.
- **Don't commit Secret manifests to Git**, even in a private repo. Keep values in a real secret manager (Vault, AWS Secrets Manager, GCP Secret Manager) and sync them in with the External Secrets Operator or the Secrets Store CSI driver. The manifest in Git references the secret, never contains it.
- **Restrict who can read Secrets** with RBAC, and remember that "create pods" implies "read secrets" in that namespace.
- **Rotate** per [Environments & Configuration](/docs/operations/environments) and [Secrets Management](/docs/security/secrets-management); an external store makes rotation one change, not a redeploy of every manifest.

## Image Policy

Only run images you built, from registries you control, by digest. An admission policy (Kyverno, OPA Gatekeeper, or the built-in ValidatingAdmissionPolicy) can enforce it: reject `:latest`, reject images from public registries, require a signature from your CI's signing identity, and reject pods that violate the security standard above.

The build side (minimal base images, scanning, signing, SBOMs) is in [Containers](/docs/delivery/containers). Admission control makes those practices mandatory instead of conventional.

## GitOps

Don't `kubectl apply` to production. Keep every cluster's desired state in Git, and let an in-cluster agent (Argo CD or Flux) pull it and continuously reconcile. OpenGitOps names four principles: declarative, versioned and immutable, pulled automatically, continuously reconciled.

Every change is a reviewed, auditable commit, which is also the change-management evidence auditors ask for ([Infrastructure as Code](/docs/delivery/infrastructure-as-code) argues the same for resources around the cluster). Drift is detected and overwritten by what Git says, which discourages unrecorded hotfixes. Rollback is `git revert`. CI never needs cluster credentials: the pipeline builds an image and updates a manifest, and the in-cluster agent applies it, so a compromised CI system can't write to production directly.

## Upgrades and Version Skew

Kubernetes ships a minor release roughly three times a year and patches each for about a year, so you upgrade at least yearly. Falling behind is the most common way clusters become unmaintainable: each skipped version adds removed APIs, until the managed provider forces the upgrade on its schedule. The control plane goes first, one minor at a time; nodes may lag it by up to three minors and must never be newer. Before each upgrade, scan manifests and Helm charts for APIs removed in the target version (Pluto or kubent do this).

Treat upgrades as routine ([Dependencies & Upgrades](/docs/development/dependencies)): a non-production cluster first, the workload's tests against it, then node pools rolled with surge capacity and PDBs in place. A cluster you're afraid to upgrade will be forced to upgrade at a bad time.

## Observability and Cost

Beyond your application's [telemetry](/docs/observability/overview), dashboard the platform signals that predict outages: OOM kills and restarts per container, CPU throttling, pods pending for capacity, readiness failures during deploys, node pressure. Alert on [SLO](/docs/operations/slos) symptoms, not these.

[Cost](/docs/operations/cost-and-finops) waste is almost always the gap between requests and usage: pods reserving twice what they use leave half your nodes paid for and idle. Compare requests to usage regularly, right-size, let the cluster autoscaler remove freed nodes, and label every workload with its owning team.

## References

**Reference**

- [Kubernetes: Resource management for pods and containers](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/), requests for scheduling, CPU throttling, memory OOM kills
- [Kubernetes: Liveness, readiness and startup probes](https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/), what each probe does on failure, and the cascading-failure warning
- [Kubernetes: Pod lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/), termination flow, the 30-second default grace period, endpoint removal during shutdown
- [Kubernetes: Container lifecycle hooks](https://kubernetes.io/docs/concepts/containers/container-lifecycle-hooks/), `preStop` counts against the grace period
- [Kubernetes: Disruptions](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/), what PodDisruptionBudgets do and don't limit
- [Kubernetes: Horizontal Pod Autoscaling](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/), utilization as a percentage of requests
- [Kubernetes: Network Policies](https://kubernetes.io/docs/concepts/services-networking/network-policies/), non-isolated by default, and the plugin requirement
- [Kubernetes: Secrets](https://kubernetes.io/docs/concepts/configuration/secret/), unencrypted in etcd by default, and the recommended mitigations
- [Kubernetes: RBAC good practices](https://kubernetes.io/docs/concepts/security/rbac-good-practices/), least privilege and dangerous permissions
- [Kubernetes: Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/), the privileged, baseline and restricted profiles
- [Kubernetes: Releases](https://kubernetes.io/releases/), three maintained minor releases and about a year of patch support
- [Kubernetes: Release cycle](https://kubernetes.io/releases/release/), roughly three releases per year
- [Kubernetes: Version skew policy](https://kubernetes.io/releases/version-skew-policy/), control plane first, no skipped minors, kubelet up to three minors behind
- [External Secrets Operator](https://external-secrets.io/latest/), syncing secrets from an external manager
- [Kubernetes: Ingress NGINX Retirement](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/), maintenance halted in March 2026, no further security fixes, and the move to Gateway API
- [Kubernetes: Ingress NGINX statement from the Steering and Security Response Committees](https://kubernetes.io/blog/2026/01/29/ingress-nginx-statement/), no drop-in replacement and the risk of staying
- [Kubernetes: Gateway API v1.0 GA release](https://kubernetes.io/blog/2023/10/31/gateway-api-ga/), Gateway, GatewayClass and HTTPRoute graduated to v1
- [Gateway API](https://gateway-api.sigs.k8s.io/), the Ingress successor and its role-oriented resources
- [ingress2gateway](https://github.com/kubernetes-sigs/ingress2gateway), converting Ingress resources to Gateway API

**In practice**

- [OpenGitOps: Principles](https://opengitops.dev/), declarative, versioned, pulled and continuously reconciled
- [Argo CD](https://argo-cd.readthedocs.io/en/stable/), Git as the source of truth for cluster state
- [Flux](https://fluxcd.io/flux/), GitOps reconciliation for Kubernetes
