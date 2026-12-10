+++
title = "Secrets Management"
description = "Where secrets live and how few you need: one manager, workload identity instead of keys, rotation as routine, scanning, and what to do when one leaks."
category = "Security"
order = 720
tags = ["security", "secrets", "credentials", "rotation", "supply-chain"]
+++

A secret is any value that grants access by being known: a database password, an API key, a webhook signing secret, a private key, a session token. Whoever holds it is you, from anywhere, until it stops working. That last clause is the whole discipline: secrets management is less about hiding values than about making them short-lived, few, easy to replace, and quick to kill.

The volume of leaks says the hiding part fails routinely. GitGuardian counted 28.65 million new hardcoded secrets added to public GitHub commits in 2025, up 34% on the year, with secrets for AI services up 81% to 1,275,105, and more than 64% of the credentials it confirmed valid in 2022 still valid when retested in January 2026 ([GitGuardian: State of Secrets Sprawl 2026](https://blog.gitguardian.com/the-state-of-secrets-sprawl-2026/)). Leaks aren't rare events to prevent; they're a steady rate to design for.

[Environments & Configuration](/docs/operations/environments#secrets) sets the baseline rules for application config, [Sensitive Data](/docs/security/sensitive-data#secrets) covers the API keys you issue to customers, and [Infrastructure Access](/docs/security/infrastructure-access#no-long-lived-keys-anywhere) covers removing long-lived keys from people and pipelines. This page is the system around all of them.

## Start With an Inventory

You can't rotate what you can't list. For every secret, record:

- **What it unlocks** and with what permissions.
- **Who and what uses it:** which services, which pipelines, which people.
- **Where it lives,** canonically (one place) and everywhere it's copied.
- **Who owns it,** a team rather than a person.
- **How to rotate it,** and whether that path is automated.
- **When it was last rotated.**

The inventory is most of the value of a secrets manager: if every secret lives there, the manager *is* the inventory. The secrets that don't fit (a vendor dashboard password, a signing key on a hardware token) still get a row.

## One Secrets Manager

Pick one store per environment and put every secret in it. Examples:

| Kind | Examples | Fits when |
| --- | --- | --- |
| Cloud-native | [AWS Secrets Manager](https://docs.aws.amazon.com/secretsmanager/latest/userguide/rotating-secrets.html), [Google Secret Manager](https://docs.cloud.google.com/secret-manager/docs/overview), [Azure Key Vault](https://learn.microsoft.com/en-us/azure/key-vault/general/overview) | You're mostly on one cloud. Access is the cloud's IAM, reads land in its audit log, and managed rotation exists for its own databases. |
| Self-hosted | [HashiCorp Vault](https://developer.hashicorp.com/vault/docs/secrets/databases), [OpenBao](https://openbao.org/) (a Vault fork under the Linux Foundation's OpenSSF) | You need dynamic credentials across many systems or clouds, and can run a highly available service. |
| Developer-focused SaaS | Doppler, 1Password, Infisical | Small teams that want one place for app config, local development and CI across platforms. |

My default: the cloud's own manager for production workloads, because the identity, audit and network story is already there, and a password manager with a CLI for the human and local-development side. Vault or OpenBao earns its operational cost when dynamic credentials across many systems are the goal, not before.

What the store must give you, whichever it is:

- **Access by workload identity,** not by another secret. A service reads its own secrets with its cloud role; it never holds a "master token" for the manager.
- **Scoped per service and environment.** The checkout service in production can read `prod/checkout/*` and nothing else.
- **Every read logged** to a place the reader can't edit ([Audit Trails](/docs/building-blocks/audit-trails)).
- **Versions,** so a rotation can be rolled back and an old version can be revoked separately.

## Getting Secrets Into the Process

Three common ways, with real differences:

| Delivery | How | Tradeoffs |
| --- | --- | --- |
| Environment variables | The platform injects them at start | Simplest and universal. But OWASP notes they're "generally accessible to all processes and may be included in logs or system dumps" ([OWASP: Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)); child processes inherit them, and a debug endpoint or crash report that prints the environment prints them too. Rotation needs a restart. |
| Mounted files | A sidecar, CSI driver or the platform writes them to an in-memory volume | Not inherited by children, readable only by the process's user, and can be refreshed in place. Needs the app to re-read the file. |
| Fetched at runtime | The app calls the manager with its own identity at startup and refreshes on a timer | Picks up rotations without a restart and keeps the value out of the environment. Adds a startup dependency on the manager, so cache the value and keep serving with the last good copy if a refresh fails. |

My default: environment variables injected by the platform from the secrets manager for most services, because it's what every platform supports and the risks are manageable with two rules (never print the environment, never pass it to a subprocess that doesn't need it). Move a secret to a mounted file or a runtime fetch when it rotates often, when the process spawns untrusted children, or when it's high-value enough that a crash dump matters. Kubernetes specifics (Secrets aren't encrypted by default, syncing from an external store) are in [Kubernetes Operations](/docs/operations/kubernetes#secrets).

## The Best Secret Is No Secret

Every static secret you remove is one you never have to rotate, scan for or revoke. Before storing a credential, ask whether an identity can replace it:

- **Workloads use the platform's identity:** IAM roles on AWS, service accounts with workload identity on Google Cloud, managed identities on Azure. Code calls the cloud's APIs with credentials the platform issues and rotates.
- **External workloads federate.** Google's Workload Identity Federation lets "on-premises or multicloud workloads access" Google Cloud resources and "eliminates the maintenance and security burden associated with service account keys" ([Google Cloud: Workload Identity Federation](https://docs.cloud.google.com/iam/docs/workload-identity-federation)). AWS and Azure accept the same OIDC federation.
- **CI uses OIDC.** Each job exchanges a short-lived token from the CI platform for cloud credentials that expire with the job; OWASP's advice is to "keep application runtime secrets out of the pipeline and let the deployed service fetch its own" ([Infrastructure Access](/docs/security/infrastructure-access#no-long-lived-keys-anywhere) has the trust policy).
- **Databases accept IAM authentication** on the major clouds, so services connect with a short-lived token instead of a password.

What remains after this is usually third-party API keys, webhook secrets, and a few legacy systems. That's a short list, which is the point.

## Dynamic, Short-Lived Credentials

Where a system can't accept identity directly, the next best thing is a credential created on demand for one consumer, with an expiry. Vault's database engine "generates database credentials dynamically based on configured roles," each with a lease (one hour in its example), and because "every service is accessing the database with unique credentials," a suspicious query traces to one service instance by its username ([Vault: Database secrets engine](https://developer.hashicorp.com/vault/docs/secrets/databases)). OWASP puts the payoff simply: "Dynamic secrets significantly reduce the blast radius of credential theft."

One caveat from the same cheat sheet: "restarting a client process does not revoke credentials issued by the backing service." Revocation has to happen at the source, so test that the revoke path works, not only the issue path.

## Rotation Is a Routine, Not an Event

Rotation matters less for the schedule than for the practice. When a breach happens, the response is "rotate everything that process or person could have seen," within hours. A team that has never rotated the payment processor key finds out during the incident that it's in four services, one of which reads it at build time. [Security Incidents & Breaches](/docs/security/breach-response) depends on this being fast.

- **Automate every rotation you can.** Managed rotation for the cloud's own databases, a rotation function or script for the rest. OWASP: "Automated rotation must be triggered immediately upon suspected compromise," which only works if the automated path exists before the suspicion does.
- **Support two valid values at once,** so you can roll without downtime: issue the new one, deploy it, confirm nothing uses the old one, then revoke it. The overlap windows for API keys and webhook secrets are in [Environments & Configuration](/docs/operations/environments#secrets).
- **Rotate on a schedule** (quarterly is a reasonable default for anything static) mainly so the procedure stays exercised, and on every departure of someone who could have seen the value.
- **Measure it:** the age of the oldest secret per system, and how long a full rotation takes. That second number is your breach response time for credentials.

A managed database password with managed rotation, in Terraform. RDS creates the master password in Secrets Manager and rotates it, so nobody needs to see or copy it (the provider refuses `password` or `password_wo` alongside it):

```hcl
resource "aws_db_instance" "payments" {
  identifier                          = "payments-prod"
  engine                              = "postgres"
  instance_class                      = "db.r6g.large"
  allocated_storage                   = 100
  username                            = "payments_admin"
  manage_master_user_password         = true # stored and rotated in Secrets Manager
  iam_database_authentication_enabled = true # services connect with IAM tokens
  storage_encrypted                   = true
  db_subnet_group_name                = aws_db_subnet_group.isolated.name
}

# the service reads only its own secret, by role
data "aws_iam_policy_document" "checkout_secrets" {
  statement {
    actions   = ["secretsmanager:GetSecretValue"]
    resources = ["arn:aws:secretsmanager:us-east-1:123456789012:secret:prod/checkout/*"]
  }
}
```

## Scanning: Before the Commit, at the Push, and After

Secrets reach repositories through copy-paste, test fixtures, debug logging and config files. Catch them at every stage:

- **On the developer machine,** a pre-commit hook. OWASP recommends "enabling secrets detection at the developer level" before code is committed. Gitleaks is "a tool for detecting secrets like passwords, API keys, and tokens in git repos," and runs as a [pre-commit](https://pre-commit.com/) hook ([Gitleaks](https://github.com/gitleaks/gitleaks)):

```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.30.1 # pin to the current release
    hooks:
      - id: gitleaks
```

- **At the push,** server-side. GitHub's push protection blocks pushes that contain recognized secrets. It's on by default for user accounts pushing to public repositories, but "disabled by default" for repositories (and needs GitHub Secret Protection on private ones), so turn it on for every repository in the organization, and note that by default "anyone with write access to the repository can bypass push protection by specifying a bypass reason" ([GitHub: About push protection](https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection)). Restrict bypass to a small group, and review every bypass.
- **In CI and across history,** a scheduled scan of every repository, including old commits, wikis and issue attachments. TruffleHog's distinguishing feature is verification: for many secret types it "can also log in to confirm if that secret is live or not" ([TruffleHog](https://github.com/trufflesecurity/trufflehog)), which turns a noisy queue into a short list of real incidents.
- **Beyond code:** logs, error trackers, chat, tickets and AI tool transcripts. Redact at the logger ([Logs](/docs/observability/logs)), and scan the chat and ticket systems if the tooling supports it.

Recognizable formats make all of this work better. Prefixed keys (`sk_live_`, `ghp_`) are what lets scanners match reliably and partner programs notify the issuer ([Sensitive Data](/docs/security/sensitive-data#secrets)).

## When a Secret Leaks

Assume it's been used. Public repositories are scraped continuously, and a private repository, log or chat channel is only private until the next compromise. The order matters:

1. **Revoke.** OWASP's first remediation step: "Keys that were exposed should undergo immediate revocation." If revoking breaks production, that's acceptable for a short outage when the alternative is an attacker holding a valid key.
2. **Rotate.** Issue the replacement, deploy it, confirm the service is healthy. With an automated rotation path, steps 1 and 2 are one action.
3. **Check usage.** Pull the provider's logs for the credential from the moment it could have leaked: CloudTrail by access key ID, the vendor's API logs, database connection logs. Any use you can't explain turns this into a [security incident](/docs/security/breach-response).
4. **Find how it leaked,** and fix that path: a missing pre-commit hook, a logger without redaction, a script that wrote `.env` into a build artifact.
5. **Clean up last.** GitHub's guidance is to "first revoke or rotate the secret," and once it can't be used, "you generally don't need to rewrite repository history." Rewriting history doesn't remove the value from "clones or forks," from "cached views" reachable by commit hash, or from pull requests that reference it ([GitHub: Removing sensitive data](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)). Deleting the commit without revoking is the most common mistake: it feels like a fix and changes nothing.

## Keys Are Not Secrets

Encryption keys and signing keys are a different kind of thing. A secret is a value you fetch and use; a key in a KMS or HSM is never fetched at all. You send data to the key service and get back ciphertext or a signature, and the key material never leaves. Keep them apart:

- **Data encryption keys** live in a KMS with envelope encryption, rotation by re-wrapping, and every use logged ([Encryption at Rest](/docs/security/encryption-at-rest)).
- **Signing keys** for releases and updates live in hardware or keyless signing ([Software Updates](/docs/security/software-updates)).
- **Don't put a raw key in the secrets manager** if a KMS can hold it instead. A key that can be read can be copied; a key that can only be used can only be used while the attacker has access.

## Developer Machines and .env Files

Local development is where most real secrets end up in plaintext: `.env` files, shell history, `~/.aws/credentials`, a `curl` command with a bearer token in a notes app.

- **Development credentials only,** scoped to development resources and unable to reach production even if they leak. Production secrets never reach a laptop ([Infrastructure Access](/docs/security/infrastructure-access#secrets-never-on-laptops)).
- **References instead of values.** Password-manager and secrets-manager CLIs can keep a `.env` file of references and inject the real values into one process at launch. 1Password's `op run`, for example, reads references like `op://development/aws/...` and makes the secrets "available as environment variables only for the duration of the process" ([1Password: Load secrets into the environment](https://www.1password.dev/cli/secrets-environment-variables/)). Doppler and Infisical have equivalents. The file on disk is then safe to read.
- **`.env` in `.gitignore`** from the first commit, with a committed `.env.example` that lists names, not values.
- **Cloud CLIs through SSO,** with short-lived sessions, never static keys in `~/.aws/credentials` ([Infrastructure Access](/docs/security/infrastructure-access#cloud-iam-roles-not-users)).

[Devices & Endpoints](/docs/security/devices) covers the laptop itself: disk encryption, SSH keys in hardware, and package managers that run install scripts.

## AI Tools and Agents

AI changes the exposure, not the remedies. Coding assistants and agents read whatever is in the working directory, run commands, and send context to a model provider; every one of those is a path for a secret.

- **Agents read `.env` files.** A coding agent asked to "fix the failing test" will read config files to understand the environment, and that value then sits in a transcript, a log, and possibly a provider's retention. Keep real values out of the working tree (references, as above) rather than relying on the tool to stay out. Tool-level deny rules help but aren't a wall: Claude Code's documentation, for example, supports deny rules like `Read(./.env)`, applies them to its built-in file tools on a best-effort basis, and notes that they don't stop a subprocess such as a script that opens files itself ([Claude Code: Permissions](https://code.claude.com/docs/en/permissions)).
- **Agents commit secrets too.** GitGuardian's 2026 report found a 3.2% secret-leak rate in public commits assisted by one AI coding assistant (Claude Code) against a 1.5% baseline across all public commits, and 24,008 unique secrets in MCP-related configuration files on public GitHub, 2,117 of them confirmed valid. The pre-commit hook and push protection apply to agent commits exactly as to human ones; make sure the agent's commit path runs them.
- **Prompts and logs are not a vault.** Never paste a secret into a prompt; if one slips into a transcript, treat it as leaked and rotate ([AI-Assisted Development](/docs/development/ai-assisted-development#least-privilege-for-agents)).
- **Credentials stay in the tool layer.** In an AI feature you build, the model never sees a key. The tool or MCP server holds it, scoped to the current user, and the model sees only results ([AI & LLM Security](/docs/security/ai-security#design-rules)).
- **AI provider keys are targets in their own right.** A leaked model API key is directly billable and often carries access to stored prompts, files or fine-tuned models. Give each service and environment its own key, set spend limits at the provider, alert on usage spikes, and route calls through a gateway that holds the key so applications never do.

## Checklist

- **Inventory:** every secret with an owner, its consumers, its rotation path and last rotation date.
- **One secrets manager per environment,** read by workload identity, scoped per service, every read logged.
- **Remove what you can:** workload identity, OIDC from CI, federation, IAM database auth.
- **Dynamic credentials** where a system supports them, with revocation tested.
- **Rotation automated** and practiced on a schedule; time a full rotation.
- **Scanning at three stages:** pre-commit, push protection on every repository, scheduled verified scans of history.
- **Leak runbook:** revoke, rotate, check usage logs, fix the path, then clean history.
- **Keys in a KMS or HSM,** not in the secrets manager.
- **No production secrets on laptops;** `.env` files hold references, cloud CLIs use SSO.
- **Agents get no real secrets** in their working tree or prompts; AI provider keys scoped, capped and monitored.

## References

**Specifications**

- [OWASP: Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html), environment variable risks, automated and dynamic secrets, detection and revocation-first remediation

**Reference**

- [Terraform AWS provider: aws_db_instance](https://registry.terraform.io/providers/hashicorp/aws/latest/docs/resources/db_instance), `manage_master_user_password` and IAM database authentication
- [AWS: Rotate Secrets Manager secrets](https://docs.aws.amazon.com/secretsmanager/latest/userguide/rotating-secrets.html), managed rotation and rotation by function
- [Google Cloud: Secret Manager overview](https://docs.cloud.google.com/secret-manager/docs/overview), versions, IAM and rotation
- [Azure: Key Vault overview](https://learn.microsoft.com/en-us/azure/key-vault/general/overview), secrets, keys and certificates with Entra ID access and logging
- [HashiCorp Vault: Database secrets engine](https://developer.hashicorp.com/vault/docs/secrets/databases), dynamic credentials with leases and per-service usernames
- [OpenBao](https://openbao.org/), the open-source Vault fork under OpenSSF
- [Google Cloud: Workload Identity Federation](https://docs.cloud.google.com/iam/docs/workload-identity-federation), external workloads without service account keys
- [GitHub: About push protection](https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection), defaults and bypass behavior
- [GitHub: Removing sensitive data from a repository](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository), revoke first, and why history rewrites don't remove the value
- [Gitleaks](https://github.com/gitleaks/gitleaks), secret detection and its pre-commit hook
- [TruffleHog](https://github.com/trufflesecurity/trufflehog), secret detection with live verification
- [1Password: Load secrets into the environment](https://www.1password.dev/cli/secrets-environment-variables/), secret references injected into a single process
- [Claude Code: Permissions](https://code.claude.com/docs/en/permissions), read deny rules for sensitive files and their limits

**In practice**

- [GitGuardian: State of Secrets Sprawl 2026](https://blog.gitguardian.com/the-state-of-secrets-sprawl-2026/), leak volumes for 2025, AI service secrets, MCP configuration files and long-lived valid credentials
