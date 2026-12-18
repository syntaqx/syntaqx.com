+++
title = "Zero Trust & Segmentation"
nav_title = "Zero Trust"
description = "Zero trust in plain words, then the network behind it: identity-aware access, private subnets, allowlist security groups, service identity and egress."
category = "Security"
order = 719
tags = ["security", "zero-trust", "network", "segmentation", "egress"]
+++

Zero trust is a vendor category now, but the idea is plain and right: being on a network is not evidence you're allowed to do anything. NIST defines it as moving defenses "from static, network-based perimeters to focus on users, assets, and resources," with no implicit trust from network location or asset ownership ([NIST SP 800-207](https://csrc.nist.gov/pubs/sp/800/207/final), 2020). Every request proves who is making it, from what, for which resource, and the network lets one compromised thing reach as little as possible.

[Infrastructure & Employee Access](/docs/security/infrastructure-access) owns how *people* reach production: SSO, phishing-resistant MFA, device posture, just-in-time roles, and an identity-aware proxy instead of the VPN. This page owns the model and the network: segmentation, service identity and egress.

## The Model in Plain Words

SP 800-207's tenets reduce to four rules I check a design against:

1. **Every resource authenticates every caller:** person, service or pipeline. "Inside the VPC" is not an identity.
2. **Access is per resource and per session.** Reaching one system grants nothing on the next.
3. **Context counts:** who, from which device, in what state, when, for what action. A valid token from an unmanaged laptop is a different request from the same token on a managed one.
4. **Assume something is already compromised,** and keep each thing's blast radius small: segmented networks, least-privilege identities, egress only where it should go.

The network still matters, but as one control among several, each of which holds if the others fail.

CISA's [Zero Trust Maturity Model](https://www.cisa.gov/zero-trust-maturity-model) (version 2.0, April 2023) is the most useful yardstick for where you are. It scores five pillars (identity, devices, networks, applications and workloads, data) across four stages (traditional, initial, advanced, optimal), with visibility and analytics, automation and orchestration, and governance across all of them. It's written for US federal agencies but works as anyone's self-assessment. Companies that adopted SSO early often have identity a stage or two ahead of networks; this page closes that gap.

## Identity-Aware Access Instead of the VPN

