+++
title = "Disaster Recovery"
description = "Recovery targets set from business impact, backups you've actually restored, the four DR strategies and their cost, and infrastructure rebuilt from code."
category = "Operations"
order = 1236
tags = ["operations", "reliability", "backups", "disaster-recovery"]
+++

[Incident response](/docs/operations/incident-response) assumes the system is still there to fix. Disaster recovery is the plan for when it isn't: a deleted table, a corrupted backup, a compromised account, a lost region. It must be planned, priced and practiced before the day it's the only thing that matters.

## Set Targets From Impact

Every system gets two numbers, agreed with whoever owns the business impact, not picked by engineering:

| Target | Question | Example |
| --- | --- | --- |
| **RTO** (recovery time objective) | How long can it be down? | 4 hours |
| **RPO** (recovery point objective) | How much data can we lose? | 5 minutes |

Set them per system (the ledger and the marketing site don't deserve the same budget), make the cost of tighter targets an explicit trade, and record them beside the system's [SLOs](/docs/operations/slos).

## Backups

- **3-2-1:** three copies of the data, on two kinds of storage, one off-site. Add one **immutable** copy: write-once storage or a separate account production credentials can't touch, so ransomware or a compromised key can't delete your recovery.
- **Point-in-time recovery** for databases: continuous log archiving, to restore to the minute before the bad migration, not last night ([PostgreSQL continuous archiving](https://www.postgresql.org/docs/current/continuous-archiving.html)).
- **Back up everything needed to rebuild,** not just data: configuration, secrets (in their own secure store), DNS, and the code that defines the infrastructure.
- **Replication isn't a backup.** A replica faithfully copies the `DELETE` too; you need history.

## Restores Are What Matter

"No one really wants to make backups; what people really want are restores" ([Google SRE book](https://sre.google/sre-book/data-integrity/)).

Restore automatically on a schedule into a scratch environment, and verify: row counts, checksums, an application smoke test. Time it, because restore time is your real RTO whatever the document says, and alert on a failed drill like any production failure. A backup never restored is a hope.

## Backups Against an Attacker

That covers accidents. An attacker holds production credentials, hunts for backups, and has usually been inside a while before anyone notices. Per CISA, "many ransomware variants attempt to find and subsequently delete or encrypt accessible backups" ([CISA: #StopRansomware Guide](https://www.cisa.gov/stopransomware/ransomware-guide)). A backup production can reach is one the attacker can delete. [Breach Response](/docs/security/breach-response) covers the incident; this is what must be true of backups before it.

The immutable copy needs a lock the account's own administrators can't undo once set. Each major cloud has one:

| Provider | Feature | What it enforces |
| --- | --- | --- |
| AWS | [S3 Object Lock](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html), compliance mode | No user, including the root user, can overwrite or delete a locked object version or shorten its retention |
| AWS | [AWS Backup Vault Lock](https://docs.aws.amazon.com/aws-backup/latest/devguide/vault-lock.html), compliance mode | After a grace time of at least 3 days, the lock can't be changed or removed "by any user or by AWS," and recovery points can't be deleted before their retention ends |
| Azure | [Immutable vault](https://learn.microsoft.com/en-us/azure/backup/backup-azure-immutable-vault-concept), enabled and locked | Operations that could lose recovery points, such as reducing retention, are blocked, and the lock is irreversible |
| Google Cloud | [Backup vault](https://docs.cloud.google.com/backup-disaster-recovery/docs/concepts/backup-vault) with minimum enforced retention | Backups can't be deleted by you, any other user or Google before the period ends; once locked, nobody, "not even a Project Owner," can decrease it |

Softer modes (AWS governance mode, an enabled but unlocked Azure vault) can be lifted by anyone with enough permission, attackers included. Test settings with them, then lock. CISA cautions that immutable storage "does not meet compliance criteria for certain regulations and misconfiguration can impose significant cost." A compliance-mode lock with the wrong retention is a bill nobody can cancel, so set a maximum retention as well as a minimum, and check it against your [erasure duties](/docs/building-blocks/data-retention#backups).

- **A separate account, and a separate identity.** Copy backups into a dedicated backup account or project, administered with credentials outside the production identity provider and roles. Whoever owns your IdP or an admin role owns everything it signs in to, backups included. AWS's design for recovery after the primary account is compromised goes further: a separate recovery organization with its own IAM Identity Center, and an approval team that must sign off before the recovery account restores from the vault ([AWS Backup: Multi-party approval](https://docs.aws.amazon.com/aws-backup/latest/devguide/multipartyapproval.html)).
- **Logically air-gapped where it's offered.** An AWS Backup [logically air-gapped vault](https://docs.aws.amazon.com/aws-backup/latest/devguide/logicallyairgappedvault.html) comes encrypted and locked in compliance mode, and can be shared so a clean account can restore from it. Google describes its backup vault as "isolated, immutable, and indelible storage." These are the cloud version of CISA's "offline, encrypted backups": nothing in production can delete them.
- **Alert on anything that weakens a backup.** Deleting a recovery point, shortening retention, changing or removing a vault lock or access policy, turning off a backup plan: each pages someone, because attackers do it in the days before encrypting. On AWS these are API calls in CloudTrail (`DeleteRecoveryPoint` and `DeleteBackupVaultLockConfiguration` among them); route them like the rest of [Detection](/docs/security/detection#detections-worth-a-page).
- **History older than the intrusion.** If every restore point postdates the attacker's first access, every restore brings them back. Mandiant's M-Trends 2026 put the global median dwell time at 14 days, and 122 days for cyber espionage and North Korean IT worker intrusions ([Google Cloud: M-Trends 2026](https://cloud.google.com/blog/topics/threat-intelligence/m-trends-2026)); half run longer. My default: daily backups kept 35 days for routine restores, plus monthly backups kept a year in the locked vault, so a four-month intrusion still has a clean point behind it.
- **Restore in isolation and scan before production.** A backup from inside the dwell window holds whatever the attacker left, and CISA warns that "care must be taken to identify such dropper malware before rebuilding from backups." Restore into an isolated account with no route to production, scan it, check for the investigation's indicators, and reconnect only after rotating credentials. AWS Backup can run GuardDuty Malware Protection on recovery points and recommends on-demand scans "to identify your last clean backup" ([AWS Backup: Malware protection](https://docs.aws.amazon.com/aws-backup/latest/devguide/malware-protection.html)). Rebuild compute from code and images; restore only data.
- **Drill the whole estate.** Restoring one database proves a backup works, not that you can recover from losing everything at once. At least yearly, rehearse restoring every datastore, secret, DNS zone and identity configuration into a clean account, using only the backup account and identities outside production. Time it: that's your ransomware RTO, usually far longer than any single-system restore.

## Strategies

Four strategies trade rising cost for falling recovery time. The names are [AWS's](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html), but the tradeoff holds anywhere: you pay continuously for recovery capacity to buy back time on the day you need it.

| Strategy | What's running in the recovery region | Recovery |
| --- | --- | --- |
| **Backup and restore** | Nothing but backups | Hours: rebuild infrastructure, restore data |
| **Pilot light** | Data replicated; core infrastructure provisioned but switched off | Tens of minutes: switch on and scale up |
| **Warm standby** | A scaled-down, fully working copy | Minutes: scale up |
| **Multi-site active/active** | Full production, serving traffic | Near zero for infrastructure loss |

Choose from the RTO and RPO, not ambition. Most systems need backup and restore done properly; when one needs a second live region, [Multi-Region & Active-Active](/docs/architecture/multi-region) covers the data and routing work. Even active/active needs backups: corruption replicates to every region, and the recovery point is always before it was discovered.

## Rebuild From Code

Infrastructure that exists only as console clicks must be recovered by remembering them under pressure. With [infrastructure as code](/docs/delivery/infrastructure-as-code) for networks, databases, queues, DNS and permissions, recovery is running the same code in a new account or region, and with [immutable artifacts](/docs/delivery/containers), rebuilding is redeploying.

Know your dependencies' DR too. Your RTO can't beat your payment processor's, identity provider's or DNS host's: list them, read their commitments, and decide what you do while each is down.

## Runbooks and Game Days

Each scenario (region loss, database corruption, compromised credentials, a dependency outage) gets a [runbook](/docs/operations/on-call): who decides, the exact steps, how to verify recovery. Game days rehearse them for real on a scheduled day with everyone watching: fail over a region, restore the database, rotate every secret. Every gap a game day finds is one an incident won't find first, and every real incident's [postmortem](/docs/operations/incident-response) updates the plan.

## References

**Reference**

- [AWS: Disaster recovery options in the cloud](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html), backup and restore, pilot light, warm standby, multi-site active/active
- [AWS Well-Architected: Plan for disaster recovery](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/plan-for-disaster-recovery-dr.html), defining RTO and RPO
- [PostgreSQL: Continuous archiving and point-in-time recovery](https://www.postgresql.org/docs/current/continuous-archiving.html), restoring to a moment, not a nightly snapshot

**Backups against attackers**

- [CISA: #StopRansomware Guide](https://www.cisa.gov/stopransomware/ransomware-guide), ransomware hunting for backups, offline encrypted backups, the caution on immutable storage, and checking for dropper malware before rebuilding
- [AWS: Locking objects with S3 Object Lock](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html), compliance mode versus governance mode, including the root user
- [AWS Backup: Vault Lock](https://docs.aws.amazon.com/aws-backup/latest/devguide/vault-lock.html), compliance mode, the grace time of at least 3 days, and immutability against any user or AWS
- [AWS Backup: Logically air-gapped vault](https://docs.aws.amazon.com/aws-backup/latest/devguide/logicallyairgappedvault.html), encryption, compliance-mode lock and sharing to other accounts
- [AWS Backup: Multi-party approval for logically air-gapped vaults](https://docs.aws.amazon.com/aws-backup/latest/devguide/multipartyapproval.html), a separate recovery organization and approval team for restoring after the primary account is compromised
- [AWS Backup: Malware protection](https://docs.aws.amazon.com/aws-backup/latest/devguide/malware-protection.html), GuardDuty scans of recovery points to find the last clean backup
- [Azure Backup: Immutable vault](https://learn.microsoft.com/en-us/azure/backup/backup-azure-immutable-vault-concept), enabled versus enabled and locked, and the operations it blocks
- [Google Cloud: Backup vaults](https://docs.cloud.google.com/backup-disaster-recovery/docs/concepts/backup-vault), minimum enforced retention and locking it
- [Google Cloud: M-Trends 2026](https://cloud.google.com/blog/topics/threat-intelligence/m-trends-2026), 14-day median dwell time, 122 days for espionage

**In practice**

- [Google SRE Book: Data Integrity](https://sre.google/sre-book/data-integrity/), restores over backups
- [Veeam: The 3-2-1 backup rule](https://www.veeam.com/blog/321-backup-rule.html), three copies, two media, one off-site, plus an immutable copy
- [Principles of Chaos Engineering](https://principlesofchaos.org/), testing recovery on purpose
