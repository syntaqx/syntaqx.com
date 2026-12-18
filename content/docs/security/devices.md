+++
title = "Devices & Endpoints"
description = "The laptop is the perimeter: device management, encryption, enforced updates, EDR, phishing-resistant MFA, developer machines, AI agents and lost devices."
category = "Security"
order = 721
tags = ["security", "devices", "endpoints", "mdm", "mfa"]
+++

When every application is behind SSO and nothing trusts the office network, the laptop holds the keys: live browser sessions to every tool, the password manager, SSH keys, cached cloud CLI credentials, source code, and increasingly an AI agent that can read all of it and run commands. An attacker who controls it doesn't need to phish anyone. [Infrastructure Access](/docs/security/infrastructure-access#the-device-is-part-of-the-identity) treats the device as part of the identity; this page makes the device worth trusting.

Proportion matters most here. A ten-person company doesn't need a security operations center watching endpoints; it needs every laptop encrypted, updated, managed and signing in with a security key. That covers most of the risk for a fraction of the cost.

## What Proportionate Looks Like

| Size | The baseline |
| --- | --- |
| Up to about 15 people | Company-owned laptops in a device management tool, disk encryption, enforced OS updates, screen lock, password manager, passkeys or security keys on the identity provider. Built-in OS protections plus a managed antivirus. |
| About 15 to 100 | All of the above, plus EDR on every device, device posture checked by the identity provider for production tools, browser management, written lost-device and offboarding runbooks. |
| Beyond that, or regulated data | Posture-based access on everything, someone (in-house or a managed detection service) watching EDR alerts around the clock, extension and software allowlists, regular audits of the fleet against the policy. |

The thresholds are judgment, not standards: move up when customer data, compliance scope or headcount make the next row cheaper than the risk it removes.

## Device Management

Every company device is enrolled in a mobile device management (MDM) tool before handover, ideally through the vendor's automated enrollment so it arrives managed. Examples: Jamf and Kandji for Apple fleets, Microsoft Intune for Windows-heavy and mixed fleets, and Fleet, which describes itself as "open-source... device management, patching, and governance for every OS" built around osquery ([Fleet: Why Fleet](https://fleetdm.com/docs/get-started/why-fleet)). Google and the identity providers have lighter options for small fleets.

MDM enforces the rest of this page, and it's the evidence: an auditor asking "are all laptops encrypted?" gets a report, not a promise ([SOC 2](/docs/compliance/soc-2)).

### The Configuration Baseline

