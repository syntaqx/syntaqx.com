+++
title = "Cloud Account Hardening"
description = "The day-one baseline for AWS, GCP and Azure: sealed root accounts, an organization with guardrails, an account per environment, central audit logs, posture."
category = "Security"
order = 717
tags = ["security", "cloud", "aws", "gcp", "azure", "iam"]
+++

A new cloud account starts open: one all-powerful identity, every default region available, every service callable, and nothing watching. Most cloud breaches don't need a clever exploit; they need one leaked credential and an account with no fences inside it. Hardening is building those fences on day one, before the first workload, because retrofitting an organization structure under running production is a migration project.

This page is the account-level baseline: root and break-glass identities, the organization and its guardrails, how accounts are split, central audit logging, posture tooling and the cost signal. How people and pipelines get *into* those accounts (SSO, roles, just-in-time access, OIDC for CI) is [Infrastructure & Employee Access](/docs/security/infrastructure-access); where the remaining secrets live is [Secrets Management](/docs/security/secrets-management). The three clouds use different words for the same shapes:

| Concept | AWS | Google Cloud | Azure |
| --- | --- | --- | --- |
| Top-level container | Organization (management account) | Organization | Tenant root management group |
| Grouping | Organizational units | Folders | Management groups |
| Unit of isolation and billing | Account | Project | Subscription |
| Preventive guardrails | Service control policies, resource control policies | Organization policies | Azure Policy |
| Control-plane audit log | CloudTrail | Cloud Audit Logs | Activity log |
| Posture and threat detection | Security Hub CSPM, GuardDuty | Security Command Center | Defender for Cloud |

My default: an organization from the first day, the management account holding nothing but the organization, a separate account (project, subscription) for each environment and for logs and security tooling, deny-by-default guardrails applied from code, an organization-wide audit trail no workload account can touch, posture checks and threat detection on in every region, and a cost anomaly alert routed to a person.

## Seal the Root and Break-Glass Identities

Every cloud has an identity above IAM: the AWS account root user, the Google Workspace or Cloud Identity super administrator, the Azure tenant's Global Administrator. They can undo every control below them, so they're used almost never and guarded like it.