For people reaching internal applications, an identity-aware proxy replaces the VPN ([Infrastructure Access](/docs/security/infrastructure-access#zero-trust-instead-of-the-vpn) explains why). Products differ mostly in where they sit:

| Example | Shape | Notes from its own docs |
| --- | --- | --- |
| [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/) | Edge proxy in front of any app | "Access is deny by default"; device posture and other non-identity attributes are "evaluated with each new HTTP request" |
| [Google IAP](https://docs.cloud.google.com/iap/docs/concepts-overview) | Proxy for apps on Google Cloud | "A central authorization layer for applications accessed by HTTPS," reached "without requiring a VPN" |
| [AWS Verified Access](https://docs.aws.amazon.com/verified-access/latest/ug/what-is-verified-access.html) | Proxy for apps in AWS | "Evaluates each application access request in real time" against identity and device trust providers, without a VPN |
| [Tailscale](https://tailscale.com/kb/1018/acls) | Mesh network with per-device identity | Policies are "deny-by-default," but note: with no `acls` section in the policy file, "Tailscale applies the default allow all policy" |

The Tailscale caveat generalizes: any of these can be configured into a flat network with extra steps. Default deny, per-application policy, identity-provider groups and posture checks make it zero trust, not the product.

### Device Posture

Posture turns "a valid login" into "a valid login from a laptop the company manages and can vouch for." The proxy asks the device management or endpoint agent (encryption on, OS current, screen lock set, EDR running) and decides per request. [Devices & Endpoints](/docs/security/devices) covers device trust; here it's just a signal. Start with one rule (production tools require a managed device) before building a scoring system.

## Segmentation: Design the Network to Contain

Segmentation keeps one compromised workload from becoming a compromised company. Cloud tools are cheap and declarative, so the design is mostly defaults applied consistently through [infrastructure as code](/docs/delivery/infrastructure-as-code).

### Accounts and VPCs

- **Separate accounts or projects per environment,** at minimum production and everything else. The account boundary is the strongest segmentation a cloud offers; IAM, billing and audit logs follow it ([Cloud Account Hardening](/docs/security/cloud-hardening)).
- **One VPC per environment,** connected only where a real dependency exists, never production to development.
- **Three subnet tiers:** public for load balancers and NAT only; private for the application; isolated for databases, with no internet route. Only load balancers get public IPs.

### Security Groups as Allowlists

Security groups (or firewall rules, network security groups) enforce segmentation. AWS's are allow-only and stateful, and its docs warn that opening SSH or RDP to `0.0.0.0/0` "enables anyone to access your instances from any IP address" ([AWS: security groups](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html)).

- **Reference groups, not CIDRs.** The database allows port 5432 from the `payments-api` group, not `10.0.0.0/16`. The rule follows the workload, and a new service in the same subnet doesn't inherit access.
- **One group per role,** named for it, with a description of why each rule exists.
- **No inbound SSH or RDP;** use session managers ([Infrastructure Access](/docs/security/infrastructure-access#hosts-clusters-and-databases)).
- **Mind the outbound default.** A new AWS security group allows all outbound traffic, which is where egress control usually dies (below).

In Kubernetes, NetworkPolicies with default-deny per namespace do the job ([Kubernetes Operations](/docs/operations/kubernetes#network-policies)).

### Private Endpoints for Managed Services

Private-subnet workloads still call the cloud's APIs (object storage, queues, secrets, the database service). Without private endpoints, that traffic goes through a NAT gateway to public endpoints, so the subnet needs an internet path. AWS PrivateLink connects a VPC to services "as if they were in your VPC," without "an internet gateway, NAT device, public IP address" ([AWS: What is PrivateLink?](https://docs.aws.amazon.com/vpc/latest/privatelink/what-is-privatelink.html)); Google's Private Service Connect and Azure Private Link do the same.

Private endpoints make isolated subnets practical. They also allow endpoint policies (only your buckets, only your account) and, on Google Cloud, VPC Service Controls perimeters that block "reading data from or copying data to a resource outside the perimeter" even with valid credentials ([Google Cloud: VPC Service Controls](https://docs.cloud.google.com/vpc-service-controls/docs/overview)). A stolen key used outside the perimeter gets nothing.

## Service Identity and East-West mTLS

Services calling each other is east-west traffic. Traditionally anything on the internal network is trusted. Zero trust gives each service a cryptographic identity, mutually authenticates with TLS, and authorizes by identity: "`checkout` may call `payments` on `POST /charges`," not "anything in `10.0.2.0/24` may connect to port 443."

- **SPIFFE** is the open standard for that identity: "short lived cryptographic identity documents" (SVIDs) issued to workloads, as X.509 certificates for TLS or JWTs ([SPIFFE overview](https://spiffe.io/docs/latest/spiffe-about/overview/)). SPIRE is its reference implementation.
- **Service meshes** deliver it without code changes. Istio "provisions strong identities to every workload with X.509 certificates," rotates them automatically, and in `STRICT` mode workloads "only accept mutual TLS traffic," with authorization policies at mesh, namespace or workload level ([Istio: Security](https://istio.io/latest/docs/concepts/security/)). Linkerd and the cloud meshes offer the same core.

When it's worth it:

| Situation | My default |
| --- | --- |
| A handful of services, one team, managed platform | Platform IAM between services (signed requests, workload identity tokens), TLS to managed services, security groups. No mesh. |
| Kubernetes with many services and teams | NetworkPolicies first; a strict-mTLS mesh when service pairs outgrow hand-reviewed policies |
| Regulated data in transit inside the network (cards, health records) | mTLS on every hop that carries it, at any size |
| Multiple clusters, clouds or on-premises | SPIFFE-style identity that spans them, not IP allowlists that don't |

A mesh is real operational weight: a control plane to upgrade, certificates to watch, latency, a new class of outage. Adopt one for a segmentation problem you can name, not a checkbox. Short of a mesh, the application can authenticate callers with the platform's workload identity tokens, for most of the benefit at much lower cost.

## Egress Control: The Most Skipped Control

Almost every serious intrusion needs to talk out. Stolen data has to leave (MITRE ATT&CK's [Exfiltration](https://attack.mitre.org/tactics/TA0010/) tactic: "The adversary is trying to steal data," often over the command-and-control channel or a web service), and remote control needs a channel back. Malware that can't reach its server is stuck; a web shell that can't call out is far less useful. Yet most networks allow all outbound traffic, and most teams never change it.

In the September 2025 npm worm, malware in compromised packages "scanned the environment for sensitive credentials" and sent them to an attacker-controlled endpoint; CISA advised blocking outbound connections to the webhook service it used ([CISA: Widespread supply chain compromise impacting npm ecosystem](https://www.cisa.gov/news-events/alerts/2025/09/23/widespread-supply-chain-compromise-impacting-npm-ecosystem)). An egress allowlist on the build or production network would have stopped the send, whatever the package did.

Egress control also contains the two newer ways an application gets tricked into calling out:

- **SSRF.** An application that fetches URLs for users can be steered to internal addresses or the metadata service ([API Security](/docs/security/api-security#api7-2023-server-side-request-forgery)). With an egress allowlist, even a successful SSRF reaches only the hosts you intended.
- **AI agents.** An agent reading untrusted content can be told to send what it knows to an attacker's URL ([AI & LLM Security](/docs/security/ai-security)). Egress control is the network form of breaking the lethal trifecta: if the agent can only reach its own APIs, the instruction has nowhere to go.

In order of effort:

1. **Isolated subnets for data stores,** with no route out.
2. **Private endpoints** for cloud services, so application subnets don't need a general internet path for them.
3. **Default-deny egress in Kubernetes** (allow DNS, then specific destinations) and security group outbound rules that name destinations instead of `0.0.0.0/0`.
4. **A domain allowlist at the VPC edge** for what must reach the internet (payment processors, email APIs, package mirrors). AWS Network Firewall, for example, filters HTTPS by TLS SNI and HTTP by `Host` header, and can check the destination IP was resolved for that domain so a forged SNI doesn't slip through ([AWS: domain list rule groups](https://docs.aws.amazon.com/network-firewall/latest/developerguide/stateful-rule-groups-domain-names.html)). Google's Secure Web Proxy, Azure Firewall or your own egress proxy fill the same slot.
5. **Log and alert on denied egress.** A production workload reaching for a host nobody allowed is among the highest-signal events you'll get ([Security Logging & Detection](/docs/security/detection)).

Run log-only for a couple of weeks to learn what leaves, then enforce. The list is usually shorter than people fear.

## Start Here

For a small company on a cloud, in order:

1. **Inventory what's internet-reachable:** every public IP, load balancer, bucket and open security group rule. Close what nobody can justify.
2. **Put internal tools behind an identity-aware proxy** with SSO and phishing-resistant MFA, and retire the VPN for people ([Infrastructure Access](/docs/security/infrastructure-access)).
3. **Give production its own account** and VPC, with no peering to development.
4. **Move databases to isolated subnets** and make security groups reference groups, not CIDRs.
5. **Add private endpoints** for the cloud services workloads use most.
6. **Turn on egress logging, then an allowlist,** starting with the build system and the most sensitive workload.
7. **Require managed devices** for production tools, using device-management posture.
8. **Score yourself on CISA's maturity model** yearly and pick the next pillar to advance a stage.
9. **Consider service identity and mTLS** when services and teams make network rules unreviewable, or regulated data crosses the internal network.

## References

**Specifications**

- [NIST SP 800-207: Zero Trust Architecture](https://csrc.nist.gov/pubs/sp/800/207/final), the definition and tenets of zero trust, August 2020
- [CISA: Zero Trust Maturity Model](https://www.cisa.gov/zero-trust-maturity-model), version 2.0 with four stages from traditional to optimal
- [CISA: Updated Zero Trust Maturity Model release](https://www.cisa.gov/news-events/news/cisa-releases-updated-zero-trust-maturity-model), April 11, 2023, the pillars and the new initial stage
- [MITRE ATT&CK: Exfiltration (TA0010)](https://attack.mitre.org/tactics/TA0010/), exfiltration over C2 channels and web services
- [SPIFFE overview](https://spiffe.io/docs/latest/spiffe-about/overview/), short-lived cryptographic workload identity

**Reference**

- [Cloudflare: Access policies](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/), deny by default and per-request posture checks
- [Google Cloud: Identity-Aware Proxy overview](https://docs.cloud.google.com/iap/docs/concepts-overview), application-level access without a VPN
- [AWS: What is Verified Access?](https://docs.aws.amazon.com/verified-access/latest/ug/what-is-verified-access.html), per-request evaluation against identity and device trust
- [Tailscale: Access control policies](https://tailscale.com/kb/1018/acls), deny by default, and allow-all when no policy is set
- [AWS: Security groups](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html), stateful allow rules, open SSH warnings, the default outbound rule
- [AWS: What is PrivateLink?](https://docs.aws.amazon.com/vpc/latest/privatelink/what-is-privatelink.html), private access to services without internet paths
- [Google Cloud: VPC Service Controls](https://docs.cloud.google.com/vpc-service-controls/docs/overview), service perimeters against exfiltration
- [Istio: Security concepts](https://istio.io/latest/docs/concepts/security/), workload certificates, strict mTLS and authorization policies
- [AWS: Network Firewall domain list rule groups](https://docs.aws.amazon.com/network-firewall/latest/developerguide/stateful-rule-groups-domain-names.html), egress filtering by SNI, Host header and resolved IP

**In practice**

- [CISA: Widespread supply chain compromise impacting npm ecosystem](https://www.cisa.gov/news-events/alerts/2025/09/23/widespread-supply-chain-compromise-impacting-npm-ecosystem), credential theft sent to an outside endpoint, and blocking that egress