- **Full-disk encryption** (FileVault, BitLocker), recovery keys escrowed to the MDM so IT can recover a machine and the user can't quietly turn it off.
- **Screen lock** after a few minutes idle, with a password or biometric to unlock.
- **OS updates enforced with a deadline.** Users update when convenient; at the deadline, the device updates. Apple's declarative device management can enforce an update at a set date and time "regardless of configured deferrals," and at the deadline macOS "force quits all open apps" and restarts ([Apple: Install and enforce software updates](https://support.apple.com/guide/deployment/install-and-enforce-software-updates-depd30715cbb/web)). My default: three days for vulnerabilities in CISA's KEV catalog or otherwise exploited in the wild, the [Vulnerability Management](/docs/security/vulnerability-management#remediation-targets) target for exposed systems (a laptop on the open internet is one), and a week for routine OS updates, a device rule of my own rather than that page's.
- **Firewall on,** OS protections (Gatekeeper, SmartScreen, System Integrity Protection) left at their defaults.
- **No local admin by default,** with logged, self-service temporary elevation for developers who install tools.
- **Managed software and browser,** below.

### Endpoint Detection and Response

Antivirus looks for known bad files; EDR records what processes do (what spawned what, which files were read, which connections opened) and flags behavior that looks like an attack. Common examples: CrowdStrike, SentinelOne, Microsoft Defender for Endpoint. EDR matters most against attacks using legitimate tools: a stolen browser session or a malicious package doesn't look like malware to a signature scanner. An EDR alert nobody reads is decoration, so someone owns the queue, or a managed detection service does ([Security Logging & Detection](/docs/security/detection)).

### Posture Feeds Access

Device state only matters if access decisions use it. The identity provider or access proxy asks the MDM whether the device is compliant (encrypted, current, EDR healthy) at sign-in and per session, and blocks or limits access when it isn't ([Zero Trust & Segmentation](/docs/security/zero-trust)). Intune compliance combined with Conditional Access can "block access to organizational resources" from a noncompliant device. Check one default first: Intune's tenant setting for devices with no compliance policy assigned marks them **Compliant** by default, and Microsoft advises anyone using Conditional Access to change it to Not compliant ([Microsoft Intune: Device compliance](https://learn.microsoft.com/en-us/intune/device-security/compliance/overview)). Posture checks that pass for unmanaged devices aren't checks.

## Phishing-Resistant MFA

The device is also the authenticator. Passkeys and FIDO2 security keys bind the login to the real site's domain, so a lookalike page gets nothing usable; a phishing proxy can relay codes from an app or SMS in real time.

- **NIST SP 800-63B-4** (July 2025) defines phishing resistance as the protocol's ability "to prevent the disclosure of authentication secrets and valid authenticator outputs to an impostor verifier," says authenticators that need manual entry of an output (one-time codes, out-of-band codes) don't qualify, requires verifiers to "offer at least one phishing-resistant authentication option" at AAL2, and requires a phishing-resistant authenticator with a non-exportable key at AAL3. Syncable authenticators (passkeys in a password manager or platform keychain) are allowed at AAL2 but "SHALL NOT be used at AAL3" ([NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html)).
- **CISA** calls FIDO "the only widely available phishing resistant authentication" and describes attackers bypassing "SMS texts, authenticator apps, or push notifications" with widely available toolkits ([CISA: Next Level MFA: FIDO Authentication](https://www.cisa.gov/news-events/news/next-level-mfa-fido-authentication)).

My default for staff: passkeys for everyone on the identity provider, plus two hardware security keys each (one on the keyring, one in a drawer) for admins and anyone with production access, matching AAL3's non-syncable key. Recovery goes through IT with identity verification, never through a weaker factor that undoes the strong one. Help-desk resets are where this usually breaks ([Social Engineering](/docs/security/social-engineering)).

## The Browser Is the Workplace

Most work happens in a browser holding sessions to every SaaS tool, making it the most valuable application on the machine.

- **Managed browser policy** through MDM: updates enforced, work-profile sign-in required, password saving off in favor of the password manager.
- **Extensions are software with access to every page.** One with permission to read and change site data can read the SSO session and every tab, and extensions update silently. Allowlist them: Chrome lets admins block all extensions with `*`, allow specific ones by ID, and block any that request permissions the organization doesn't allow ([Chrome Enterprise: Manage extensions](https://support.google.com/chrome/a/answer/7532015)). Review the list when an extension's ownership or permissions change.
- **Separate profiles** for work and personal browsing on any machine where both happen.

## Developer Machines

Developer laptops hold source code, signing keys, cloud CLI sessions, package registry tokens, and the ability to push code that ships. They also run more untrusted code than any other machine in the company, mostly during `install`.

### Package Managers Run Code

`npm install`, `pip install` and their peers download code from strangers and, in many ecosystems, run it at once through install scripts. The September 2025 npm worm compromised over 500 packages; its malware "scanned the environment for sensitive credentials" (GitHub tokens; AWS, Google Cloud and Azure keys), exfiltrated them, and used stolen npm logins to publish more infected packages. CISA's response list started with "Immediately rotate all developer credentials" and called for phishing-resistant MFA on developer accounts ([CISA: Widespread supply chain compromise impacting npm ecosystem](https://www.cisa.gov/news-events/alerts/2025/09/23/widespread-supply-chain-compromise-impacting-npm-ecosystem)).

- **Don't run install scripts by default.** npm's `ignore-scripts` setting means "npm does not run scripts specified in package.json files" ([npm: config](https://docs.npmjs.com/cli/v11/using-npm/config#ignore-scripts)). pnpm goes further by default (since v11): packages not listed in `allowBuilds` "are disallowed by default," and with `strictDepBuilds` on (its default) an install with unreviewed build scripts fails ([pnpm: Build settings](https://pnpm.io/settings/build)).
- **Lockfiles and review** for what gets installed at all ([Dependencies & Upgrades](/docs/development/dependencies#supply-chain)).
- **Containers or dev containers** for untrusted build steps, so the install runs without the laptop's credentials.

### Credentials on Disk

- **SSH keys in hardware or an agent that doesn't expose them.** OpenSSH supports FIDO security keys directly through the `ed25519-sk` and `ecdsa-sk` key types ([OpenSSH 8.2 release notes](https://www.openssh.org/txt/release-8.2)), so the private key never exists as a file. The other good option is a password-manager SSH agent: with 1Password's, "your private key never even leaves the 1Password app," and each use must be explicitly authorized ([1Password: SSH agent](https://www.1password.dev/ssh/agent/)). Either beats an `id_ed25519` file any process running as you can copy.
- **No long-lived cloud keys.** Cloud CLIs sign in through SSO with sessions measured in hours ([Infrastructure Access](/docs/security/infrastructure-access#cloud-iam-roles-not-users)).
- **Shell history and dotfiles leak.** Tokens pasted into a `curl` command live in `~/.zsh_history`; `~/.npmrc`, `~/.netrc`, `~/.docker/config.json` and `~/.kube/config` often hold plaintext credentials. Prefer OS-keychain credential helpers, and read-only registry tokens where publishing isn't needed.
- **Development secrets only,** injected from a secrets manager rather than stored in `.env` files ([Secrets Management](/docs/security/secrets-management#developer-machines-and-env-files)).

### Local AI Coding Agents

An AI coding agent runs as the developer: it can read every file they can, run any command, and reach every network the laptop reaches. Steered by an instruction injected in a README, an issue or a web page, it's the most capable malware the attacker didn't have to install ([AI & LLM Security](/docs/security/ai-security)).

- **Permission modes are a security setting.** Claude Code, for example, documents a manual mode that "starts with read-only permissions" and asks before editing files or running commands, and an auto mode where "a separate classifier model reviews actions instead of you" ([Claude Code: Security](https://code.claude.com/docs/en/security)). Whatever the tool, decide which approval mode company machines allow, and push it through the tool's managed settings rather than leaving it to each developer.
- **"Always allow" accumulates.** Each approved command pattern is saved and, in Claude Code, applies to future sessions anywhere in that repository ([Claude Code: Permissions](https://code.claude.com/docs/en/permissions)). Review saved allow rules like standing access: occasionally, and with suspicion of wildcards.
- **Sandbox the shell.** Run agents with OS-level filesystem and network isolation, in a dev container, or in a VM, especially on untrusted repositories or when browsing the web. Claude Code's own guidance for untrusted content includes using "virtual machines (VMs) to run scripts and make tool calls."
- **MCP servers are code you install,** with access to whatever they connect to. Project-level MCP configuration can arrive with a cloned repository; tools like Claude Code prompt before enabling them, but the prompt is only as good as its reader. Allow MCP servers by name in managed settings, and treat them as [dependencies](/docs/development/dependencies). GitGuardian found 24,008 unique secrets in MCP-related configuration files on public GitHub ([GitGuardian: State of Secrets Sprawl 2026](https://blog.gitguardian.com/the-state-of-secrets-sprawl-2026/)), so the config files are a leak path as well as a trust decision.
- **Least privilege still applies:** no production credentials on the machine the agent runs on, and outward actions (pushes to shared branches, deploys, messages) confirmed ([AI-Assisted Development](/docs/development/ai-assisted-development#least-privilege-for-agents)).

## BYOD and Contractors

Personal devices and contractor laptops can't be managed like company devices, so they get less access, not less scrutiny.

- **Personal phones** can have email, chat and the authenticator through app-level management (managed apps with a work container), not full enrollment.
- **Personal laptops** get the low-risk tier at most: no production, no customer data, no source code with secrets in it ([Infrastructure Access](/docs/security/infrastructure-access#the-device-is-part-of-the-identity)).
- **Contractors** get a company device for any meaningful access, or work through a managed virtual desktop or browser-isolated session that keeps data off their machine. Their accounts expire on the contract end date by default, and their access is reviewed like employees'.

## Lost or Stolen Device Runbook

Write it before you need it. When a device is reported lost or stolen:

1. **Report immediately, without blame.** A loss reported in ten minutes is a non-event; on Monday, an incident. Say so in onboarding.
2. **Revoke sessions** in the identity provider and every system with its own sessions (code host, cloud console, chat). A disabled password doesn't end a live session cookie.
3. **Lock, then wipe** through the MDM. With encryption and a remote lock, the data is safe even if the wipe never arrives.
4. **Rotate what the device held:** SSH keys, registry and API tokens, anything in `.env` files, the user's password if it might have been observed. Remove the device's security key or passkey registration if the key was with it.
5. **Check recent activity** from that device and user in the audit logs for the window before the report ([Security Incidents & Breaches](/docs/security/breach-response) if anything looks wrong).
6. **Record it,** with what data was on the device. The MDM's encryption status decides whether a lost laptop is a breach notification or a ticket.

## Offboarding

The device side of a departure, alongside the account side in [Joiners, Movers and Leavers](/docs/security/infrastructure-access#joiners-movers-and-leavers):

- **Accounts first,** on the last day or before the last meeting for involuntary departures, then sessions revoked everywhere.
- **Device returned and wiped** before reissue: a prepaid return kit for remote staff, a remote lock if it doesn't come back.
- **Hardware security keys** collected or deregistered.
- **Personal devices** removed from app-level management, which wipes the work container.
- **Shared credentials they could have seen** rotated ([Secrets Management](/docs/security/secrets-management)).

## Checklist

- **Every company device enrolled** in MDM before handover.
- **Encryption, screen lock, firewall** enforced; recovery keys escrowed.
- **OS updates enforced with a deadline,** shorter for actively exploited bugs.
- **EDR on every device** once you're past a handful of people, with someone owning the alerts.
- **Device posture** checked by the identity provider; unassigned devices not treated as compliant.
- **Passkeys for everyone,** hardware security keys for admins and production access, recovery through IT.
- **Managed browser** with an extension allowlist.
- **Developers:** install scripts off by default, SSH keys in hardware or a password-manager agent, no long-lived cloud keys, no production secrets.
- **AI agents:** approval mode set by policy, allow rules reviewed, shells sandboxed, MCP servers allowlisted.
- **BYOD and contractors** limited to low-risk access or managed sessions.
- **Lost-device and offboarding runbooks** written, practiced, and quick.

## References

**Specifications**

- [NIST SP 800-63B-4: Authentication and Authenticator Management](https://pages.nist.gov/800-63-4/sp800-63b.html), phishing resistance defined, required at AAL3, offered at AAL2, and syncable authenticators limited to AAL2, July 2025

**Reference**

- [CISA: Next Level MFA: FIDO Authentication](https://www.cisa.gov/news-events/news/next-level-mfa-fido-authentication), FIDO as the widely available phishing-resistant option and how other MFA is bypassed
- [Apple: Install and enforce software updates](https://support.apple.com/guide/deployment/install-and-enforce-software-updates-depd30715cbb/web), update deadlines through declarative device management
- [Microsoft Intune: Device compliance policies](https://learn.microsoft.com/en-us/intune/device-security/compliance/overview), compliance with Conditional Access and the default for unassigned devices
- [Fleet: Why Fleet](https://fleetdm.com/docs/get-started/why-fleet), open-source device management built on osquery
- [Chrome Enterprise: Manage extensions](https://support.google.com/chrome/a/answer/7532015), blocking all extensions and allowing by ID or permission
- [npm: config, ignore-scripts](https://docs.npmjs.com/cli/v11/using-npm/config#ignore-scripts), not running package scripts on install
- [pnpm: Build settings](https://pnpm.io/settings/build), dependency build scripts disallowed until reviewed
- [OpenSSH 8.2 release notes](https://www.openssh.org/txt/release-8.2), FIDO security key support with `ed25519-sk` and `ecdsa-sk`
- [1Password: SSH agent](https://www.1password.dev/ssh/agent/), keys kept in the app with per-use authorization
- [Claude Code: Security](https://code.claude.com/docs/en/security), permission modes, sandboxing, MCP approval and guidance for untrusted content
- [Claude Code: Permissions](https://code.claude.com/docs/en/permissions), saved allow rules and where they apply

**In practice**

- [CISA: Widespread supply chain compromise impacting npm ecosystem](https://www.cisa.gov/news-events/alerts/2025/09/23/widespread-supply-chain-compromise-impacting-npm-ecosystem), credential-stealing install-time malware and the recommended response
- [GitGuardian: State of Secrets Sprawl 2026](https://blog.gitguardian.com/the-state-of-secrets-sprawl-2026/), secrets exposed in MCP configuration files
