+++
title = "Social Engineering"
description = "Phishing, help desk resets, MFA fatigue, SIM swaps, payment fraud, fake hires and deepfakes: why training fails and which procedures and factors actually hold."
category = "Security"
part = "Company & Vendors"
order = 2025
tags = ["security", "phishing", "social-engineering", "mfa", "fraud"]
+++

Many breaches start with a person asked, politely or urgently, to do something they're allowed to do: sign in, approve a prompt, reset a password, update a vendor's bank details, install a tool. The attacker borrows someone who can pass the control. So social engineering is a design problem more than a training problem: if one convincing call can move money or reset an administrator's factor, the process is the vulnerability.

AI made this cheaper, not different. Fluent, personalized messages cost nothing, and a voice or face on a video call no longer proves who's speaking. The old tells (bad grammar, a strange voice) are gone, so a policy that relied on spotting them no longer works, but the defenses are unchanged: factors that can't be phished, and verification through a channel the attacker doesn't control.

## Training Alone Fails

Awareness training helps: people who know what a reset scam sounds like report more, and reports reveal campaigns. But it asks every employee to win every time against attackers who iterate. A pixel-perfect sign-in page from a lookalike domain at 4:55 on a Friday will get someone. Plan for the click.

The structural fix is authentication a fake page can't capture. CISA names FIDO/WebAuthn and PKI-based MFA as the phishing-resistant forms, calls them "the gold standard," and lists the attacks other factors fall to: relay phishing of codes, push bombing, SS7 interception and SIM swaps ([CISA: Implementing Phishing-Resistant MFA](https://www.cisa.gov/sites/default/files/publications/fact-sheet-implementing-phishing-resistant-mfa-508c.pdf)). A passkey is bound to your domain, so a perfect copy of your login page elsewhere gets nothing. [Authentication](/docs/security/authentication#passkeys-first) covers passkeys and the factor ranking; for staff, the rule is simpler.

My default: **passkeys for every staff account, and hardware security keys (not synced passkeys) for administrators and anyone who can move money, reset other people's access, or reach production** ([Devices & Endpoints](/docs/security/devices#phishing-resistant-mfa)). Then make the remaining phishing harmless: SSO in front of every tool so there's one credential to protect ([SSO & Federation](/docs/security/sso-and-federation)), and devices that are part of the identity so a stolen session replayed from an unmanaged machine doesn't work ([Devices & Endpoints](/docs/security/devices), [Zero Trust & Segmentation](/docs/security/zero-trust)).

Use phishing simulations to measure how quickly people report, not to shame who clicked. Punishing clicks teaches people to hide them, and an unreported click is the expensive one.

## The Help Desk Is the Target

When the factor can't be phished, attackers phish the person who can replace it. CISA's advisory on Scattered Spider (AA23-320A, revised July 2025) describes the group posing as IT or help desk staff by phone and SMS to collect credentials, and calling help desks to "convince IT help desk personnel to reset passwords and/or transfer MFA tokens" ([CISA: AA23-320A](https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-320a)). The 2025 update adds the reverse: callers posing as employees to get resets and move MFA to their own devices. The caller knows the name, manager, employee ID, the last four of something; knowledge isn't identity.

Rules for anyone who can reset a password, enroll a factor or unlock an account:

