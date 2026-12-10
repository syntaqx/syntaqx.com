+++
title = "Host & Container Hardening"
nav_title = "Host Hardening"
description = "Hardening what runs your code: no host where you can avoid one, then non-root, read-only, capability-free containers on hosts you replace rather than patch."
category = "Security"
order = 718
tags = ["security", "containers", "kubernetes", "hardening", "runtime"]
+++

Every host you run is an operating system you have to patch, configure, watch and eventually defend. The cheapest hardening is not having one: on a serverless platform or a managed container service, the provider owns the kernel, the patch schedule and most of the configuration, and your share shrinks to the image and its permissions. When a host is unavoidable, the goal is to make a compromised process as useless as possible: it can't write, can't escalate, can't reach the host, can't talk to anything it doesn't need, and gets thrown away on the next deploy.

[Containers & Immutable Infrastructure](/docs/delivery/containers) owns how images are built (multi-stage, minimal, pinned, scanned, signed) and why you replace instead of repair. [Kubernetes Operations](/docs/operations/kubernetes) owns RBAC, network policies and image policy in the cluster. This page is the runtime posture: how the process, the pod and the host are locked down, and how you'd notice if one were broken anyway.

## Prefer Not Having a Host

The order I reach for, most managed first:

| Option | What you harden | What the provider hardens |
| --- | --- | --- |
| Serverless functions, managed app platforms | Code, dependencies, permissions | Kernel, OS, runtime, isolation between tenants |
| Managed containers (Cloud Run, Fargate, Azure Container Apps) | Image, its user and capabilities, permissions | Host OS, kernel, node patching |
| Managed Kubernetes with managed nodes | Image, pod security, cluster policy, node upgrades on a cadence | Control plane, node images |
| Virtual machines you run | All of the above, plus the OS, SSH, agents, patching | Hypervisor and hardware |

My default: serverless or managed containers until a workload proves it needs more control, as in [Where to Run It](/docs/delivery/where-to-run). Each row down is a list of things that become your responsibility, and the controls on the rest of this page are mostly that list.

## The Container Itself

A container shares the host's kernel. The isolation between a container and the host is a set of kernel features (namespaces, cgroups, capabilities, seccomp, AppArmor or SELinux) that each remove something a process could otherwise do. Hardening is keeping all of them on and removing everything the workload doesn't use.

