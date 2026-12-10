+++
title = "SaaS & Code Host Hardening"
nav_title = "SaaS Hardening"
description = "Hardening the SaaS a small company runs on: GitHub organization settings, Google Workspace and Microsoft 365 against CISA SCuBA, chat and the identity provider."
category = "Security"
order = 729
tags = ["security", "saas", "github", "google-workspace", "microsoft-365"]
+++

For a small company, most of what it runs is somebody else's software: the code host, the workspace suite, chat, and the identity provider that signs everyone into all three. The source code, the customer emails, the contracts and the deploy credentials live there, not on servers you patch. The breach and detection pages in this section assume those tenants are configured well; this page is how. None of it is novel, and most of it is a setting someone left at its default. The work is choosing the settings once, writing them down, and checking that they stay that way.

[Infrastructure Access](/docs/security/infrastructure-access) covers how people reach production, and [Vendor Security Reviews](/docs/security/vendor-security) covers deciding whether to trust a vendor at all. This page assumes you've already bought the tools and covers how to set up the tenants you have.

## The Approach

Six controls apply to every SaaS tenant, whatever the vendor:

- **SSO for every app that supports it,** against one identity provider, with local passwords disabled where the app allows it ([One Identity, SSO for Everything](/docs/security/infrastructure-access#one-identity-sso-for-everything)).
- **SCIM deprovisioning.** SSO stops new sign-ins; SCIM removes the account, its sessions and its seats. Without it, leavers stay in the tool until someone notices ([Provisioning and Deprovisioning](/docs/security/sso-and-federation#provisioning-and-deprovisioning)).
- **Few admins, on separate accounts.** Admin roles go to named people, the fewest that keep the tenant running, on admin accounts they don't use for mail and browsing, with phishing-resistant factors.
- **Audit logs exported** to storage you control, because every vendor keeps them on its own schedule, and alerts on the events in [Detections Worth a Page](/docs/security/detection#detections-worth-a-page).
- **Third-party app consent restricted.** Users can't grant a new app access to company mail, files or code without review. The attacker's version of that grant is in [Social Engineering](/docs/security/social-engineering#consent-phishing-and-device-code-phishing); the vendor's version is in [OAuth Grants](/docs/security/vendor-security#oauth-grants-the-breach-path-nobody-reviewed).
- **A settings review against a baseline,** every quarter and after any incident, so drift shows up as a diff instead of a breach.

My default: **a written baseline per platform, checked by a tool where one exists, reviewed quarterly by the person who owns the tenant, with every deviation either fixed or recorded with a reason.** A setting that changed without a ticket is a finding, even when the new value is fine.

## Baselines: CISA SCuBA

For the two workspace suites, you don't have to write the baseline yourself. CISA's Secure Cloud Business Applications (SCuBA) project publishes secure configuration baselines and free assessment tools for Microsoft 365 and Google Workspace. It was built for federal agencies, and CISA says state, local, tribal, territorial and critical infrastructure organizations can use it too ([CISA: SCuBA](https://www.cisa.gov/resources-tools/services/secure-cloud-business-applications-scuba-project)). Nothing in it is federal-only; a ten-person company can run the same checks.

- **Microsoft 365 baselines** cover Microsoft Entra ID, Exchange Online, SharePoint and OneDrive, Teams, Power BI, Power Platform and the security suite, with a Microsoft Copilot baseline listed as coming soon. **ScubaGear** checks a tenant against them: PowerShell reads the settings, Open Policy Agent compares them with the baseline's Rego policies, and it writes HTML, JSON and CSV reports ([ScubaGear](https://github.com/cisagov/ScubaGear)).
- **Google Workspace baselines** cover Gmail, Drive and Docs, Calendar, Chat, Meet, Groups, Sites, Classroom, Gemini, Assured Controls and a set of common controls. **ScubaGoggles** checks a Google Workspace organization the same way, reading settings through the Admin SDK and other Google APIs ([ScubaGoggles](https://github.com/cisagov/ScubaGoggles)). Both tools are released under CC0.

Binding Operational Directive 25-01, issued December 17, 2024, requires federal civilian agencies to implement the mandatory SCuBA policies, run the assessment tools and report results to CISA; at issuance the only final baseline was Microsoft's ([CISA: BOD 25-01](https://www.cisa.gov/news-events/directives/bod-25-01-implementing-secure-practices-cloud-services)). CISA's project page says ScubaGoggles came under the directive with its v1.0.0 release in July 2026.

The baselines use SHALL and SHOULD. I treat every SHALL as the default and every SHOULD as a decision to make once and write down. Some policies assume federal constraints (data regions, for one) that a small company can reasonably decline; declining in writing is the point.

## GitHub Organizations

The code host holds the source, the build pipeline and, through Actions secrets and OIDC trust, a path to production. Most of its security settings live in the organization's **Settings**, under **Authentication security**, **Member privileges**, **Personal access tokens**, **Third-party Access** and **Actions**.

### Identity

- **Require two-factor authentication.** Turn on **Require two-factor authentication for everyone in your organization**, and with it **Only allow secure two-factor methods**, which accepts passkeys, security keys, authenticator apps and GitHub Mobile and blocks anyone whose only second factor is SMS. Members without 2FA keep their membership but can't reach organization resources; outside collaborators without it are removed ([GitHub: Requiring 2FA in your organization](https://docs.github.com/en/organizations/keeping-your-organization-secure/managing-two-factor-authentication-for-your-organization/requiring-two-factor-authentication-in-your-organization)). GitHub itself has required 2FA since March 2023 from accounts it selects for contributor activity, such as publishing releases, contributing to high-importance repositories or owning an organization, after a 45-day enrollment period and a 7-day grace period ([GitHub: Mandatory 2FA](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/about-mandatory-two-factor-authentication)). That covers most of your developers already; the organization setting covers everyone else and rules out SMS.
- **SAML SSO, with SCIM.** Organization SAML single sign-on needs GitHub Enterprise Cloud. Members keep their personal GitHub accounts, linked to an identity in your provider; once you enforce SAML, members authenticate through it, tokens and SSH keys need authorizing for API and Git access, and with SCIM, removing someone in the identity provider removes them from the organization ([GitHub: SAML SSO for organizations](https://docs.github.com/en/enterprise-cloud@latest/organizations/managing-saml-single-sign-on-for-your-organization/about-identity-and-access-management-with-saml-single-sign-on)). Without Enterprise Cloud, offboarding from GitHub is a manual step on the leaver checklist ([Joiners, Movers and Leavers](/docs/security/infrastructure-access#joiners-movers-and-leavers)).

### Repositories

- **Base permissions none or Read.** **Base permissions** in **Member privileges** apply to every member on every repository; set them to none or Read and grant write through teams ([GitHub: Setting base permissions](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/setting-base-permissions-for-an-organization)).
- **Restrict repository creation.** Owners can stop members creating repositories or limit which visibilities they may create; limiting members to private repositories only needs Enterprise Cloud ([GitHub: Restricting repository creation](https://docs.github.com/en/organizations/managing-organization-settings/restricting-repository-creation-in-your-organization)).
- **Restrict visibility changes.** Clear **Allow members to change repository visibilities for this organization** so only owners can make a private repository public ([GitHub: Restricting visibility changes](https://docs.github.com/en/organizations/managing-organization-settings/restricting-repository-visibility-changes-in-your-organization)). An accidental public flip is one of the fastest ways to leak source.
- **Deploy keys off unless needed.** A deploy key is an SSH key with access to one repository and no person attached. New organizations disallow creating them by default; disabling them in an older organization also disables existing keys, so inventory first ([GitHub: Restricting deploy keys](https://docs.github.com/en/organizations/managing-organization-settings/restricting-deploy-keys-in-your-organization)). GitHub suggests a GitHub App for finer-grained access.

### Tokens and Apps

- **Fine-grained tokens with approval.** The organization's fine-grained token policy defaults to **Require administrator approval**, and to a maximum lifetime of 366 days; keep approval on and shorten the lifetime ([GitHub: Setting a personal access token policy](https://docs.github.com/en/organizations/managing-programmatic-access-to-your-organization/setting-a-personal-access-token-policy-for-your-organization)).
- **Restrict classic tokens.** Classic tokens aren't subject to approval and have no expiration requirement by default. On the **Tokens (classic)** tab, choose **Restrict access via personal access tokens**. Public resources stay readable either way. Tokens that break the lifetime policy are blocked from the organization, not revoked.
- **OAuth apps restricted, GitHub Apps preferred.** OAuth app access restrictions are on by default for new organizations: members can't authorize an OAuth app against organization resources without an owner's approval. Turning them on in an older organization revokes existing OAuth app authorizations and SSH key access to the organization, so plan the re-approval ([GitHub: OAuth app access restrictions](https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/about-oauth-app-access-restrictions)). GitHub says "GitHub Apps are preferred over OAuth apps": a GitHub App asks for specific permissions on the repositories it's installed on, while an OAuth app acts as the user who authorized it, across everything that user can reach. Only owners and repository admins can install a GitHub App; members can only request one ([GitHub: GitHub Apps vs OAuth apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps)).

### Rules and Scanning

- **Rulesets on default branches.** An organization ruleset targeting all repositories requires a pull request, an approving review and the required status checks on the default branch, with an empty or very short bypass list ([GitHub: Creating rulesets for your organization](https://docs.github.com/en/organizations/managing-organization-settings/creating-rulesets-for-repositories-in-your-organization)). [Code Ownership](/docs/development/code-ownership) covers required owner review, and [Autonomous Engineering](/docs/development/autonomous-engineering) covers rulesets when agents open the pull requests.
- **Secret scanning and push protection everywhere.** Set a security configuration with secret scanning and push protection as the organization default for new repositories, apply it to existing ones, and choose **Enforce** so repository owners can't turn features off. The default only reaches repositories created after it's set; transferred repositories need it applied by hand ([GitHub: Security configurations](https://docs.github.com/en/code-security/concepts/security-at-scale/security-configurations)). On private repositories these features are GitHub Secret Protection and GitHub Code Security, paid add-ons for Team and Enterprise Cloud ([GitHub: Enabling security features at scale](https://docs.github.com/en/code-security/securing-your-organization/introduction-to-securing-your-organization-at-scale/about-enabling-security-features-at-scale)). Who can bypass push protection is in [Secrets Management](/docs/security/secrets-management#scanning-before-the-commit-at-the-push-and-after).

### Actions

Under **Actions** in the organization's settings ([GitHub: Disabling or limiting Actions](https://docs.github.com/en/organizations/managing-organization-settings/disabling-or-limiting-github-actions-for-your-organization)):

- **Allowed actions:** **Allow OWNER, and select non-OWNER, actions and reusable workflows**, with an allowlist, and **Require actions to be pinned to a full-length commit SHA** if you don't pin through a lockfile.
- **Workflow permissions:** read access only. New organizations default the `GITHUB_TOKEN` to read for `contents` and `packages`, and don't allow workflows to create or approve pull requests; check older organizations, which may predate those defaults, and leave **Allow GitHub Actions to create and approve pull requests** off unless a workflow needs it.
- **Fork pull requests:** the default requires approval for first-time contributors; **Require approval for all external contributors** is the stricter option for public repositories. The rest of pipeline hardening (`pull_request_target`, per-job permissions, OIDC instead of keys) is in [CI Pipelines](/docs/delivery/ci-pipelines#secure).

### Audit Log

The organization audit log shows the last 180 days and exports as JSON or CSV from the web interface; API access to it needs Enterprise Cloud ([GitHub: Reviewing the organization audit log](https://docs.github.com/en/organizations/keeping-your-organization-secure/managing-security-settings-for-your-organization/reviewing-the-audit-log-for-your-organization)). Streaming is configured on the enterprise account and covers every organization in it, including Git events, to Amazon S3, Azure Blob Storage, Azure Event Hubs, Datadog, Google Cloud Storage or Splunk, with API request events optional ([GitHub: Streaming the audit log](https://docs.github.com/en/enterprise-cloud@latest/admin/monitoring-activity-in-your-enterprise/reviewing-audit-logs-for-your-enterprise/streaming-the-audit-log-for-your-enterprise)). Without Enterprise Cloud, schedule the export. The events that matter most: ruleset and branch protection changes, new deploy keys, token approvals, app installations, visibility changes and owner grants.

### GitLab

The same controls exist on GitLab under other names. Group owners enforce 2FA with **All users in this group must set up two-factor authentication**, on all tiers ([GitLab: Two-factor authentication](https://docs.gitlab.com/security/two_factor_authentication/)). Group SAML SSO on GitLab.com is Premium and Ultimate, with separate options to enforce SSO-only authentication for web activity and for Git and Dependency Proxy activity ([GitLab: SAML SSO for GitLab.com groups](https://docs.gitlab.com/user/group/saml_sso/)). Secret push protection is Ultimate, enabled per project in **Secure > Security configuration** or for a group's projects through the API ([GitLab: Secret push protection](https://docs.gitlab.com/user/application_security/secret_detection/secret_push_protection/)).

## Google Workspace and Microsoft 365

The workspace suite holds mail, which is the reset channel for nearly every other account the company has. These are the settings I'd check first, with the SCuBA policy that covers each:

| Control | Google Workspace | Microsoft 365 |
| --- | --- | --- |
| Phishing-resistant MFA | Required for all users, no SMS or voice (GWS.COMMONCONTROLS.1.1, 1.3) | Enforced for all users and required for highly privileged roles (MS.AAD.3.1, 3.6) |
| Legacy authentication | Less secure apps prevented (GWS.COMMONCONTROLS.10.5) | Legacy authentication blocked (MS.AAD.1.1); SMTP AUTH disabled (MS.EXO.5.1) |
| Third-party apps | App access control used; no user consent to low-risk scopes; unconfigured third-party apps blocked (GWS.COMMONCONTROLS.10.1 to 10.4) | Only admins register apps; user consent restricted (MS.AAD.5.1, 5.2) |
| Admins | 2 to 8 super admins, cloud-only admin accounts (GWS.COMMONCONTROLS.6.1, 6.2) | 2 to 8 Global Administrators, cloud-only privileged accounts, no permanent active assignments for highly privileged roles (MS.AAD.7.1, 7.3, 7.4) |
| External sharing | Restricted to allowlisted domains, new items private to the owner (GWS.DRIVEDOCS.1.1, 1.8) | Covered by the SharePoint and OneDrive baseline |
| Mail forwarding | Automatic forwarding should be disabled (GWS.GMAIL.11.1) | Automatic forwarding to external domains disabled (MS.EXO.1.1) |
| Logs and alerts | Required system alerts on; critical logs to a SIEM; logs searchable 3 months, retrievable 12 (GWS.COMMONCONTROLS.13.1, 14.1, 14.2) | Mailbox auditing on (MS.EXO.13.1); audit log on (below) |

Sources: the [Entra ID](https://github.com/cisagov/ScubaGear/blob/main/PowerShell/ScubaGear/baselines/aad.md) and [Exchange Online](https://github.com/cisagov/ScubaGear/blob/main/PowerShell/ScubaGear/baselines/exo.md) baselines, and the Google Workspace [common controls](https://github.com/cisagov/ScubaGoggles/blob/main/scubagoggles/baselines/commoncontrols.md), [Gmail](https://github.com/cisagov/ScubaGoggles/blob/main/scubagoggles/baselines/gmail.md) and [Drive and Docs](https://github.com/cisagov/ScubaGoggles/blob/main/scubagoggles/baselines/drive.md) baselines. Policy IDs carry a version suffix (`v1`, `v2`) that I've left off.

What deserves more than a table row:

- **Legacy authentication is where password attacks land.** Microsoft says more than 97 percent of credential stuffing attacks and more than 99 percent of password spray attacks use legacy authentication. Block it with a Conditional Access policy whose client apps condition selects **Exchange ActiveSync clients** and **Other clients**, starting in report-only mode; tenants without Conditional Access licenses get the block from security defaults ([Microsoft Learn: Block legacy authentication](https://learn.microsoft.com/en-us/entra/identity/conditional-access/policy-block-legacy-authentication)).
- **Admins first, with the strongest factor.** Microsoft's Conditional Access template requires the **Phishing-resistant MFA strength** for a list of roles that includes Helpdesk Administrator, Password Administrator and Authentication Administrator, the roles that reset other people's sign-ins ([Microsoft Learn: Phishing-resistant MFA for administrators](https://learn.microsoft.com/en-us/entra/identity/conditional-access/policy-admin-phish-resistant-mfa)). Microsoft now requires MFA itself for the Azure portal, Entra admin center and Intune admin center (from October 2024) and the Microsoft 365 admin center (from February 2025), but any MFA satisfies that, not phishing-resistant MFA ([Microsoft Learn: Mandatory MFA](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-mandatory-multifactor-authentication)).
- **Forwarding is how an attacker keeps reading mail after a reset.** In Google Workspace, clear **Allow users to automatically forward incoming email to another address** under **Apps > Google Workspace > Gmail > End User Access**. In Microsoft 365, set the outbound spam policy's automatic forwarding to **Off - Forwarding is disabled** explicitly: the default, **Automatic - System-controlled**, means off for organizations created since 2021 but can still mean on for older ones ([Microsoft Learn: Control external email forwarding](https://learn.microsoft.com/en-us/defender-office-365/outbound-spam-policies-external-email-forwarding)). Where a business need keeps forwarding on, alert on every new external forwarding rule; it's on the persistence hunt in [Breach Response](/docs/security/breach-response#eradicate).
- **Check the audit log is actually on.** Microsoft 365 audit logging is on by default for most organizations, but "auditing isn't enabled by default" for Microsoft 365 Business Basic, Business Standard and Business Premium, the plans small companies buy. Run `Get-AdminAuditLogConfig | Format-List UnifiedAuditLogIngestionEnabled` in Exchange Online PowerShell; with auditing on, records are kept 180 days ([Microsoft Learn: Turn auditing on or off](https://learn.microsoft.com/en-us/purview/audit-log-enable-disable)). Then export both suites' logs ([Security Logging & Detection](/docs/security/detection#log-to-answer-two-questions)).
- **App consent reaches the whole mailbox.** A user who grants a mail-reading app has given a third party a standing credential to company mail. Microsoft's user consent settings are in [Social Engineering](/docs/security/social-engineering#consent-phishing-and-device-code-phishing); on Google Workspace, the SCuBA policies above block unconfigured third-party apps so that each app gets an explicit decision. Changing either setting doesn't revoke existing grants; review those as well.

## Chat: Slack and Teams

Chat holds the informal record: credentials pasted "just this once," customer details, incident threads. It's also where attackers now show up as the help desk.

**Slack:**

- **SSO:** SAML single sign-on is on the Business+ and Enterprise plans (and Free and Pro only with a connected Salesforce org), and can be **required for all members** ([Slack: SAML single sign-on](https://slack.com/help/articles/203772216-SAML-single-sign-on)).
- **App approval:** **Require approved apps**, then **Only allow pre-approved apps** or **Allow members to request apps for approval**, with named app managers reviewing requests ([Slack: Manage app approval](https://slack.com/help/articles/222386767-Manage-app-approval-for-your-workspace)). A Slack app with history scopes reads every channel it's in.
- **Slack Connect:** approval settings decide who approves external channels and whether invitations are accepted automatically, per external organization if needed, on Pro, Business+ and Enterprise ([Slack: Slack Connect approval settings](https://slack.com/help/articles/115005912706)).
- **Retention:** every plan can set retention; paid plans keep everything by default and allow member overrides for private channels and DMs, which you can leave off ([Slack: Retention policies](https://slack.com/help/articles/203457187-Customize-message-and-file-retention-policies)). Shorter retention means less to leak; check it against any legal hold or record-keeping duty first.
- **Exports:** public channel exports are on every plan; exporting private channels and DMs needs Business+ or Enterprise and an approved application, approved by the Primary Owner ([Slack: Export your workspace data](https://slack.com/help/articles/201658943-Export-your-workspace-data)). Know who holds the Export Admin role.
- **Audit logs:** the Audit Logs API is Enterprise only ([Slack: Audit Logs API](https://docs.slack.dev/admins/audit-logs-api)), so smaller plans have no audit log API to export from; that's a reason to weigh the upgrade once Slack holds sensitive data.

**Teams** sits inside the Microsoft 365 tenant and its SCuBA baseline. The setting to look at first is external access: by default users can chat and meet with any external domain. Choose **Allow only specific external domains** where you can, and decide whether **People in my organization can communicate with unmanaged Teams accounts** stays on ([Microsoft Learn: External access in Teams](https://learn.microsoft.com/en-us/microsoftteams/trusted-organizations-external-meetings-chat)). That isn't theoretical: in 2024 Microsoft reported Storm-1811 sending Teams messages and calls from attacker tenants to impersonate help desk staff, ahead of ransomware, and advised users to check the "External" tag ([Microsoft: Threat actors misusing Quick Assist](https://www.microsoft.com/en-us/security/blog/2024/05/15/threat-actors-misusing-quick-assist-in-social-engineering-attacks-leading-to-ransomware/)).

## The Identity Provider Is the Crown Jewel

Every control above routes through the identity provider. An attacker with admin rights there can add themselves to any app, reset anyone's factors, or add a federated identity provider that signs them in as anyone ([Breach Response](/docs/security/breach-response#eradicate) covers recovering from that). It gets the strictest settings in the company.

The October 2023 Okta support incident shows where the risk sits: an attacker used a service account whose credentials an employee had saved in a personal Google account to read files in Okta's support system, some of them browser HAR files that "contained session tokens which could in turn be used for session hijacking attacks"; 134 customers had files accessed and the tokens were used to hijack sessions at 5 ([Okta: Root cause analysis](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause)). A stolen session token skips the password and the second factor alike.

- **Hardware keys for admins.** Okta's guidance for admin console access is phishing-resistant authenticators, and specifically device-bound FIDO2 credentials rather than synced passkeys ([Okta: Protecting administrative sessions](https://sec.okta.com/protectingadminsessions)). That matches the AAL3 rule in [Phishing-Resistant MFA](/docs/security/devices#phishing-resistant-mfa): two keys per admin.
- **Short, bound admin sessions.** Okta has bound admin sessions to the network they started on (ASN) by default since October 23, 2023, offers binding to the IP address, and has defaulted admin sessions to a 12-hour lifetime and a 15-minute idle timeout since January 8, 2024. Whatever the provider, use its equivalents, and require managed devices for admin sign-ins.
- **Step-up for the dangerous actions.** Okta's protected actions make admins re-authenticate before changing admin roles, creating or modifying an external identity provider, resetting a super admin's authenticators, changing sign-in or global session policies, or creating an API token ([Okta: Protected actions](https://help.okta.com/oie/en-us/content/topics/security/admin-console-protected-actions.htm)). Entra's Privileged Identity Management does the same through role activation with approval ([Just-in-Time Access and Break-Glass](/docs/security/infrastructure-access#just-in-time-access-and-break-glass)).
- **Sign-in policy by risk.** Admin consoles only from managed devices, anonymizing networks denied, and no legacy protocols anywhere.
- **Support-desk reset controls.** Whoever can reset a factor can take over the account it protects. Resets for admin accounts need a second person and an alert to the account's existing channels, and nobody completes one on an inbound call ([The Help Desk Is the Target](/docs/security/social-engineering#the-help-desk-is-the-target)).
- **Break-glass accounts,** two of them, with hardware keys, excluded from policies that could lock everyone out, and alerted on any use.

Which provider to pick, and what you still own after picking it, is in [Choosing an Identity Provider](/docs/security/identity-providers).

## AI Inside the Suite

AI features in these suites read across everything the user can read, so a stale share or an over-broad group that nobody would ever have stumbled on is now one question away. Microsoft says Copilot "only surfaces organizational data to which individual users have at least view permissions," and tells admins to use the permission models in services like SharePoint to make sure the right people have access ([Microsoft Learn: Data, privacy and security for Microsoft Copilot](https://learn.microsoft.com/en-us/copilot/microsoft-365/microsoft-365-copilot-privacy)). The assistant respects permissions; the problem is that the permissions were wrong all along. Fix sharing before turning it on.

- **Review the admin controls like any other app.** CISA's SCuBA Gemini baseline for Google Workspace turns off Gemini app access for unlicensed users, disables beta features and conversation sharing, keeps conversation history for at least 18 months, and restricts the default sharing of AI meeting notes ([SCuBA Gemini baseline](https://github.com/cisagov/ScubaGoggles/blob/main/scubagoggles/baselines/si.md)). In Microsoft 365, admins see each agent's permissions and data access in **Integrated apps** and choose which agents are allowed.
- **Connectors are OAuth apps.** Connecting an assistant to mail, files or a repository through MCP is an OAuth grant: MCP authorization for HTTP servers is built on OAuth 2.1 ([MCP: Authorization](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization)). The same consent restrictions, app inventories and quarterly review apply, and so does everything in [Agents, Tools and MCP](/docs/security/ai-security#agents-tools-and-mcp): a connector that reads mail and can send it is the lethal trifecta in one grant.
- **Agents get their own identities,** not a user's token ([Agent Identity](/docs/security/ai-security#agent-identity)).

## Checklist

### Every SaaS Tenant

- **SSO** through the identity provider, local passwords off where possible.
- **SCIM** deprovisioning, or a named manual step on the leaver checklist.
- **Admins:** two or more, few, on separate accounts with hardware keys.
- **Audit logs** exported to storage you control, with alerts on admin grants, new apps and setting changes.
- **Third-party app consent** restricted; existing grants reviewed.
- **Written baseline,** reviewed quarterly and after incidents.

### GitHub

- **2FA required,** secure methods only; SAML SSO and SCIM on Enterprise Cloud.
- **Base permissions** none or Read; repository creation and visibility changes restricted to owners.
- **Fine-grained tokens** with approval and a short maximum lifetime; classic tokens restricted.
- **Deploy keys** disabled unless inventoried and needed; GitHub Apps over OAuth apps; OAuth app restrictions on.
- **Rulesets** on default branches with required review and checks, minimal bypass.
- **Secret scanning and push protection** enforced through the default security configuration.
- **Actions:** allowlisted, SHA-pinned or locked actions; read-only `GITHUB_TOKEN`; no workflow approvals of pull requests; fork runs approved.
- **Audit log** streamed or exported on a schedule.

### Google Workspace

- **ScubaGoggles** run quarterly; deviations recorded.
- **Phishing-resistant 2-Step Verification** for all, security keys for super admins, no SMS or voice.
- **Less secure apps** blocked; unconfigured third-party apps blocked.
- **2 to 8 super admins** on dedicated accounts.
- **External sharing** limited to allowlisted domains; new items private to the owner.
- **Automatic forwarding** off, or alerted.
- **System-defined alerts** on; admin, login, OAuth token and SAML logs exported.
- **Gemini** settings reviewed against the baseline.

### Microsoft 365

- **ScubaGear** run quarterly; deviations recorded.
- **Legacy authentication and SMTP AUTH** blocked.
- **Phishing-resistant MFA strength** for admin roles, including help desk and password roles; for all users as the goal.
- **2 to 8 Global Administrators,** cloud-only, through PIM where licensed.
- **User consent** restricted; only admins register apps.
- **Automatic forwarding** set explicitly to off.
- **Unified audit log** confirmed on, especially on Business plans; exported.
- **Teams external access** limited to named domains; unmanaged accounts decided.
- **Copilot and agents** reviewed in Integrated apps; oversharing fixed first.

### Slack

- **SAML SSO** required (Business+ or Enterprise).
- **App approval** on, with named app managers.
- **Slack Connect** approval required.
- **Retention** set on purpose; export rights known.

### Identity Provider

- **Hardware keys** for every admin; device-bound, not synced.
- **Admin sessions** short, network-bound, from managed devices.
- **Step-up** for role, factor, federation and policy changes.
- **Help desk resets** of admin factors need two people and notify the owner.
- **Break-glass accounts** sealed, tested and alerted.

## References

**Baselines**

- [CISA: Secure Cloud Business Applications (SCuBA)](https://www.cisa.gov/resources-tools/services/secure-cloud-business-applications-scuba-project), the baselines, products covered, ScubaGear and ScubaGoggles, and who can use them
- [CISA: BOD 25-01, Implementing Secure Practices for Cloud Services](https://www.cisa.gov/news-events/directives/bod-25-01-implementing-secure-practices-cloud-services), federal requirements and deadlines, December 17, 2024
- [ScubaGear](https://github.com/cisagov/ScubaGear), Microsoft 365 assessment tool, how it works, reports and license
- [ScubaGoggles](https://github.com/cisagov/ScubaGoggles), Google Workspace assessment tool and license
- [SCuBA: Microsoft Entra ID baseline](https://github.com/cisagov/ScubaGear/blob/main/PowerShell/ScubaGear/baselines/aad.md), legacy authentication, phishing-resistant MFA, app consent and privileged roles
- [SCuBA: Exchange Online baseline](https://github.com/cisagov/ScubaGear/blob/main/PowerShell/ScubaGear/baselines/exo.md), automatic forwarding, SMTP AUTH and mailbox auditing
- [SCuBA: Google Workspace common controls](https://github.com/cisagov/ScubaGoggles/blob/main/scubagoggles/baselines/commoncontrols.md), MFA, sessions, super admins, app access, alerts and logs
- [SCuBA: Gmail baseline](https://github.com/cisagov/ScubaGoggles/blob/main/scubagoggles/baselines/gmail.md), automatic forwarding and its Admin console setting
- [SCuBA: Drive and Docs baseline](https://github.com/cisagov/ScubaGoggles/blob/main/scubagoggles/baselines/drive.md), external sharing settings
- [SCuBA: Gemini baseline](https://github.com/cisagov/ScubaGoggles/blob/main/scubagoggles/baselines/si.md), Gemini app access, history, sharing and meeting notes

**GitHub and GitLab**

- [GitHub: Requiring 2FA in your organization](https://docs.github.com/en/organizations/keeping-your-organization-secure/managing-two-factor-authentication-for-your-organization/requiring-two-factor-authentication-in-your-organization), the requirement, secure methods only, and what happens to members and collaborators
- [GitHub: About mandatory two-factor authentication](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/about-mandatory-two-factor-authentication), GitHub's own requirement for contributors since March 2023
- [GitHub: SAML SSO for organizations](https://docs.github.com/en/enterprise-cloud@latest/organizations/managing-saml-single-sign-on-for-your-organization/about-identity-and-access-management-with-saml-single-sign-on), Enterprise Cloud requirement, enforcement and SCIM
- [GitHub: Setting base permissions](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/setting-base-permissions-for-an-organization), base permissions for members
- [GitHub: Restricting repository creation](https://docs.github.com/en/organizations/managing-organization-settings/restricting-repository-creation-in-your-organization), creation and visibility options
- [GitHub: Restricting repository visibility changes](https://docs.github.com/en/organizations/managing-organization-settings/restricting-repository-visibility-changes-in-your-organization), owners only
- [GitHub: Restricting deploy keys](https://docs.github.com/en/organizations/managing-organization-settings/restricting-deploy-keys-in-your-organization), defaults and effect on existing keys
- [GitHub: Setting a personal access token policy](https://docs.github.com/en/organizations/managing-programmatic-access-to-your-organization/setting-a-personal-access-token-policy-for-your-organization), restriction, approval and maximum lifetimes
- [GitHub: About OAuth app access restrictions](https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/about-oauth-app-access-restrictions), defaults and approval requests
- [GitHub: Differences between GitHub Apps and OAuth apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps), why GitHub Apps are preferred and who can install them
- [GitHub: Creating rulesets for your organization](https://docs.github.com/en/organizations/managing-organization-settings/creating-rulesets-for-repositories-in-your-organization), targeting all repositories
- [GitHub: Security configurations](https://docs.github.com/en/code-security/concepts/security-at-scale/security-configurations), defaults for new repositories and enforcement
- [GitHub: About enabling security features at scale](https://docs.github.com/en/code-security/securing-your-organization/introduction-to-securing-your-organization-at-scale/about-enabling-security-features-at-scale), Secret Protection and Code Security availability
- [GitHub: Disabling or limiting GitHub Actions for your organization](https://docs.github.com/en/organizations/managing-organization-settings/disabling-or-limiting-github-actions-for-your-organization), allowed actions, SHA pinning, fork approvals and token defaults
- [GitHub: Reviewing the audit log for your organization](https://docs.github.com/en/organizations/keeping-your-organization-secure/managing-security-settings-for-your-organization/reviewing-the-audit-log-for-your-organization), 180 days, export and API access
- [GitHub: Streaming the audit log for your enterprise](https://docs.github.com/en/enterprise-cloud@latest/admin/monitoring-activity-in-your-enterprise/reviewing-audit-logs-for-your-enterprise/streaming-the-audit-log-for-your-enterprise), destinations and event types
- [GitLab: Two-factor authentication](https://docs.gitlab.com/security/two_factor_authentication/), enforcing 2FA for a group
- [GitLab: SAML SSO for GitLab.com groups](https://docs.gitlab.com/user/group/saml_sso/), tiers and enforcement options
- [GitLab: Secret push protection](https://docs.gitlab.com/user/application_security/secret_detection/secret_push_protection/), tier and enabling it

**Workspace suites and chat**

- [Microsoft Learn: Block legacy authentication](https://learn.microsoft.com/en-us/entra/identity/conditional-access/policy-block-legacy-authentication), attack figures and the Conditional Access policy
- [Microsoft Learn: Require phishing-resistant MFA for administrator roles](https://learn.microsoft.com/en-us/entra/identity/conditional-access/policy-admin-phish-resistant-mfa), roles covered and authentication strength
- [Microsoft Learn: Mandatory Microsoft Entra MFA](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-mandatory-multifactor-authentication), admin portal enforcement dates
- [Microsoft Learn: Control external email forwarding](https://learn.microsoft.com/en-us/defender-office-365/outbound-spam-policies-external-email-forwarding), outbound spam policy settings and the system-controlled default
- [Microsoft Learn: Turn auditing on or off](https://learn.microsoft.com/en-us/purview/audit-log-enable-disable), default status, Business plan exception, verification and retention
- [Microsoft Learn: External access in Teams](https://learn.microsoft.com/en-us/microsoftteams/trusted-organizations-external-meetings-chat), domain policies, defaults and unmanaged accounts
- [Microsoft Learn: Data, privacy and security for Microsoft Copilot](https://learn.microsoft.com/en-us/copilot/microsoft-365/microsoft-365-copilot-privacy), permission-based grounding and agent management
- [Slack: SAML single sign-on](https://slack.com/help/articles/203772216-SAML-single-sign-on), plans and requirement options
- [Slack: Manage app approval](https://slack.com/help/articles/222386767-Manage-app-approval-for-your-workspace), approval settings
- [Slack: Slack Connect approval settings](https://slack.com/help/articles/115005912706), approval and acceptance by plan
- [Slack: Customize retention policies](https://slack.com/help/articles/203457187-Customize-message-and-file-retention-policies), options by plan and member overrides
- [Slack: Export your workspace data](https://slack.com/help/articles/201658943-Export-your-workspace-data), export types by plan
- [Slack: Audit Logs API](https://docs.slack.dev/admins/audit-logs-api), Enterprise only

**Identity providers and AI**

- [Okta: Protecting administrative sessions](https://sec.okta.com/protectingadminsessions), ASN and IP binding, session defaults and admin authenticators
- [Okta: Protected actions in the Admin Console](https://help.okta.com/oie/en-us/content/topics/security/admin-console-protected-actions.htm), the actions that require re-authentication
- [MCP: Authorization](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization), OAuth 2.1 as the basis for MCP authorization

**In practice**

- [Okta: Root cause analysis of the October 2023 support system incident](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause), HAR files with session tokens and the remediations
- [Microsoft: Threat actors misusing Quick Assist in social engineering attacks](https://www.microsoft.com/en-us/security/blog/2024/05/15/threat-actors-misusing-quick-assist-in-social-engineering-attacks-leading-to-ransomware/), Storm-1811 impersonating help desk staff over Teams
