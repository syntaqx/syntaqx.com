+++
title = "Zero Trust & Segmentation"
nav_title = "Zero Trust"
description = "Zero trust in plain words, then the network behind it: identity-aware access, private subnets, allowlist security groups, service identity and egress."
category = "Security"
order = 719
tags = ["security", "zero-trust", "network", "segmentation", "egress"]
+++

Zero trust is a vendor category now, which makes it easy to dismiss. The idea underneath is plain and still right: being on a network should not be evidence that you're allowed to do anything. NIST's definition is that zero trust moves defenses "from static, network-based perimeters to focus on users, assets, and resources," and grants no implicit trust based on network location or on who owns the asset ([NIST SP 800-207](https://csrc.nist.gov/pubs/sp/800/207/final), 2020). In practice that means every request proves who is making it, from what, and for which resource, and the network is designed so that one compromised thing can reach as little as possible.

[Infrastructure & Employee Access](/docs/security/infrastructure-access) owns how *people* reach production: SSO, phishing-resistant MFA, device posture, just-in-time roles, and replacing the VPN with an identity-aware proxy. This page owns the model and the network: how workloads are segmented, how services prove who they are to each other, and how traffic leaves.

## The Model in Plain Words

SP 800-207's tenets reduce to four rules I can check a design against:

1. **Every resource authenticates every caller,** whether the caller is a person, a service or a pipeline. "Inside the VPC" is not an identity.
2. **Access is per resource and per session.** Reaching one system grants nothing on the next one.
3. **Context counts.** Who, from which device, in what state, at what time, for what action. A valid token from an unmanaged laptop is a different request from the same token on a managed one.
4. **Assume something is already compromised,** and design so the blast radius of any one thing is small: segmented networks, least-privilege identities, egress that only goes where it should.

The network still matters. It stops being the *only* control and becomes one of several, each of which would hold even if the others failed.

CISA's [Zero Trust Maturity Model](https://www.cisa.gov/zero-trust-maturity-model) (version 2.0, April 2023) is the most useful yardstick for where you are. It scores five pillars (identity, devices, networks, applications and workloads, data) across four stages: traditional, initial, advanced and optimal, with visibility and analytics, automation and orchestration, and governance running across all of them. It's written for US federal agencies, but the pillar-by-stage grid works as a self-assessment for anyone. A company that adopted SSO early often finds identity a stage or two ahead of networks, and that gap is what this page closes.

## Identity-Aware Access Instead of the VPN

For people reaching internal applications, the identity-aware proxy is the replacement for the VPN, and [Infrastructure Access](/docs/security/infrastructure-access#zero-trust-instead-of-the-vpn) explains why. The products differ mostly in where they sit:

| Example | Shape | Notes from its own docs |
| --- | --- | --- |
| [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/) | Proxy at the edge, in front of any app | "Access is deny by default"; device posture and other non-identity attributes are "evaluated with each new HTTP request" |
| [Google IAP](https://docs.cloud.google.com/iap/docs/concepts-overview) | Proxy in front of apps on Google Cloud | "A central authorization layer for applications accessed by HTTPS," reached "without requiring a VPN" |
| [AWS Verified Access](https://docs.aws.amazon.com/verified-access/latest/ug/what-is-verified-access.html) | Proxy in front of apps in AWS | "Evaluates each application access request in real time" against identity and device trust providers, without a VPN |
| [Tailscale](https://tailscale.com/kb/1018/acls) | Mesh network with per-device identity | Policies are "deny-by-default," but note: with no `acls` section in the policy file, "Tailscale applies the default allow all policy" |

The Tailscale caveat generalizes: every one of these tools can be configured into a flat network with extra steps. Default deny, per-application policy, groups from the identity provider, and posture checks are what make it zero trust; the product alone doesn't.

### Device Posture

Device posture is the input that turns "a valid login" into "a valid login from a laptop the company manages and can vouch for." The proxy asks the device management or endpoint agent (encryption on, OS current, screen lock set, EDR running) and decides per request. [Devices & Endpoints](/docs/security/devices) covers what makes a device trustworthy; this page only needs the result as a signal. Start with one rule (production tools require a managed device) before building a scoring system.

## Segmentation: Design the Network to Contain

Segmentation is how you keep one compromised workload from being a compromised company. In a cloud, the tools are cheap and declarative, so the design is mostly a set of defaults applied consistently through [infrastructure as code](/docs/delivery/infrastructure-as-code).

### Accounts and VPCs

- **Separate accounts or projects per environment,** at minimum production and everything else. The account boundary is the strongest segmentation a cloud gives you; IAM, billing and audit logs all follow it ([Cloud Account Hardening](/docs/security/cloud-hardening)).
- **One VPC per environment,** connected to others only where a real dependency exists, and never production to development.
- **Three subnet tiers:** public subnets hold only load balancers and NAT; private subnets hold the application; isolated subnets hold databases and have no route to the internet at all. Nothing but a load balancer gets a public IP.

### Security Groups as Allowlists

Security groups (and their equivalents, firewall rules and network security groups) are where segmentation is actually enforced. AWS's are allow-only and stateful, and its documentation warns that opening SSH or RDP to `0.0.0.0/0` "enables anyone to access your instances from any IP address" ([AWS: security groups](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html)).

- **Reference groups, not CIDRs.** The database allows port 5432 from the `payments-api` group, not from `10.0.0.0/16`. The rule then follows the workload, and a new service in the same subnet doesn't inherit access.
- **One group per role,** named for it, with a description that says why each rule exists.
- **No inbound SSH or RDP at all,** with session managers instead ([Infrastructure Access](/docs/security/infrastructure-access#hosts-clusters-and-databases)).
- **Mind the outbound default.** A new AWS security group allows all outbound traffic unless you change it. That default is where egress control usually dies (below).

Inside Kubernetes, the same job falls to NetworkPolicies with a default-deny per namespace ([Kubernetes Operations](/docs/operations/kubernetes#network-policies)).

### Private Endpoints for Managed Services

Workloads in private subnets still need the cloud's own APIs (object storage, queues, secrets, the database service). Without private endpoints, that traffic leaves through a NAT gateway to public endpoints, which means the subnet needs an internet path. AWS PrivateLink connects a VPC to services "as if they were in your VPC," without "an internet gateway, NAT device, public IP address" ([AWS: What is PrivateLink?](https://docs.aws.amazon.com/vpc/latest/privatelink/what-is-privatelink.html)); Google's Private Service Connect and Azure Private Link do the same.

Private endpoints are what make an isolated subnet practical. They also let you write endpoint policies (only your own buckets, only your own account) and, on Google Cloud, wrap services in VPC Service Controls perimeters that block "reading data from or copying data to a resource outside the perimeter" even with valid credentials ([Google Cloud: VPC Service Controls](https://docs.cloud.google.com/vpc-service-controls/docs/overview)). That last property matters: a stolen key used from outside the perimeter gets nothing.

## Service Identity and East-West mTLS

Inside the network, services call each other ("east-west" traffic). The traditional answer is to trust anything on the internal network. The zero trust answer is that each service has a cryptographic identity, connections are mutually authenticated with TLS, and authorization is by identity: "`checkout` may call `payments` on `POST /charges`," not "anything in `10.0.2.0/24` may connect to port 443."

- **SPIFFE** is the open standard for that identity: "short lived cryptographic identity documents" (SVIDs) issued to workloads, as X.509 certificates for TLS or JWTs for tokens ([SPIFFE overview](https://spiffe.io/docs/latest/spiffe-about/overview/)). SPIRE is its reference implementation.
- **Service meshes** deliver it without code changes. Istio "provisions strong identities to every workload with X.509 certificates," rotates them automatically, and in `STRICT` mode workloads "only accept mutual TLS traffic," with authorization policies at mesh, namespace or workload level ([Istio: Security](https://istio.io/latest/docs/concepts/security/)). Linkerd and the cloud meshes offer the same core.

When it's worth it:

| Situation | My default |
| --- | --- |
| A handful of services, one team, managed platform | Platform IAM between services (signed requests, workload identity tokens), TLS to managed services, security groups. No mesh. |
| Kubernetes with many services and teams | NetworkPolicies first; a mesh with strict mTLS when the number of service pairs outgrows reviewing policies by hand |
| Regulated data in transit inside the network (cards, health records) | mTLS between every hop that carries it, whatever the size |
| Multiple clusters, clouds or on-premises | SPIFFE-style identity that works across them, rather than IP allowlists that don't |

A mesh is real operational weight: a control plane to upgrade, certificates to watch, latency, and a new class of outage. Adopt it to solve a segmentation problem you can name, not as a checkbox. Short of a mesh, the application can still authenticate callers itself with workload identity tokens from the platform, which buys most of the benefit at much lower cost.

## Egress Control: The Most Skipped Control

Almost every serious intrusion needs to talk out. Stolen data has to leave (MITRE ATT&CK's [Exfiltration](https://attack.mitre.org/tactics/TA0010/) tactic: "The adversary is trying to steal data," often over the command-and-control channel or a web service), and remote control needs a channel back to the attacker. Malware that can't reach its server is stuck; a web shell that can't call out is far less useful. Yet most networks allow all outbound traffic by default, and most teams never change it.

The npm worm of September 2025 is a recent example: malware in compromised packages "scanned the environment for sensitive credentials" and sent them to an attacker-controlled endpoint, and CISA's guidance included blocking outbound connections to the webhook service it used ([CISA: Widespread supply chain compromise impacting npm ecosystem](https://www.cisa.gov/news-events/alerts/2025/09/23/widespread-supply-chain-compromise-impacting-npm-ecosystem)). A build or production network with an egress allowlist would have stopped the send, whatever the package did.

Egress control also contains the two newer ways an application gets tricked into calling out:

- **SSRF.** An application that fetches URLs on a user's behalf can be steered to internal addresses or the metadata service ([API Security](/docs/security/api-security#api7-2023-server-side-request-forgery)). An egress allowlist means even a successful SSRF can only reach the hosts you meant it to.
- **AI agents.** An agent that reads untrusted content can be instructed to send what it knows to an attacker's URL ([AI & LLM Security](/docs/security/ai-security)). Egress control is the network form of breaking the lethal trifecta: if the agent's environment can only reach the APIs it was built for, the instruction has nowhere to go.

How to do it, in order of effort:

1. **Isolated subnets for data stores,** with no route out at all.
2. **Private endpoints** for cloud services, so application subnets don't need a general internet path for them.
3. **Default-deny egress in Kubernetes** (allow DNS, then the specific destinations) and outbound rules on security groups that name destinations instead of `0.0.0.0/0`.
4. **A domain allowlist at the edge of the VPC** for whatever must reach the internet (payment processors, email APIs, package mirrors). AWS Network Firewall, for example, filters HTTPS by the TLS SNI and HTTP by the `Host` header, and can also check that the destination IP was actually resolved for that domain so a forged SNI doesn't slip through ([AWS: domain list rule groups](https://docs.aws.amazon.com/network-firewall/latest/developerguide/stateful-rule-groups-domain-names.html)). Google's Secure Web Proxy and Azure Firewall fill the same slot; an egress proxy you run works too.
5. **Log denied egress and alert on it.** A production workload trying to reach a host nobody allowed is one of the highest-signal events you'll get ([Security Logging & Detection](/docs/security/detection)).

Start in log-only mode for a couple of weeks to learn what actually leaves, then enforce. The list is usually shorter than people fear.

## Start Here

For a small company on a cloud, in order:

1. **Inventory what's reachable from the internet:** every public IP, load balancer, bucket and open security group rule. Close what nobody can justify.
2. **Put internal tools behind an identity-aware proxy** with SSO and phishing-resistant MFA, and retire the VPN for people ([Infrastructure Access](/docs/security/infrastructure-access)).
3. **Separate production into its own account,** with its own VPC and no peering to development.
4. **Move databases to isolated subnets** and rewrite security groups to reference groups, not CIDRs.
5. **Add private endpoints** for the cloud services workloads use most.
6. **Turn on egress logging, then an egress allowlist,** starting with the build system and the most sensitive workload.
7. **Require managed devices** for production tools, using posture from device management.
8. **Score yourself on CISA's maturity model** once a year and pick the next pillar to move a stage.
9. **Consider service identity and mTLS** when the number of services and teams makes network rules unreviewable, or when regulated data crosses the internal network.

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