- **Minimal or distroless image.** No shell, no package manager, no compilers. An attacker who gets code execution has to bring their own tools, and fewer packages means fewer CVEs ([Containers](/docs/delivery/containers#building-images)).
- **Non-root, with a fixed non-zero UID.** Set `USER` in the image and `runAsNonRoot: true` in the pod, so a misbuilt image fails to start instead of running as root.
- **Read-only root filesystem.** Kubernetes' `readOnlyRootFilesystem` "mounts the container's root filesystem as read-only" ([Kubernetes: security context](https://kubernetes.io/docs/tasks/configure-pod-container/security-context/)). Writable paths are explicit `emptyDir` volumes for `/tmp` or a cache. Malware that can't write can't persist, and a web shell has nowhere to land.
- **No privilege escalation.** `allowPrivilegeEscalation: false` sets the kernel's `no_new_privs` flag, so a setuid binary can't raise privileges. Note the default: if the field isn't set, Kubernetes treats it as `true`.
- **Drop all capabilities.** Linux splits root's power into capabilities; a web server needs none of them. Drop `ALL`, and add back only `NET_BIND_SERVICE` if something must bind a port below 1024 (better: listen on 8080).
- **Keep the default seccomp profile.** Docker's default profile "disables around 44 system calls out of 300+," and Docker's own advice is that "it is not recommended to change the default `seccomp` profile" ([Docker: seccomp security profiles](https://docs.docker.com/engine/security/seccomp/)). Kubernetes doesn't apply it unless asked, which is why `seccompProfile: RuntimeDefault` belongs in every pod spec. AppArmor or SELinux defaults from the runtime stay on for the same reason.
- **Never privileged.** Docker's documentation is blunt about `--privileged`: it "enables all Linux kernel capabilities," disables the default seccomp and AppArmor profiles, "grants access to all host devices," and "containers in this mode can get a root shell on the host" ([Docker: container run](https://docs.docker.com/reference/cli/docker/container/run/#privileged)). The same goes for `hostPID`, `hostNetwork`, `hostIPC` and `hostPath` mounts, and above all a mounted Docker socket, which is root on the host by another name.
- **No service account token** unless the pod calls the Kubernetes API ([Kubernetes Operations](/docs/operations/kubernetes#namespaces-and-rbac)).
- **Resource limits** on memory and CPU, so one compromised or runaway pod can't starve the node.

### A Restricted Pod Spec

Everything above, in one Deployment. It passes the restricted Pod Security Standard:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: payments-api
  namespace: payments
spec:
  replicas: 3
  selector:
    matchLabels:
      app: payments-api
  template:
    metadata:
      labels:
        app: payments-api
    spec:
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        runAsGroup: 10001
        fsGroup: 10001
        seccompProfile:
          type: RuntimeDefault
      containers:
        - name: api
          image: registry.example.com/payments-api@sha256:4b1f0c...
          ports:
            - containerPort: 8080
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities:
              drop: ["ALL"]
          resources:
            requests:
              cpu: 250m
              memory: 256Mi
            limits:
              memory: 256Mi
          volumeMounts:
            - name: tmp
              mountPath: /tmp
      volumes:
        - name: tmp
          emptyDir:
            sizeLimit: 64Mi
```

The image is referenced by digest, so what runs is exactly what CI built and signed. The only writable path is a size-capped `/tmp`.

## Pod Security Standards: Restricted by Default

Writing the spec right is a convention; admission control makes it a rule. Kubernetes defines three Pod Security Standards: **privileged** ("unrestricted"), **baseline** ("prevents known privilege escalations") and **restricted** ("heavily restricted policy, following current Pod hardening best practices"). Restricted requires `allowPrivilegeEscalation: false`, `runAsNonRoot: true`, a non-zero `runAsUser`, a seccomp profile of `RuntimeDefault` or `Localhost`, capabilities that drop `ALL` and add at most `NET_BIND_SERVICE`, and a short list of volume types with no `hostPath` ([Kubernetes: Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/)).

The built-in Pod Security Admission enforces them per namespace with labels, in three modes: `enforce` rejects the pod, `audit` annotates the audit log, `warn` tells the person applying it ([Kubernetes: Pod Security Admission](https://kubernetes.io/docs/concepts/security/pod-security-admission/)):

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: payments
  labels:
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/warn: restricted
    pod-security.kubernetes.io/audit: restricted
```

My rule: every application namespace enforces `restricted`. Rolling it onto an existing cluster, start with `warn` and `audit` for a sprint, fix what they report, then switch to `enforce`. The only namespaces below restricted are system ones (the CNI, log collectors, the runtime security agent), each with a written reason, and nobody deploys application code into them. Anything stricter than the standard, or per-image rules, goes in a policy engine (Kyverno, Gatekeeper, ValidatingAdmissionPolicy) as described in [Image Policy](/docs/operations/kubernetes#image-policy).

## Only Run What You Signed

A hardened pod running an attacker's image is still the attacker's pod. The build side signs every image with Sigstore cosign from CI ([Containers](/docs/delivery/containers#trusting-what-you-run)); the cluster side refuses anything that isn't signed by that identity. Sigstore's `policy-controller` "can automatically validate signatures and attestations on container images" at admission, and only in namespaces that opt in with the label `policy.sigstore.dev/include: "true"` ([Sigstore: policy-controller](https://docs.sigstore.dev/policy-controller/overview/)). Kyverno's image verification and the managed equivalents (GKE Binary Authorization, for one) do the same job.

Two details decide whether it holds:

- **Verify the identity, not just a signature.** The policy names the CI workflow and repository that must have signed the image (the certificate's subject and issuer for keyless signing). "Signed by anyone" lets an attacker sign their own.
- **Opt-in labels are an exception list in disguise.** Turn verification on for every application namespace, and alert when one is created without it.

The same trust chain runs further than containers: [Software Updates](/docs/security/software-updates) covers signing what you ship to devices, and the supply chain controls for what goes into the image are in [Dependencies & Upgrades](/docs/development/dependencies#supply-chain).

## Hosts: Replace, Don't Patch

When you do run nodes or VMs, treat them like the images on them: built from a definition, never modified by hand, replaced on a schedule.

- **A minimal, container-optimized OS** where the workload is containers. Bottlerocket, for example, ships with "no SSH server... and not even a shell," verifies an immutable root filesystem with dm-verity, which "will prevent most changes from persisting over a restart," and updates by switching between two identical partition sets with automatic rollback ([Bottlerocket](https://github.com/bottlerocket-os/bottlerocket)). Google's Container-Optimized OS and Flatcar make similar choices. Fewer packages on the host is fewer things to patch.
- **Golden images, rebuilt on a schedule.** The base image is built by a pipeline from a hardened source, scanned, and rolled out by replacing nodes, not by running `apt upgrade` across a fleet. Managed node groups and node auto-upgrade do this for you; use them.
- **Patch cadence follows [Vulnerability Management](/docs/security/vulnerability-management#remediation-targets).** Routine OS and kernel updates ride a regular node rotation (weekly or at least monthly), and anything in CISA's KEV catalog on an exposed host goes on that page's emergency clock, through the same rotation. A node that has run for six months is a node with six months of missed patches.
- **No interactive access by default.** Session managers or SSH certificates, never keys on the box ([Infrastructure Access](/docs/security/infrastructure-access#hosts-clusters-and-databases)). Every shell session on a node is a sign something is missing from observability, and a node someone logged into is a candidate for replacement.
- **Metadata service locked down.** Workloads on a node shouldn't be able to grab the node's own cloud credentials through the instance metadata endpoint. Require the session-token form of the metadata service where the cloud offers one, and block pod access to it where the workload doesn't need it; [Cloud Account Hardening](/docs/security/cloud-hardening) covers the account side.
- **Separate by sensitivity.** Workloads that handle card data, run customer code, or hold high-value credentials get their own node pools (or their own clusters), so an escape from a low-value pod lands on a node with nothing worth taking.

### Benchmarks as the Checklist

Don't write a hardening checklist from scratch. The CIS Benchmarks are "prescriptive configuration recommendations" maintained by consensus, with benchmarks for Docker, Kubernetes, and the managed flavors (EKS, GKE, AKS, OpenShift), plus pre-hardened VM images on the cloud marketplaces ([CIS Benchmarks](https://www.cisecurity.org/cis-benchmarks)). Use them as the measuring stick, not as a project:

- **Scan against them continuously** with an open-source checker (kube-bench for Kubernetes nodes, Docker Bench for Docker hosts) or the cloud's posture tooling, and treat new failures like any other finding.
- **Expect managed platforms to own part of the list.** On a managed control plane, many control-plane checks aren't yours to pass or fail; the managed-flavor benchmarks exist for that reason.
- **Record deliberate deviations** with a reason, the way [Vulnerability Management](/docs/security/vulnerability-management#exceptions) records exceptions, so the next scan's noise is only new noise.

NIST's [SP 800-190](https://csrc.nist.gov/pubs/sp/800/190/final) (2017) is still a useful map of container risks (image, registry, orchestrator, container, host OS) if you want the reasoning behind the benchmarks.

## Watching at Runtime

Hardening reduces what a compromised process can do; runtime detection tells you it happened. A container that suddenly spawns a shell, writes to a binary directory, reads `/etc/shadow`, or opens a connection to an address it has never contacted is almost never a legitimate deploy.

- **Falco** is the open-source default: "Cloud Native Runtime Security," a graduated CNCF project that works by "parsing the Linux syscalls from the kernel at runtime" and matching them against rules ([Falco documentation](https://falco.org/docs/)). Its default rules catch shells in containers, sensitive file reads and unexpected outbound connections.
- **Cloud equivalents** trade control for less to run. AWS GuardDuty Runtime Monitoring watches "operating system-level, networking, and file events" on EKS, ECS on Fargate and EC2 through a security agent ([AWS: GuardDuty Runtime Monitoring](https://docs.aws.amazon.com/guardduty/latest/ug/runtime-monitoring.html)); Google's and Microsoft's container threat detection services fill the same slot.
- **Alerts go to a person who can act,** routed like any other page, with a runbook that starts with isolating the pod (a deny-all network policy on its label) and capturing evidence before the pod is replaced. [Security Logging & Detection](/docs/security/detection) owns where these signals land and how they're triaged.

Read-only filesystems and distroless images make runtime detection much quieter: when nothing legitimate ever writes to disk or spawns a shell, every such event is worth reading.

## Sandboxes for Code You Didn't Write

Some workloads exist to run untrusted code: customer plugins, CI jobs from forks, notebooks, and now AI agents that write and execute code. An agent sandbox is a host like any other, with one difference that changes the design: you have to assume the code in it is hostile, because an injected instruction can make the agent write anything ([AI & LLM Security](/docs/security/ai-security)).

Namespaces and seccomp are not enough of a wall for code chosen by an attacker. A shared-kernel container is one kernel bug away from the host, so untrusted code gets a second kernel between it and yours:

- **gVisor** is "an application kernel that implements a Linux-like interface," providing "a strong layer of isolation between running applications and the host operating system" ([gVisor docs](https://gvisor.dev/docs/)). GKE Sandbox packages it, and Google names "AI agents that generate and execute code, often without supervision" among its use cases, with limits to know about: no `hostPath`, no port forwarding, Linux nodes only, and host-kernel tools such as Falco can't see the system calls inside the sandbox, so runtime detection needs another source there ([Google Cloud: GKE Sandbox](https://docs.cloud.google.com/kubernetes-engine/docs/concepts/sandbox-pods)).
- **Firecracker microVMs** give each sandbox its own lightweight VM; the project claims boot in under 125 ms and under 5 MiB of overhead per VM, and it powers AWS Lambda ([Firecracker](https://firecracker-microvm.github.io/)). Kata Containers and several agent-sandbox vendors build on it.
- In Kubernetes, a `RuntimeClass` selects the sandboxed runtime per pod with `runtimeClassName` ([Kubernetes: RuntimeClass](https://kubernetes.io/docs/concepts/containers/runtime-class/)), so ordinary services stay on the default runtime and untrusted workloads don't.

The isolation layer is half of it. The rest is what the sandbox can reach:

- **No credentials inside.** No cloud role, no service account token, no API keys in the environment, no access to the metadata endpoint. If the agent needs to call a tool with privileges, the call goes out through a broker outside the sandbox that holds the credential and enforces policy.
- **Egress allowlisted, default deny.** A package mirror and the specific APIs the task needs, nothing else. Without egress, stolen data and a remote shell have nowhere to go ([Zero Trust & Segmentation](/docs/security/zero-trust)).
- **Short-lived and single-use.** One sandbox per task or session, destroyed afterwards, with CPU, memory, disk and wall-clock limits.
- **Logged.** Commands and network attempts recorded, so a blocked connection to an unknown host is a signal, not just a failure.

## Checklist

- **No host where a managed platform will do;** each layer you take on is a layer you patch.
- **Distroless or minimal images, by digest,** signed in CI and verified at admission against the CI identity.
- **Non-root, read-only root, no privilege escalation, `drop: ["ALL"]`, `RuntimeDefault` seccomp,** set in every pod spec.
- **Never privileged,** no host namespaces, no `hostPath`, no Docker socket.
- **`restricted` Pod Security Standard enforced** on every application namespace; exceptions written down.
- **Hosts replaced, not patched,** from rebuilt images on a regular rotation, on the vulnerability clock for KEV entries.
- **No interactive access by default;** the metadata service locked down; sensitive workloads on their own nodes.
- **CIS Benchmarks scanned continuously,** deviations recorded.
- **Runtime detection on,** with alerts routed to someone who can isolate a pod.
- **Untrusted and agent-written code in gVisor or microVM sandboxes,** with no credentials and default-deny egress.

## References

**Specifications**

- [Kubernetes: Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/), the privileged, baseline and restricted profiles and each restricted control
- [Kubernetes: Pod Security Admission](https://kubernetes.io/docs/concepts/security/pod-security-admission/), namespace labels for enforce, audit and warn
- [CIS Benchmarks](https://www.cisecurity.org/cis-benchmarks), consensus configuration recommendations including Docker, Kubernetes, EKS, GKE and AKS
- [NIST SP 800-190: Application Container Security Guide](https://csrc.nist.gov/pubs/sp/800/190/final), container risks and countermeasures, 2017

**Reference**

- [Kubernetes: Configure a security context](https://kubernetes.io/docs/tasks/configure-pod-container/security-context/), `readOnlyRootFilesystem`, `allowPrivilegeEscalation` and its default
- [Kubernetes: RuntimeClass](https://kubernetes.io/docs/concepts/containers/runtime-class/), selecting a sandboxed runtime per pod
- [Docker: Seccomp security profiles](https://docs.docker.com/engine/security/seccomp/), the default profile and the advice not to change it
- [Docker: container run, privileged](https://docs.docker.com/reference/cli/docker/container/run/#privileged), what `--privileged` grants
- [Sigstore: policy-controller](https://docs.sigstore.dev/policy-controller/overview/), admission-time signature and attestation verification
- [Bottlerocket](https://github.com/bottlerocket-os/bottlerocket), a container host OS with no shell, dm-verity and A/B updates
- [Falco documentation](https://falco.org/docs/), syscall-based runtime detection
- [AWS: GuardDuty Runtime Monitoring](https://docs.aws.amazon.com/guardduty/latest/ug/runtime-monitoring.html), managed runtime detection for EKS, ECS on Fargate and EC2
- [gVisor documentation](https://gvisor.dev/docs/), an application kernel between containers and the host
- [Google Cloud: GKE Sandbox](https://docs.cloud.google.com/kubernetes-engine/docs/concepts/sandbox-pods), gVisor for untrusted workloads including code-executing agents, and its limits
- [Firecracker](https://firecracker-microvm.github.io/), microVMs for multi-tenant container and function workloads