- **AWS root.** AWS requires MFA on the root user of every account type and allows up to eight MFA devices; register at least two FIDO security keys, never create root access keys, and split the password and the keys between two groups so no one person holds both ([AWS: Root user best practices](https://docs.aws.amazon.com/IAM/latest/UserGuide/root-user-best-practices.html)). Use a group email address for the root login, and keep the recovery email and phone with different people, since together they can reset the root password. In an organization, go further: AWS recommends "removing root user credentials from member accounts," after which member accounts "can't sign in to their root user or perform password recovery," and the few root-only tasks are done centrally from the management account.
- **Google super admin.** Google's guidance: super admin permissions "are not necessary for use in the daily administration of your organization," so keep super admin on separate accounts outside the Organization Administrator group and "use a security key or other physical authentication device to enforce two-step verification" ([Google Cloud: Super admin best practices](https://docs.cloud.google.com/resource-manager/docs/super-admin-best-practices)).
- **Azure.** Keep dedicated emergency access accounts for when normal sign-in is broken. Azure now enforces MFA on all sign-ins that manage resources, including break-glass accounts, and Microsoft recommends passkeys (FIDO2) or certificate-based authentication for them ([Microsoft Entra: Mandatory MFA](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-mandatory-multifactor-authentication)).

On every cloud: alert on each use of these identities to the security channel, review every use afterwards, and test the procedure on a schedule ([Just-in-Time Access and Break-Glass](/docs/security/infrastructure-access#just-in-time-access-and-break-glass)).

## An Organization, Not an Account

A single account means every workload, every engineer and every leaked key shares one blast radius. An organization gives you a place above the accounts to set rules the accounts can't override.

- **AWS Organizations** with service control policies (SCPs) and resource control policies (RCPs). SCPs cap what IAM principals *in* your accounts can do; RCPs cap what anyone, including principals outside your organization, can do *to* your resources. Neither grants anything: "No permissions are granted by an SCP" ([AWS: SCPs](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_scps.html), [AWS: RCPs](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_rcps.html)). Both have a hole you must design around: they "don't affect users or roles in the management account," and they don't restrict service-linked roles. So the management account runs nothing but the organization, billing and identity, and nobody works in it day to day.
- **Google Cloud organization policies** apply constraints at the organization, folder or project. Organizations created on or after May 3, 2024 start with a secure-by-default set enforced, including blocking service account key creation and upload, keeping default service accounts from getting the Editor role, restricting sharing to your own domains, and uniform bucket-level access ([Google Cloud: Secure by default organizations](https://docs.cloud.google.com/resource-manager/docs/secure-by-default-organizations)). Older organizations should apply the same list on purpose.
- **Azure management groups** sit above subscriptions; policy and role assignments "cascade by inheritance to all associated subscriptions," up to six levels deep, and every subscription folds up to one root management group, where "any assignment of user access or policy... applies to all resources within the directory" ([Azure: Management groups](https://learn.microsoft.com/en-us/azure/governance/management-groups/overview)). Keep root assignments to the few that truly must apply everywhere.

Test guardrails before attaching them at the top. AWS "strongly recommends that you don't attach SCPs to the root of your organization without thoroughly testing," starting with an OU you move accounts into a few at a time and checking CloudTrail for access-denied errors.

## Separate Accounts per Environment

An account (project, subscription) is the strongest boundary the cloud gives you for free: IAM, quotas, billing and blast radius all stop at its edge. Split along it.

| Account | Holds | Who gets in |
| --- | --- | --- |
| Management | The organization, billing, SSO configuration | Two or three administrators, through break-glass-grade controls |
| Log archive | The organization's audit logs, write-only from everywhere else | Security, read-only |
| Security tooling | Delegated administrator for posture and threat detection | Security |
| Production | Production workloads | Read-only by default, writes through the pipeline ([Infrastructure Access](/docs/security/infrastructure-access#cloud-iam-roles-not-users)) |
| Staging, development | Pre-production workloads | Engineers, scoped |
| Sandbox | Experiments, with a budget and an expiry | Anyone, with nothing that touches production data |

Each environment gets its own account per workload or product once there's more than one team, so a compromised development role can't read a production bucket because the IAM boundary sits between them, not a naming convention. [Environments & Configuration](/docs/operations/environments) covers what each environment is for; this is how they're fenced.

## Central Audit Logging

Every control-plane action in every account goes to a log the account's own administrators can't change or delete.

- **AWS:** an organization trail logs "all events for all AWS accounts in that organization," and users in member accounts "do not have sufficient permissions to delete organization trails, turn logging on or off, change what types of events are logged" ([AWS: Creating a trail for an organization](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/creating-trail-organization.html)). Deliver it to a bucket in the log archive account with versioning and object lock, readable by security only.
- **Google Cloud:** Admin Activity audit logs "are always written; you can't configure, exclude, or disable them," but Data Access audit logs are off by default for every service except BigQuery ([Google Cloud: Cloud Audit Logs overview](https://docs.cloud.google.com/logging/docs/audit)). Turn Data Access logs on for the services that hold sensitive data, and route everything to a log bucket in a dedicated project with an aggregated sink at the organization.
- **Azure:** the activity log is kept for 90 days and then deleted; a diagnostic setting sends it to a Log Analytics workspace or storage for longer ([Azure Monitor: Activity log](https://learn.microsoft.com/en-us/azure/azure-monitor/platform/activity-log)). Set it at the management group *and* per subscription: Microsoft notes some subscription events don't propagate to management-group settings. Note also that the activity log "isn't an authentication or authorization audit log"; rejected requests don't appear in it, so sign-in logs from Entra ID go to the same place.

Retention, tamper-evidence and what to alert on are in [Audit Trails](/docs/building-blocks/audit-trails#make-it-tamper-evident) and [Security Logging & Detection](/docs/security/detection).

## Guardrails

Guardrails are the rules no one inside an account can break, set at the organization and applied from code. The first set:

- **Stay in the organization, keep the lights on.** Deny leaving the organization, and deny stopping or deleting the audit trail, the config recorder and the threat detector.
- **Regions you use, and no others.** On AWS, regions launched before March 20, 2019 are enabled by default "and cannot be enabled or disabled"; later ones are opt-in ([AWS: Enable or disable Regions](https://docs.aws.amazon.com/accounts/latest/reference/manage-acct-regions.html)). So disabling isn't enough; deny the unused regions with the `aws:RequestedRegion` condition. Attackers spin up resources in regions nobody looks at. The same page notes that cross-region inference for generative AI services such as Bedrock may route to regions you haven't enabled, which matters if data residency is the reason for the restriction. Azure Policy assigned at a management group does the same; Microsoft's own example of a management group policy is one that limits the regions available for VM creation.
- **No public storage.** New S3 buckets have had Block Public Access on and ACLs off by default since April 2023, with "no change for existing buckets" ([AWS: S3 default security settings](https://aws.amazon.com/about-aws/whats-new/2022/12/amazon-s3-automatically-enable-block-public-access-disable-access-control-lists-buckets-april-2023/)); turn on account-level Block Public Access everywhere and deny changing it. On Google Cloud, keep uniform bucket-level access enforced, and apply the equivalent public-access settings to Azure storage by policy.
- **Encryption by default.** S3 has encrypted every new object with SSE-S3 since January 5, 2023 ([AWS: S3 default encryption](https://docs.aws.amazon.com/AmazonS3/latest/userguide/default-bucket-encryption.html)); check the equivalent default for every storage service you use. Default encryption protects against a stolen disk, not a stolen credential; customer-managed keys with their own access policy are what separate "can reach the bucket" from "can read the data" ([Encryption at Rest](/docs/security/encryption-at-rest)).
- **No long-lived keys.** Deny creating IAM users and access keys on AWS, keep Google's key-creation constraint on, and on Azure move automation off user accounts: since October 1, 2025, Azure requires MFA for user accounts creating, updating or deleting resources through the CLI, PowerShell, SDKs, REST and IaC tools, and Microsoft recommends migrating them to workload identities. Google's workload identity federation "eliminates the maintenance and security burden associated with service account keys" for workloads running elsewhere ([Google Cloud: Workload Identity Federation](https://docs.cloud.google.com/iam/docs/workload-identity-federation)). The pattern for people and CI is in [No Long-Lived Keys, Anywhere](/docs/security/infrastructure-access#no-long-lived-keys-anywhere).

An abbreviated deny-list SCP for workload OUs. The region statement exempts global services through `NotAction`; the list here is abbreviated, so add every global service you use and test in a sandbox OU first:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DenyUnapprovedRegions",
      "Effect": "Deny",
      "NotAction": ["iam:*", "organizations:*", "sts:*", "support:*", "budgets:*", "cloudfront:*", "route53:*"],
      "Resource": "*",
      "Condition": { "StringNotEquals": { "aws:RequestedRegion": ["us-east-1", "us-west-2"] } }
    },
    {
      "Sid": "KeepSecurityServicesOn",
      "Effect": "Deny",
      "Action": [
        "cloudtrail:StopLogging", "cloudtrail:DeleteTrail",
        "config:StopConfigurationRecorder", "config:DeleteConfigurationRecorder",
        "guardduty:DeleteDetector", "guardduty:DisassociateFromAdministratorAccount"
      ],
      "Resource": "*"
    },
    {
      "Sid": "NoIamUsersOrAccessKeys",
      "Effect": "Deny",
      "Action": ["iam:CreateUser", "iam:CreateAccessKey"],
      "Resource": "*"
    },
    {
      "Sid": "StayInTheOrganization",
      "Effect": "Deny",
      "Action": "organizations:LeaveOrganization",
      "Resource": "*"
    }
  ]
}
```

Exceptions (the role that deploys the security tooling, a vendor integration that truly needs a key) go in an `aws:PrincipalArn` condition on the specific statement, reviewed like code, never as a separate OU where the rules quietly don't apply.

## Posture and Threat Detection

Guardrails prevent what you anticipated. Posture tools find what you didn't, by checking every resource against a benchmark continuously, and threat detection watches the logs for behavior that looks like an attacker.

- **AWS:** Security Hub CSPM runs checks against the AWS Foundational Security Best Practices standard, CIS, PCI DSS and NIST, and collects findings from GuardDuty, Inspector and Macie; it needs AWS Config recording, and full CIS coverage needs it enabled in all supported regions ([AWS: Security Hub CSPM](https://docs.aws.amazon.com/securityhub/latest/userguide/what-is-securityhub.html)). GuardDuty analyzes CloudTrail management events, VPC flow logs and DNS logs out of the box and detects compromised credentials and "unauthorized cryptomining activity," among others ([AWS: What is GuardDuty?](https://docs.aws.amazon.com/guardduty/latest/ug/what-is-guardduty.html)). Both offer 30-day free trials; enable them organization-wide through a delegated administrator in the security account.
- **Google Cloud:** Security Command Center covers misconfiguration and threat detection in Standard, Premium and Enterprise tiers, with Enterprise being retired into Premium on or after May 21, 2027 ([Google Cloud: Security Command Center overview](https://docs.cloud.google.com/security-command-center/docs/security-command-center-overview)).
- **Azure:** Defender for Cloud's Foundational CSPM is "available at no cost," with a secure score and recommendations against the Microsoft Cloud Security Benchmark across Azure, AWS and GCP; the paid Defender CSPM adds attack path analysis and risk prioritization ([Microsoft Defender for Cloud: CSPM](https://learn.microsoft.com/en-us/azure/defender-for-cloud/concept-cloud-security-posture-management)).
- **CIS Benchmarks** exist for all three (AWS Foundations 7.1.0, Google Cloud Platform Foundation 5.0.1 and Microsoft Azure Foundations 7.0.0 at the time of writing) and are what most auditors and posture tools map to ([CIS Benchmarks](https://www.cisecurity.org/cis-benchmarks)).

Findings without owners are noise. Route each one to the team that owns the account, set the same remediation clock you use for [vulnerabilities](/docs/security/vulnerability-management#remediation-targets), and fix the guardrail or the module that let it happen, not only the instance.

## Billing Alerts Are Security Alerts

A compromised cloud account usually shows up on the bill before anywhere else. Attackers with stolen keys launch the largest instances they can in regions you don't watch and mine cryptocurrency, or, increasingly, call expensive AI models. GuardDuty's AI Protection plan exists to catch "anomalous model invocations and cost harvesting attacks" on Bedrock, Bedrock AgentCore and SageMaker AI.

- **Anomaly detection on, routed to a person.** AWS Cost Anomaly Detection's managed monitors "automatically track costs across all your accounts" and alert by email or SNS ([AWS: Cost Anomaly Detection](https://docs.aws.amazon.com/cost-management/latest/userguide/getting-started-ad.html)); Google and Azure have budgets and anomaly alerts with the same job.
- **Budgets on every sandbox and development account,** with alerts well below the limit.
- **A spike is an incident** until proven otherwise: check the regions and services, then the credentials. [Cost & FinOps](/docs/operations/cost-and-finops#budgets-and-anomaly-alerts) covers the routine side.

## Leaked Keys Move at Machine Speed

Automated scanners watch public code hosts for credentials constantly. In Palo Alto Networks Unit 42's 2023 experiment, an attacker "was able to detect and use the exposed IAM credentials within five minutes of their initial exposure on GitHub," and AWS's own automatic quarantine policy, applied within two minutes because GitHub's secret scanning notified AWS, didn't stop the reconnaissance that followed ([Unit 42: Tracking malicious operations of exposed IAM keys](https://unit42.paloaltonetworks.com/malicious-operations-of-exposed-iam-keys-cryptojacking/)). No human rotation process runs in five minutes. The only defenses that work at that speed are the ones in place before the leak: no long-lived keys to leak, guardrails that cap what a leaked key can do, and detection that fires on first use.

AI made the payoff bigger. Sysdig named the pattern **LLMjacking** in May 2024: stolen cloud credentials, taken through a vulnerable Laravel application, used to call hosted large language models on the victim's account, at a worst-case cost it estimated at "over $46,000 per day" ([Sysdig: LLMjacking](https://www.sysdig.com/blog/llmjacking-stolen-cloud-credentials-used-in-new-ai-attack)). Model access is now one of the most valuable things a cloud credential grants, and API keys for model providers are credentials of the same class.

- **Deny model services in accounts that don't use them,** by SCP or organization policy, the same way you deny unused regions.
- **Quotas and budgets on model usage** where you do use them, low enough that abuse hits a limit before it hits the bill.
- **Treat model provider API keys as production secrets:** in the secrets manager, scoped per service, rotated, and covered by secret scanning ([Secrets Management](/docs/security/secrets-management)).
- **Alert on first use** of model APIs in an account and on model invocations from unfamiliar principals.

The thesis of this section holds here too: none of these controls is new. What AI changed is how quickly a mistake is found and how much it costs, so the baseline has to be automatic and in place before the first workload.

## Infrastructure as Code Is the Enforcement Point

Every item on this page is configuration, and configuration done by hand drifts. The organization, its OUs or folders, the guardrail policies, the log archive, the security tooling enrollment and each new account's baseline are created by code in a repository, reviewed and applied by the pipeline ([Infrastructure as Code](/docs/delivery/infrastructure-as-code)). New accounts come from an account factory that applies the baseline before anyone can sign in. Policy checks in CI catch the misconfiguration in the plan, before it exists ([Policy as Code](/docs/delivery/infrastructure-as-code#policy-as-code)), and drift detection catches anything changed by hand after. The vendors publish starting points under names like AWS Control Tower, Google's enterprise foundations blueprint and Azure landing zones; whichever you start from, the result should live in your repository, not in a console wizard's memory.

## Checklist

- **Root and super admin** with two or more security keys, no access keys, split custody, alerts on use; member-account root credentials removed on AWS.
- **Break-glass accounts** on each cloud, passkey or certificate MFA, tested on a schedule.
- **An organization** with the management account running nothing but the organization.
- **Separate accounts** for management, log archive, security tooling and each environment.
- **Organization-wide audit logging** to a locked log account: CloudTrail organization trail, Cloud Audit Logs with Data Access where it matters, Azure activity log exported per subscription and management group.
- **Guardrails from code:** approved regions only, no public storage, security services can't be turned off, no IAM users or access keys, can't leave the organization.
- **Encryption** on by default, customer-managed keys where access separation matters.
- **No long-lived credentials;** automation on workload identities.
- **Posture and threat detection** on in every region through a delegated administrator, mapped to the CIS Benchmark, findings routed to owners.
- **Cost anomaly alerts** to a person; budgets on non-production accounts.
- **Model services denied** where unused, quota-limited where used, keys treated as production secrets.
- **All of it in code,** with an account factory and drift detection.

## References

**Reference**

- [AWS: Root user best practices](https://docs.aws.amazon.com/IAM/latest/UserGuide/root-user-best-practices.html), MFA requirements, no root access keys, split custody, removing member-account root credentials
- [AWS: Service control policies](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_scps.html), no permissions granted, management account and service-linked role exemptions, testing before attaching at the root
- [AWS: Resource control policies](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_rcps.html), limits on access to resources from inside and outside the organization
- [AWS: Creating a trail for an organization](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/creating-trail-organization.html), organization trails that member accounts can't modify
- [AWS: Enable or disable Regions](https://docs.aws.amazon.com/accounts/latest/reference/manage-acct-regions.html), default versus opt-in regions, `aws:RequestedRegion`, cross-region inference
- [AWS: S3 Block Public Access and ACLs disabled by default](https://aws.amazon.com/about-aws/whats-new/2022/12/amazon-s3-automatically-enable-block-public-access-disable-access-control-lists-buckets-april-2023/), the April 2023 change for new buckets
- [AWS: Configuring S3 default encryption](https://docs.aws.amazon.com/AmazonS3/latest/userguide/default-bucket-encryption.html), SSE-S3 on all new objects since January 5, 2023
- [AWS: Security Hub CSPM](https://docs.aws.amazon.com/securityhub/latest/userguide/what-is-securityhub.html), standards, aggregated findings, AWS Config dependency and the free trial
- [AWS: What is GuardDuty?](https://docs.aws.amazon.com/guardduty/latest/ug/what-is-guardduty.html), foundational data sources, cryptomining detection and AI Protection
- [AWS: Cost Anomaly Detection](https://docs.aws.amazon.com/cost-management/latest/userguide/getting-started-ad.html), managed monitors and alert subscriptions
- [Google Cloud: Super admin best practices](https://docs.cloud.google.com/resource-manager/docs/super-admin-best-practices), separate accounts and security keys for super admins
- [Google Cloud: Secure by default organizations](https://docs.cloud.google.com/resource-manager/docs/secure-by-default-organizations), the constraints enforced on organizations created from May 3, 2024
- [Google Cloud: Cloud Audit Logs overview](https://docs.cloud.google.com/logging/docs/audit), Admin Activity always on, Data Access off by default
- [Google Cloud: Workload Identity Federation](https://docs.cloud.google.com/iam/docs/workload-identity-federation), access without service account keys
- [Google Cloud: Security Command Center overview](https://docs.cloud.google.com/security-command-center/docs/security-command-center-overview), capabilities and service tiers
- [Azure: Management groups](https://learn.microsoft.com/en-us/azure/governance/management-groups/overview), inheritance, depth and the root management group
- [Azure Monitor: Activity log](https://learn.microsoft.com/en-us/azure/azure-monitor/platform/activity-log), 90-day retention, diagnostic settings and what the log doesn't capture
- [Microsoft Entra: Mandatory MFA for Azure](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-mandatory-multifactor-authentication), enforcement phases, break-glass accounts and workload identities
- [Microsoft Defender for Cloud: CSPM](https://learn.microsoft.com/en-us/azure/defender-for-cloud/concept-cloud-security-posture-management), free Foundational CSPM and the paid plan
- [CIS Benchmarks](https://www.cisecurity.org/cis-benchmarks), foundations benchmarks for AWS, Google Cloud and Azure

**In practice**

- [Unit 42: Tracking malicious operations of exposed IAM keys](https://unit42.paloaltonetworks.com/malicious-operations-of-exposed-iam-keys-cryptojacking/), October 30, 2023, credentials used within five minutes of exposure
- [Sysdig: LLMjacking](https://www.sysdig.com/blog/llmjacking-stolen-cloud-credentials-used-in-new-ai-attack), May 6, 2024, stolen cloud credentials used to run hosted language models at the victim's expense