- **No reset on an inbound call alone.** The caller's claim starts a process, never completes one. Call back a number already on file in the HR or identity system, never one the caller provides.
- **Verify with something the attacker can't research:** a video call showing a government ID against the photo on file, a code pushed to an already-enrolled device, or the manager confirming through their own authenticated channel. Knowledge questions (birthday, employee number, manager's name) are public or phishable.
- **Factor changes for privileged accounts need a second person.** Resetting an administrator's MFA is a two-person action with a waiting period and a notice to the account's existing channels, so the real owner can stop it. Self-service staff recovery follows the same [recovery rules](/docs/security/authentication#recovery-is-the-real-login) as customers.
- **Log and alert on every reset.** Alert on a factor change followed within the hour by a sign-in from a new device and location ([Security Logging & Detection](/docs/security/detection)).
- **Give the help desk permission to say no.** The attacker's best tools are urgency and rank ("I'm the CFO, I'm about to board"). A written rule, backed by leadership, that executives get the same verification lets a junior agent hold the line.

The same applies to your customers' accounts: a support agent who can change a customer's email or phone is a recovery path, so [Support Access](/docs/security/support-access) keeps sign-in factors off limits to delegated sessions.

## MFA Fatigue and SIM Swaps

Two attacks beat weaker second factors without a fake page.

**Push bombing** (MFA fatigue): the attacker has the password and triggers prompts until the user taps Approve to make them stop. CISA lists it among MFA threats, and AA23-320A describes Scattered Spider doing it. Plain approve/deny push is the weak form. **Number matching**, where the user types a number from the sign-in screen into the app, defeats blind approval; most identity providers support it and it should be on. A relay page can still phish it, so it's the floor, not the goal.

**SIM swapping**: the attacker convinces a carrier to move the victim's number to their SIM, and every SMS code and voice call follows. AA23-320A lists it too. The FCC's 2023 order requires US wireless carriers to use "secure methods of authenticating customers prior to performing SIM changes and number ports," to notify customers immediately of SIM change requests, and to offer a free account lock against SIM changes ([FCC: Protecting Consumers from SIM-Swap and Port-Out Fraud](https://www.govinfo.gov/content/pkg/FR-2023-12-08/html/2023-26338.htm)). That raises the bar at the carrier; it doesn't make SMS a strong factor.

- **No SMS or voice factors for administrators,** and none as a recovery path for any staff account.
- **Turn on the carrier's SIM lock or port-out PIN** for company phones and for the personal numbers of executives and administrators, whose names and numbers are easiest to find.
- **Remove phone numbers as a recovery option** on staff accounts in your identity provider, email and code host once a stronger factor is enrolled.

## Business Email Compromise and Payment Fraud

The FBI's IC3 defines business email compromise (BEC) as scams against businesses that regularly make wire transfers, carried out by compromising email, phone numbers or virtual meeting tools. It recorded 24,768 BEC complaints in 2025 with reported losses of $3,046,598,558, up from $2,770,151,146 in 2024. Among cyber-enabled fraud, only investment fraud lost more ([FBI IC3: 2025 Internet Crime Report](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf)).

The common forms:

- **Vendor bank detail changes.** An email, often from the vendor's real but compromised mailbox, says the bank account changed and asks that the next invoice go to the new one. Only the account number is wrong.
- **Executive impersonation.** "The CEO" needs an urgent, confidential wire for an acquisition, or gift cards for a client, and can't talk right now.
- **Payroll diversion.** "An employee" asks HR to change their direct deposit.
- **Real estate and closing fraud,** where the wiring instructions for a down payment are swapped.

Each is a change to where money goes, requested through a channel the attacker can control. The control is procedural:

- **Verify every change to payment details out of band.** Call the vendor at the number in your vendor master file or the original contract, never the number in the requesting email. For payroll changes, confirm through the employee's authenticated self-service or in person.
- **Hold the first payment after a change.** A changed bank account gets a delay and a second look before money moves, and the vendor's previous contact is notified. Risk teams use the same signal: "a payout to a bank account changed yesterday" ([Risk Scoring](/docs/building-blocks/risk-scoring)).
- **Two people approve money movement** above a threshold, and the approver sees the destination account's change history, not just the amount.
- **No exceptions for urgency or rank.** Secrecy plus urgency is the fraud's signature. A written rule that a CEO's wire request gets the same verification as anyone's protects the person who'd otherwise have to refuse the CEO.
- **Lock down the email payments depend on.** Phishing-resistant MFA on finance mailboxes, alerts on new inbox forwarding rules (a classic BEC persistence step), and [DMARC enforcement](/docs/security/dns-and-email) so nobody can send as your domain.

## Vendor and IT Impersonation

Attackers impersonate trusted companies too: a "Microsoft support" call, a "payroll provider" email asking staff to re-verify their account, a "contractor" wanting remote access to finish a job. As with payments, requests that change access, install software or reveal credentials are verified through a contact you already had, and legitimate vendors don't mind. Remote support tools come only from your own software catalog, never a link in a message ([Devices & Endpoints](/docs/security/devices)). Legitimate vendor access goes through [Vendor Security Reviews](/docs/security/vendor-security) and [Infrastructure Access](/docs/security/infrastructure-access), not a screen share.

## Consent Phishing and Device-Code Phishing

Two techniques skip the password and walk away with tokens, so phishing-resistant MFA alone doesn't stop them: the victim really signs in, on the real page.

**OAuth consent phishing.** The attacker registers an app with an inviting name and sends a link to the real consent screen asking for mailbox or file access. The user clicks Accept, and the app holds a refresh token that survives a password change. Microsoft's guidance is to allow user consent "only for applications that have been published by a verified publisher," and its built-in low-impact policy limits users to permissions you classify as low risk, with an admin consent workflow for the rest ([Microsoft Learn: Configure user consent](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent)). Google Workspace and other identity providers have equivalent controls. Changing the setting doesn't revoke existing grants, so review those too ([Vendor Security Reviews](/docs/security/vendor-security) covers third-party grants as a standing risk).

**Device-code phishing.** The device authorization flow serves TVs and CLIs that can't show a browser: the device shows a code, and you type it on a real sign-in page elsewhere. An attacker starts the flow, sends the victim the code with a pretext ("enter this to join the Teams meeting"), and receives the tokens when the victim signs in. Microsoft documented such a campaign in February 2025 and recommends "blocking device code flow wherever possible," allowing it through Conditional Access only where needed, and revoking refresh tokens when it's suspected ([Microsoft: Storm-2372 conducts device code phishing campaign](https://www.microsoft.com/en-us/security/blog/2025/02/13/storm-2372-conducts-device-code-phishing-campaign/)).

My default: **block the device code flow for everyone except a named group that needs it, and restrict user consent to verified publishers and low-risk scopes.** Both are identity provider settings.

## QR Code Phishing

A QR code in an email is a link email security can't read, opened on the victim's phone. The FBI's January 2026 FLASH on Kimsuky describes the pattern: QR codes "force victims to pivot from their corporate endpoint to a mobile device, bypassing traditional email security controls," lead to mobile-optimized credential pages impersonating Microsoft 365, Okta or VPN portals, and end in session token theft that bypasses MFA ([FBI FLASH AC-000001-MW](https://www.ic3.gov/CSA/2026/260108.pdf)). Codes also arrive on parking meters, posters and packages.

The defense is the usual one: phishing-resistant MFA so a harvested password and code are useless, and device trust so a token replayed from an unknown device fails. Add one simple rule: a QR code is never the way to sign in to work. If a message says to scan to log in, go to the site directly.

## Fake Candidates and Fake Employees

Hiring is now an attack surface. The FBI warns that North Korean IT workers obtain remote jobs under false identities, steal code and data, and extort employers, and have used "artificial intelligence and face-swapping technology during video job interviews" ([FBI PSA I-012325: North Korean IT Workers Conducting Data Extortion](https://www.ic3.gov/PSA/2025/PSA250123)). Its recommendations translate into hiring and onboarding rules:

- **Verify identity at every stage:** interview, offer, onboarding, and periodically after. Do as much as you can in person, or with a live video check against the ID document.
- **Watch for reused details** across applicants: the same phone number (often VoIP), email or resume text under different names.
- **Flag changes to address or payment details during onboarding,** especially a request to ship the laptop somewhere other than the address on the application.
- **Hold staffing firms and contractors to the same verification,** and audit them.
- **Least privilege from day one,** with monitoring for remote desktop tools, simultaneous sessions from different countries, and code copied to personal repositories.

## AI Changes the Tells, Not the Controls

The FBI's December 2024 PSA lists what generative AI does for fraud: text that has no "grammatical or spelling errors," cloned audio to "impersonate well-known, public figures or personal relations," and video "for real time video chats with alleged company executives" ([FBI PSA I-120324: Criminals Use Generative AI to Facilitate Financial Fraud](https://www.ic3.gov/PSA/2024/PSA241203)). The best-known case is in Hong Kong: police said in February 2024 that a finance employee at a multinational made 15 transfers totaling about HK$200 million after a video conference in which the "executives," including the CFO, were deepfakes built from public footage ([Hong Kong Free Press](https://hongkongfp.com/2024/02/05/multinational-loses-hk200-million-to-deepfake-video-conference-scam-hong-kong-police-say/)). The Secretary for Security's reply to the Legislative Council in June 2024 confirms the core of it: a fraudster impersonating the chief financial officer of the head office in the United Kingdom invited the employee to a group video conference that police believe was pre-recorded from "downloaded online public video clips," and the employee authorised transfers of about HK$200 million to five local bank accounts ([Hong Kong Government: LCQ9, Combating frauds involving deepfake](https://www.info.gov.hk/gia/general/202406/26/P2024062600192.htm)). The count of 15 transfers comes only from press reports of the police briefing, and the company, later named in the press as Arup, confirmed the case to reporters; I haven't found a statement on its own site. <!-- source-gap: social-engineering-hk-deepfake | secondary | Hong Kong deepfake video conference fraud: the count of 15 transfers and the company's identity | closes with: a Hong Kong Police Force press release or a statement published by the company | checked: 2026-12-14 -->

So a recognized voice, a face on video and a well-written email are no longer verification. What works doesn't depend on the attacker's skill at imitation:

- **Never trust the channel the request arrived on.** Verify a call by calling back a known number, an email by phone, a video request in the system of record. An attacker who controls one channel rarely controls two.
- **Verification codes for high-risk requests:** a pre-agreed phrase or a code from an authenticated app that the executive reads out. The FBI suggests the same for families: "Create a secret word or phrase."
- **Two-person approval for money movement and access grants,** enforced by the system, so one convinced employee can't complete the action alone.
- **Make refusal cheap.** An executive's urgent request delayed by a callback is the process working, and leadership says so in writing.

This is the out-of-band verification that stopped wire fraud before AI. Now it's the only thing that works, so it must be universal, not reserved for requests that "seem off."

## Checklist

- **Phishing-resistant MFA:** passkeys for all staff; hardware security keys, not synced passkeys, for administrators, finance, production access and anyone who can reset access.
- **No SMS or voice factors** for administrators; phone numbers removed as staff recovery options; carrier SIM locks on company and executive numbers.
- **Number matching on** wherever push MFA remains.
- **Help desk resets** never completed on an inbound call; callback to the number on file, ID verification, second approver for privileged accounts, and an alert on every factor change.
- **Payment detail changes** verified out of band through a contact already on file, with a hold on the first payment after a change.
- **Two-person approval** for money movement above a threshold, with no exceptions for urgency or rank.
- **Inbox forwarding rule alerts** and DMARC enforcement on your domains.
- **User OAuth consent** restricted to verified publishers and low-risk scopes; existing grants reviewed.
- **Device code flow blocked** except for a named group.
- **Identity verified at each hiring stage,** with staffing firms held to the same standard.
- **A verification code or callback rule** for any voice or video request to move money, change access or share data.
- **One easy way to report** a suspicious message or call, and no punishment for reporting a click.

## References

**Reference**

- [CISA: Implementing Phishing-Resistant MFA](https://www.cisa.gov/sites/default/files/publications/fact-sheet-implementing-phishing-resistant-mfa-508c.pdf), FIDO/WebAuthn and PKI as the gold standard; phishing, push bombing, SS7 and SIM swap
- [CISA: AA23-320A, Scattered Spider](https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-320a), help desk social engineering, MFA fatigue, SIM swapping and mitigations (revised July 2025)
- [FCC: Protecting Consumers from SIM-Swap and Port-Out Fraud (88 FR 85794)](https://www.govinfo.gov/content/pkg/FR-2023-12-08/html/2023-26338.htm), carrier authentication, notification and account locks
- [Microsoft Learn: Configure how users consent to applications](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent), verified publishers, low-impact permissions and admin consent workflow

**Advisories and data**

- [FBI IC3: 2025 Internet Crime Report](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf), BEC complaint count, losses against 2024, and definition
- [FBI PSA I-120324: Criminals Use Generative AI to Facilitate Financial Fraud](https://www.ic3.gov/PSA/2024/PSA241203), AI-written text, voice cloning, deepfake video calls and secret words
- [FBI PSA I-012325: North Korean IT Workers Conducting Data Extortion](https://www.ic3.gov/PSA/2025/PSA250123), fake remote hires, face-swapping in interviews and hiring recommendations
- [FBI FLASH AC-000001-MW: Kimsuky QR code spearphishing](https://www.ic3.gov/CSA/2026/260108.pdf), quishing moving victims to mobile devices and token theft

**In practice**

- [Microsoft: Storm-2372 conducts device code phishing campaign](https://www.microsoft.com/en-us/security/blog/2025/02/13/storm-2372-conducts-device-code-phishing-campaign/), how device-code phishing works and blocking the flow
- [Hong Kong Free Press: Multinational loses HK$200 million to deepfake video conference scam](https://hongkongfp.com/2024/02/05/multinational-loses-hk200-million-to-deepfake-video-conference-scam-hong-kong-police-say/), press report of the police briefing
- [Hong Kong Government: LCQ9, Combating frauds involving deepfake (June 26, 2024)](https://www.info.gov.hk/gia/general/202406/26/P2024062600192.htm), the Secretary for Security's account of the HK$200 million case: the impersonated UK chief financial officer, the pre-recorded video conference and the five local bank accounts
