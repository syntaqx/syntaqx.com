+++
title = "Security Logging & Detection"
nav_title = "Detection"
description = "Logging that answers what an attacker touched and what left, keeping those logs out of reach, and the few detections worth waking someone up for."
category = "Security"
order = 722
tags = ["security", "logging", "detection", "siem", "incident-response"]
+++

The first two questions in any breach are "what did they touch?" and "what left?" Every answer comes from a log, and a log you didn't keep can't be bought after the fact. The teams that scope a breach in hours instead of weeks aren't smarter during the incident; they decided months earlier which events to record, where to keep them, and how long. This page is that decision, plus the small set of detections that turn those logs into a page while the attacker is still working.

Two neighbours own the rest. The audit records your own product writes (who changed which customer's data, and why) are [Audit Trails](/docs/building-blocks/audit-trails), and diagnostic logging for engineers is [Logs](/docs/observability/logs). What to do once something fires is [Security Incidents & Breaches](/docs/security/breach-response).

## Log to Answer Two Questions

Every source earns its place by helping answer "what did they touch?" or "what left?" A source that can't contribute to either is debugging data, not security telemetry.

| Source | Answers | Examples | Watch out for |
| --- | --- | --- | --- |
| **Identity provider** | Who signed in, from where, with which factor; who changed groups, factors and apps | Okta System Log, Microsoft Entra sign-in and audit logs, Google Workspace login and admin logs | SaaS retention is short; export it |
| **Application auth events** | Logins, failures, resets, MFA changes, session revocations in your product | Your own events ([Authentication](/docs/security/authentication#audit-every-auth-event)) | Logged with the account ID, never the password or token |
| **Privileged actions in your product** | Impersonation, exports, role changes, support access | Your audit store ([Audit Trails](/docs/building-blocks/audit-trails#log-access-not-just-changes)) | "System" as the actor hides who did it |
| **Cloud control plane** | Every API call that changed IAM, networks, keys, storage policies or logging | AWS CloudTrail management events, Google Cloud Admin Activity audit logs, Azure Activity Log | One trail per account isn't enough; collect at the organization level |
| **Data access on sensitive stores** | Who read which objects and tables | CloudTrail data events for S3, Google Cloud Data Access audit logs, [pgAudit](https://github.com/pgaudit/pgaudit) | Usually off by default, and billed by volume |
| **Egress and DNS** | What left, and to where | VPC flow logs, DNS resolver query logs, egress proxy logs | Without these, "what left" is a guess |
| **Code host and CI/CD** | Who changed branch protection, added deploy keys, created tokens, ran which workflow with which secrets | GitHub organization audit log, CI run logs, artifact registry logs | Retention is the vendor's, not yours |
| **Endpoints** | What ran on the laptop the session was stolen from | EDR telemetry ([Devices & Endpoints](/docs/security/devices)) | The managed device is where most intrusions start |
| **AI agent tool calls** | What an agent did on whose behalf, with which inputs | Your agent's tool-call log ([Audit Trails](/docs/building-blocks/audit-trails#automated-and-ai-decisions)) | Without it, a compromised agent can't be scoped |

Two defaults catch people out. **Data access is off by default** on AWS and Google Cloud: "By default, trails and event data stores do not log data events," and they cost extra ([AWS: Logging data events](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/logging-data-events-with-cloudtrail.html)); on Google Cloud, "except for BigQuery, Data Access audit logs are disabled by default because they can generate large volumes of data," while Admin Activity logs are "always written" ([Google Cloud: Cloud Audit Logs](https://docs.cloud.google.com/logging/docs/audit)). Turn data events on for the buckets, tables and keys that hold customer data, not everything. **SaaS logs expire on the vendor's schedule:** GitHub's organization audit log, for example, shows "the last 180 days" ([GitHub Docs](https://docs.github.com/en/organizations/keeping-your-organization-secure/managing-security-settings-for-your-organization/reviewing-the-audit-log-for-your-organization)). Stream or export every identity, code host and SaaS admin log into storage you control.

What not to put in any of them (passwords, tokens, card numbers, raw personal data) is in [Logs](/docs/observability/logs#what-not-to-log); a security log that leaks secrets becomes the next incident.

## Keep the Logs Out of the Attacker's Reach

An attacker with admin rights in an account can delete the logs in that account, and turning off logging is a standard step once they're in. So the logs that matter most live where the compromised identity can't reach them.

- **A separate log archive account** (or project, or subscription) that only a small security group can access, with no write path from production roles. Organization-level trails and sinks send every account's control-plane events there, and member accounts can't stop them.
- **Write-once storage.** S3 Object Lock in compliance mode, or the equivalent retention locks on Google Cloud Storage and Azure Blob Storage, so nobody, including the account's root user, can delete or shorten retention ([Audit Trails](/docs/building-blocks/audit-trails#make-it-tamper-evident) covers the modes). Test with governance mode first: a compliance-mode mistake can't be undone.
- **Integrity you can prove.** CloudTrail log file validation hashes every file with SHA-256 and signs an hourly digest that chains to the previous one, so you can show a file "was modified, deleted, or unchanged" after delivery ([AWS: Validating CloudTrail log file integrity](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-log-file-validation-intro.html)). That's what lets a forensic report say "these credentials did this" without an asterisk.
- **An alert when logging stops,** covered below; it's one of the highest-signal events there is.

The shape in Terraform, with the bucket policy and KMS key left out for length:

```hcl
resource "aws_s3_bucket" "audit_logs" {
  provider            = aws.log_archive
  bucket              = "example-org-audit-logs"
  object_lock_enabled = true
}

resource "aws_s3_bucket_object_lock_configuration" "audit_logs" {
  provider = aws.log_archive
  bucket   = aws_s3_bucket.audit_logs.id
  rule {
    default_retention {
      mode = "COMPLIANCE"
      days = 548 # 18 months
    }
  }
}

resource "aws_cloudtrail" "org" {
  # An organization trail is created from the management account.
  name                          = "org-trail"
  s3_bucket_name                = aws_s3_bucket.audit_logs.id
  is_organization_trail         = true
  is_multi_region_trail         = true
  include_global_service_events = true
  enable_log_file_validation    = true
}
```

### Retention Longer Than Dwell Time

Logs have to reach back to the attacker's first day, not just the day you noticed. Mandiant's M-Trends 2026 put the global median dwell time at 14 days, up from 11, and the median for cyber espionage and North Korean IT worker intrusions at 122 days ([Google Cloud: M-Trends 2026](https://cloud.google.com/blog/topics/threat-intelligence/m-trends-2026)). A median means half of intrusions run longer. US federal agencies are told to keep most security log categories for 12 months in active storage and 18 months in cold storage ([OMB M-21-31](https://www.whitehouse.gov/wp-content/uploads/2021/08/M-21-31-Improving-the-Federal-Governments-Investigative-and-Remediation-Capabilities-Related-to-Cybersecurity-Incidents.pdf)), and [PCI DSS](/docs/compliance/pci-dss#operating-the-cardholder-data-environment) asks for 12 months with three immediately available.

My default: **a year searchable, 18 months locked in the archive** for identity, control-plane, data-access, egress and code host logs. That's far longer than the 14 to 30 days I keep diagnostic logs hot ([Logs](/docs/observability/logs#retention-tiers-and-cost)), and it's affordable because these streams are small next to application logs, except data events, which is why those are scoped to sensitive stores.

## From Cheap to Heavy

| Tier | What it is | Examples | When |
| --- | --- | --- | --- |
| **Cloud-native detectors** | Managed services that read your cloud's own logs and raise findings | Amazon GuardDuty, Google Security Command Center (Event Threat Detection), Microsoft Defender for Cloud | Day one, in every account |
| **A SIEM** | Your logs from every source in one place, with your own detection rules and correlation | Panther, Elastic Security, Splunk, Microsoft Sentinel, Google Security Operations (formerly Chronicle) | More than one cloud, an identity provider and a code host to correlate, or an auditor asking for automated review |
| **Managed detection and response** | People who watch and triage around the clock | MDR providers, the clouds' own expert services | No in-house team to watch at night |

The cloud detectors are the cheapest high-value step there is. GuardDuty starts on CloudTrail management events, VPC flow logs and DNS logs without anything else to configure, adds protection plans for S3 data events, EKS, RDS logins, runtime monitoring and malware scanning, and comes with a 30-day free trial that switches on every plan except Runtime Monitoring when you first enable it ([AWS: What is GuardDuty?](https://docs.aws.amazon.com/guardduty/latest/ug/what-is-guardduty.html)). Google's Event Threat Detection reads audit, Workspace, DNS and flow logs to find things like a leaked service account key in use or sensitive roles granted to outside members, and is part of the Security Command Center Premium tier ([Google Cloud: Event Threat Detection](https://docs.cloud.google.com/security-command-center/docs/concepts-event-threat-detection-overview)). Defender for Cloud's posture management has a free foundational tier; its threat detection comes with the paid workload plans ([Microsoft: Defender for Cloud overview](https://learn.microsoft.com/en-us/azure/defender-for-cloud/defender-for-cloud-introduction)).

My default: **enable the cloud's detector in every account on day one, route its high-severity findings and the identity provider's admin alerts to the on-call pager,** and archive everything to the log account. Add a SIEM when correlation across sources starts to matter, which for most companies is when the identity provider, the code host and the cloud all hold pieces of the same story. A SIEM is a commitment: someone has to own its rules, its parsers and its bill.

## Detections Worth a Page

Most detections should create a ticket. These should wake someone up, because each is rare in a healthy environment and each is what an attacker does in the first hour (backup deletion and vault policy changes belong here too; see [Backups Against an Attacker](/docs/operations/disaster-recovery#backups-against-an-attacker)):

| Detection | Why it pages |
| --- | --- |
| **A new admin or owner grant** (cloud IAM, identity provider, code host org) | Escalation and persistence; ATT&CK's [Account Manipulation](https://attack.mitre.org/techniques/T1098/) (T1098.003 Additional Cloud Roles) |
| **MFA disabled, reset or a new factor added** on a privileged account | The step before using a stolen password or a phished session |
| **Root or break-glass sign-in** | Should almost never happen; when it does, someone should already know why ([Infrastructure Access](/docs/security/infrastructure-access#just-in-time-access-and-break-glass)) |
| **Access key or service account key created** where keys are supposed to be disabled | Durable credentials an attacker can take away (T1098.001 Additional Cloud Credentials) |
| **Impossible travel or a new country** for a privileged identity | A stolen session used from the attacker's infrastructure |
| **Mass download or export** from a sensitive store, or an unusual egress volume | The "what left" question, answered while it's happening |
| **Logging stopped or changed:** a trail stopped or deleted, an audit sink removed, retention shortened | Attackers blind you before they act ([Disable or Modify Cloud Log](https://attack.mitre.org/techniques/T1685/002/), T1685.002) |
| **A new OAuth app with broad scopes** (mail, files, admin) consented in the identity provider or code host | Persistence that survives a password reset |
| **A mail forwarding rule to an outside address** | [Email Forwarding Rule](https://attack.mitre.org/techniques/T1114/003/) (T1114.003); keeps the attacker reading mail after a reset |
| **A canary token touched** | Nobody legitimate has a reason to (below) |

Each row links to a runbook that says what to check first and what's safe to do before a human decides more ([On-Call & Runbooks](/docs/operations/on-call#runbooks)).

## Detection as Code

Detections are code: in version control, reviewed in pull requests, tested in CI and deployed by a pipeline, not clicked into a console where nobody can see what changed. [Sigma](https://sigmahq.io/docs/basics/rules.html) is a YAML rule format that converts to most SIEMs' query languages, which keeps rules portable; Panther writes them in Python or YAML and deploys them with its CLI ([Panther: Detections](https://docs.panther.com/detections)); Elastic keeps its own rules, with unit tests, in a [public repository](https://github.com/elastic/detection-rules). The logging-tampering row above, as a Sigma rule:

```yaml
title: CloudTrail logging stopped or changed
status: experimental
description: A trail was stopped or deleted, or its event selectors changed.
logsource:
  product: aws
  service: cloudtrail
detection:
  selection:
    eventSource: cloudtrail.amazonaws.com
    eventName:
      - StopLogging
      - DeleteTrail
      - UpdateTrail
      - PutEventSelectors
  pipeline_role:
    userIdentity.arn|contains: ":role/infra-deployer"
  condition: selection and not pipeline_role
falsepositives:
  - Planned changes applied outside the infrastructure pipeline
level: high
tags:
  - attack.defense-impairment
  - attack.t1685.002
```

The tags follow ATT&CK v19 and later, which split Defense Evasion into Stealth and Defense Impairment and revoked Impair Defenses (T1562) in favour of Disable or Modify Tools (T1685); rules written for older versions tag this behavior `attack.defense-evasion` and `attack.t1562.008` ([MITRE ATT&CK: April 2026 updates](https://attack.mitre.org/resources/updates/updates-april-2026/)). Check which version your SIEM's coverage view expects.

Every rule carries an owner, a severity, a runbook link and an ATT&CK tag, and:

- **Tests with real events.** A captured event that must match and a near miss that must not (here, the same call from the pipeline role) run in CI, so a parser change or a refactor can't silently break a rule.
- **Fires on purpose in production.** A scheduled job performs a harmless version of the behavior (adds and removes a test admin, touches a canary) and checks that the page arrived. GuardDuty ships a tester script for generating its own findings in a dedicated account. A detection nobody has seen fire is a hypothesis, the same as an untested [kill switch](/docs/delivery/feature-flags#kill-switches).
- **Maps to [MITRE ATT&CK](https://attack.mitre.org/).** The tags turn the rule set into a coverage map, which shows the gaps worth closing next. Use it to choose, not as a score: full coverage isn't a goal anyone reaches, and a dozen reliable rules beat three hundred noisy ones.

## Alert Fatigue

Everything in [Dashboards & Alerts](/docs/observability/dashboards-and-alerts#alert-fatigue) applies, with one difference: a security alert that's ignored isn't just noise, it's the breach the postmortem will quote. NIST's incident response guidance notes that the volume of events "is generally quite high," so organizations should filter them "down to a subset that is suitable for human viewing and analysis" ([NIST SP 800-61 Rev. 3](https://csrc.nist.gov/pubs/sp/800/61/r3/final)).

- **Three outcomes for every rule:** page, ticket, or record only (kept for hunting and investigations, never shown to anyone in real time).
- **Suppressions expire.** "Ignore this IP" or "ignore this role" gets an owner and a date, the same as a [vulnerability exception](/docs/security/vulnerability-management#exceptions).
- **Tune from the review.** Every page that needed no action gets fixed, demoted or deleted at the weekly review. A rule that fires daily trains people to close it, and attackers count on that.

## Canary Tokens

A canary token is a credential, file, URL or record that nobody has a legitimate reason to touch, so any use of it is an attacker. Thinkst describes them as "like motion sensors for your networks, computers and clouds," and the public service at canarytokens.org is free, including a fake AWS API key that alerts when someone tries it ([Canarytokens docs](https://docs.canarytokens.org/guide/)).

Places worth seeding: a fake cloud key in CI secrets and in a developer's dotfiles template, a fake `prod-db-admin` entry in the password manager, a document called `customers-export.csv` on a shared drive, a fake row in the users table whose email routes to the security team, a DNS name in an internal wiki page about "legacy admin access". They cost minutes to set up, generate almost no false positives, and catch the attacker who has the access but not yet the knowledge of what's real.

## AI on Both Sides

**Attackers are faster.** In M-Trends 2026, the median time between initial access and the hand-off to a second threat group fell from more than 8 hours in 2022 to 22 seconds in 2025, and malware families now "query large language models (LLMs) mid-execution to evade detection." Mandiant's own assessment is the useful part: it doesn't consider 2025 the year breaches came "directly" from AI, and "the vast majority of successful intrusions still stem from fundamental human and systemic failures" ([Google Cloud: M-Trends 2026](https://cloud.google.com/blog/topics/threat-intelligence/m-trends-2026)). The basics still decide the outcome; the window to act on them is shorter.

**AI in the SOC helps with volume.** Summarizing a finding, pulling the related events, drafting a timeline and suggesting next steps are where models save analysts hours, and the vendors are building it in (GuardDuty's AI-powered Investigation, in preview as of December 2026; Sentinel's analytics). It doesn't replace the logs: a model can't triage an event that was never recorded or reason about data access that was never turned on. Treat its conclusions as a lead to verify, and keep it out of anything irreversible.

**So automate containment for high-confidence signals.** When a human takes 20 minutes to wake up and an attacker takes seconds to use a key, the first response has to be a machine. NIST suggests configuring technologies "to automatically perform some containment actions," and authorizing cloud and service providers to act on some incident types themselves. The providers already do it: when an AWS user's key is exposed publicly, AWS attaches a quarantine policy that "denies access to certain actions" ([AWS: AWSCompromisedKeyQuarantineV3](https://docs.aws.amazon.com/aws-managed-policy/latest/reference/AWSCompromisedKeyQuarantineV3.html)), and GitHub's partner program sends secrets found in public repositories to their issuers, which decide "whether they should revoke the secret" ([GitHub Docs](https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning-for-partners)). Do the same in your own accounts for the narrow cases where the signal is certain and the action is reversible:

- A canary credential used: disable it, snapshot the source, page.
- A real key used from a known-bad address, or found by your secret scanner: deactivate it (not delete), page the owner.
- A privileged session from an impossible location: revoke the session in the identity provider, require re-authentication with a security key.
- Logging stopped: restart it from the security account and page.

Everything else gets a human, because automated containment on a weak signal takes production down for an attacker who was never there. And every automated action is logged and visible in the incident channel, so responders know what the robot already did.

## Threat Intelligence You'll Actually Use

Threat intelligence is only worth reading if it changes a detection, a test or a patch order. For most teams that means a few free sources, read by someone with the authority to act on them:

- **CISA's advisories and the KEV catalog.** CISA publishes alerts, cybersecurity advisories and malware analysis reports, with email and RSS subscriptions ([CISA: Cybersecurity Advisories](https://www.cisa.gov/news-events/cybersecurity-advisories)). Advisories on active campaigns typically map the attacker's techniques to ATT&CK IDs, include or link indicators, and recommend testing your controls against those techniques ([CISA AA23-165A](https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-165a) is an example), which is exactly the input a detection needs. The [Known Exploited Vulnerabilities catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) comes as CSV and JSON and has its own update subscription, so it can feed tooling directly.
- **Your sector's ISAC.** Information Sharing and Analysis Centers collect and analyze threat information for a critical infrastructure sector and share it with members, often faster than government partners ([National Council of ISACs](https://www.nationalisacs.org/about-isacs)). The value is peers seeing the same campaign against companies like yours this week.
- **Security bulletins from the vendors you run:** your cloud providers, identity provider, code host, CI, and the handful of SaaS tools with admin access to your data. An advisory about a product you actually use outranks any general feed. The list comes from your inventory, the same one [Vendor Security Reviews](/docs/security/vendor-security) keeps.

Route what you read into two places. **Techniques** go to the purple team: pick the ATT&CK techniques from this quarter's relevant advisories, emulate them, and check that a detection fires ([Security Teams](/docs/security/security-teams#adversary-emulation-with-att-ck)). **Exploited vulnerabilities** go to patch priority: a KEV entry or an advisory about active exploitation moves the fix to the top tier ([Vulnerability Management](/docs/security/vulnerability-management#remediation-targets)). Indicator lists (IP addresses, hashes, domains) are the least durable part; load them into your detection tools for a sweep of past logs, and don't expect them to catch the next attack, since attackers change infrastructure cheaply.

Paid feeds can come later, when someone has the time to turn them into detections. A feed nobody acts on is a subscription, not a capability.

## Checklist

- **Every source mapped** to "what did they touch?" or "what left?": identity provider, product auth and privileged actions, cloud control plane, data access on sensitive stores, egress and DNS, code host and CI, endpoints, agent tool calls.
- **Data events turned on** for the stores that hold customer data.
- **SaaS and identity logs exported** before the vendor's retention drops them.
- **A separate log archive account,** organization-level collection, write-once retention and integrity validation.
- **A year searchable, 18 months archived** for security logs.
- **The cloud's native detector on in every account,** high-severity findings paging on-call.
- **The page-worthy detections live,** each with a runbook.
- **Detections as code:** reviewed, tested with real events, fired on purpose in production, tagged with ATT&CK.
- **Suppressions with owners and expiry,** and a weekly review of pages that needed no action.
- **Canary tokens** in CI secrets, the password manager, shared drives and the database.
- **Automated containment** only for certain, reversible cases, logged where responders see it.
- **Threat intelligence routed:** CISA advisories, KEV, your ISAC and your vendors' bulletins feed purple-team tests and patch priority.

## References

**Specifications**

- [NIST SP 800-61 Rev. 3: Incident Response Recommendations and Considerations for Cybersecurity Risk Management](https://csrc.nist.gov/pubs/sp/800/61/r3/final), filtering event volume for human analysis and automatic containment, April 2025
- [OMB M-21-31: Improving the Federal Government's Investigative and Remediation Capabilities](https://www.whitehouse.gov/wp-content/uploads/2021/08/M-21-31-Improving-the-Federal-Governments-Investigative-and-Remediation-Capabilities-Related-to-Cybersecurity-Incidents.pdf), 12 months active and 18 months cold log retention for federal agencies
- [MITRE ATT&CK](https://attack.mitre.org/), adversary tactics and techniques for mapping detection coverage
- [MITRE ATT&CK: Account Manipulation (T1098)](https://attack.mitre.org/techniques/T1098/), additional cloud credentials and roles, SSH keys and device registration
- [MITRE ATT&CK: Email Forwarding Rule (T1114.003)](https://attack.mitre.org/techniques/T1114/003/), forwarding rules as collection and persistence
- [MITRE ATT&CK: Disable or Modify Cloud Log (T1685.002)](https://attack.mitre.org/techniques/T1685/002/), stopping or changing cloud logging, under Defense Impairment
- [MITRE ATT&CK: April 2026 updates](https://attack.mitre.org/resources/updates/updates-april-2026/), v19 splitting Defense Evasion into Stealth and Defense Impairment and revoking Impair Defenses
- [Sigma: Rules](https://sigmahq.io/docs/basics/rules.html), the YAML detection rule format, its fields, status and level values

**Reference**

- [AWS: Logging data events](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/logging-data-events-with-cloudtrail.html), data events off by default and billed separately
- [AWS: Validating CloudTrail log file integrity](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-log-file-validation-intro.html), SHA-256 hashing, signed digest files and detecting deletion
- [AWS: What is Amazon GuardDuty?](https://docs.aws.amazon.com/guardduty/latest/ug/what-is-guardduty.html), foundational data sources, protection plans, tester script, Investigation (preview) and the 30-day trial
- [AWS: AWSCompromisedKeyQuarantineV3](https://docs.aws.amazon.com/aws-managed-policy/latest/reference/AWSCompromisedKeyQuarantineV3.html), the policy AWS attaches to exposed credentials
- [Google Cloud: Cloud Audit Logs](https://docs.cloud.google.com/logging/docs/audit), Admin Activity always on, Data Access off by default
- [Google Cloud: Event Threat Detection overview](https://docs.cloud.google.com/security-command-center/docs/concepts-event-threat-detection-overview), log sources, example detections and the Premium tier
- [Microsoft: Defender for Cloud overview](https://learn.microsoft.com/en-us/azure/defender-for-cloud/defender-for-cloud-introduction), free foundational CSPM and paid workload protection plans
- [Microsoft: What is Microsoft Sentinel?](https://learn.microsoft.com/en-us/azure/sentinel/overview), a cloud SIEM with ATT&CK coverage views and automation rules
- [GitHub Docs: Reviewing the audit log for your organization](https://docs.github.com/en/organizations/keeping-your-organization-secure/managing-security-settings-for-your-organization/reviewing-the-audit-log-for-your-organization), 180 days of organization events
- [GitHub Docs: Secret scanning for partners](https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning-for-partners), issuers deciding whether to revoke leaked secrets
- [Panther: Detections](https://docs.panther.com/detections), detections in Python and YAML, tested and deployed from source
- [Elastic: detection-rules](https://github.com/elastic/detection-rules), rules as code with unit tests
- [Canarytokens: Guide](https://docs.canarytokens.org/guide/), free tripwire tokens including fake AWS keys
- [CISA: Cybersecurity Advisories](https://www.cisa.gov/news-events/cybersecurity-advisories), alerts, advisories and analysis reports, with email and RSS subscriptions
- [CISA: Known Exploited Vulnerabilities Catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog), CSV and JSON downloads and an update subscription
- [CISA AA23-165A: Understanding Ransomware Threat Actors: LockBit](https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-165a), an advisory with ATT&CK technique tables and control validation guidance
- [National Council of ISACs: About ISACs](https://www.nationalisacs.org/about-isacs), what ISACs are and how they share sector threat information

**In practice**

- [Google Cloud: M-Trends 2026](https://cloud.google.com/blog/topics/threat-intelligence/m-trends-2026), 14-day median dwell time, 122 days for espionage, 22-second hand-offs and attackers' use of AI
