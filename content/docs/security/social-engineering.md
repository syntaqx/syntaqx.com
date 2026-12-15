+++
title = "Social Engineering"
description = "Phishing, help desk resets, MFA fatigue, SIM swaps, payment fraud, fake hires and deepfakes: why training fails and which procedures and factors actually hold."
category = "Security"
order = 727
tags = ["security", "phishing", "social-engineering", "mfa", "fraud"]
+++

Many breaches don't start with an exploit. They start with a person being asked, politely or urgently, to do something they're allowed to do: sign in, approve a prompt, reset a password, update a vendor's bank details, install a tool. The attacker doesn't break the control; they borrow someone who can pass it. That makes social engineering a design problem more than a training problem. If one convincing phone call can move money or reset an administrator's factor, the process is the vulnerability, and no amount of awareness slides changes that.

AI made this cheaper, not different. Fluent, personalized messages cost nothing now, and a voice or a face on a video call is no longer proof of who's speaking. The defenses are the ones that worked before: factors that can't be phished, and procedures that verify through a channel the attacker doesn't control. What changed is that the old tells (bad grammar, a strange voice) are gone, so a policy that relied on people spotting them no longer works.

## Training Alone Fails

Awareness training has a place: people who know what a reset scam sounds like report more of them, and reports are how you find campaigns. But training asks every employee to win every time, against attackers who iterate. A phishing page that copies your sign-in screen pixel for pixel, sent from a lookalike domain at 4:55 on a Friday, will get someone. Plan for the click.

The structural fix is authentication that a fake page can't capture. CISA's guidance names FIDO/WebAuthn and PKI-based MFA as the phishing-resistant forms, calls them "the gold standard," and lists the attacks other factors fall to: relay phishing of codes, push bombing, SS7 interception and SIM swaps ([CISA: Implementing Phishing-Resistant MFA](https://www.cisa.gov/sites/default/files/publications/fact-sheet-implementing-phishing-resistant-mfa-508c.pdf)). A passkey is bound to your domain, so a perfect copy of your login page on another domain gets nothing. [Authentication](/docs/security/authentication#passkeys-first) covers how passkeys work and the factor ranking; for staff, the rule is simpler.

My default: **passkeys for every staff account, and hardware security keys (not synced passkeys) for administrators and anyone who can move money, reset other people's access, or reach production** ([Devices & Endpoints](/docs/security/devices#phishing-resistant-mfa)). Then make the remaining phishing harmless: SSO in front of every tool so there's one credential to protect ([SSO & Federation](/docs/security/sso-and-federation)), and devices that are part of the identity so a stolen session from an unmanaged machine doesn't work ([Devices & Endpoints](/docs/security/devices), [Zero Trust & Segmentation](/docs/security/zero-trust)).

Phishing simulations are fine for measuring how quickly people report, not for shaming who clicked. A program that punishes clicks teaches people to hide them, and an unreported click is the expensive one.

## The Help Desk Is the Target

When the factor can't be phished, attackers phish the person who can replace it. CISA's advisory on Scattered Spider (AA23-320A, revised July 2025) describes the group posing as IT or help desk staff by phone and SMS to collect credentials, and calling help desks to "convince IT help desk personnel to reset passwords and/or transfer MFA tokens" ([CISA: AA23-320A](https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-320a)). The 2025 update adds the reverse: callers posing as employees to get resets and move MFA to devices they control. The caller has done the research: name, manager, employee ID, the last four of something. Knowledge isn't identity anymore.

Rules for anyone who can reset a password, enroll a factor or unlock an account:

- **No reset on an inbound call alone.** The caller's claim starts a process; it never completes one. Verify by calling back a number already on file in the HR or identity system, never one the caller provides.
- **Verify with something the attacker can't research.** A video call where the person shows a government ID against the photo on file, a code pushed to an already-enrolled device, or the employee's manager confirming through their own authenticated channel. Knowledge questions (birthday, employee number, manager's name) are public or phishable.
- **Factor changes for privileged accounts need a second person.** Resetting an administrator's MFA is a two-person action with a waiting period and a notification to the account's existing channels, so the real owner can stop it. Self-service recovery for staff follows the same [recovery rules](/docs/security/authentication#recovery-is-the-real-login) as customers.
- **Log and alert on every reset.** A factor change followed by a sign-in from a new device and location within the hour is the pattern; alert on it ([Security Logging & Detection](/docs/security/detection)).
- **Give the help desk permission to say no.** The attacker's best tool is urgency and rank ("I'm the CFO, I'm about to board"). A written rule that executives get the same verification, backed by leadership, is what lets a junior agent hold the line.

The same applies to your own customers' accounts: a support agent who can change a customer's email or phone is a recovery path, and [Support Access](/docs/security/support-access) keeps sign-in factors off limits to delegated sessions for that reason.

## MFA Fatigue and SIM Swaps

Two attacks get around weaker second factors without a fake page.

**Push bombing** (MFA fatigue): the attacker has the password and triggers prompt after prompt until the user taps Approve to make it stop. CISA lists it among the threats to MFA and AA23-320A describes Scattered Spider doing exactly this. Plain approve/deny push is the weak form. **Number matching**, where the user types a number shown on the sign-in screen into the app, defeats blind approval; most identity providers support it and it should be on. It's still phishable by a relay page, so it's the floor, not the goal.

**SIM swapping**: the attacker convinces a carrier to move the victim's number to a SIM they hold, and every SMS code and voice call follows. AA23-320A lists it too. The FCC's 2023 order requires US wireless carriers to use "secure methods of authenticating customers prior to performing SIM changes and number ports," to notify customers immediately of SIM change requests, and to offer a free account lock against SIM changes ([FCC: Protecting Consumers from SIM-Swap and Port-Out Fraud](https://www.govinfo.gov/content/pkg/FR-2023-12-08/html/2023-26338.htm)). That raises the bar at the carrier; it doesn't make SMS a strong factor.

- **No SMS or voice factors for administrators,** and none as a recovery path for any staff account.
- **Turn on the carrier's SIM lock or port-out PIN** for company phones and for the personal numbers of executives and administrators, whose names and numbers are easiest to find.
- **Remove phone numbers as a recovery option** on staff accounts in your identity provider, email and code host once a stronger factor is enrolled.

## Business Email Compromise and Payment Fraud

Business email compromise is one of the costliest frauds the FBI tracks. The FBI's IC3 recorded 24,768 BEC complaints in 2025 with reported losses of $3,046,598,558, up from $2,770,151,146 in 2024 and second only to investment fraud among cyber-enabled fraud losses ([FBI IC3: 2025 Internet Crime Report](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf)). IC3 defines it as scams against businesses that regularly make wire transfers, carried out by compromising email, phone numbers or virtual meeting tools.

The common forms:

- **Vendor bank detail changes.** An email, often from the vendor's real but compromised mailbox, says the bank account has changed and asks that the next invoice go to the new one. Nothing about the message is wrong except the account number.
- **Executive impersonation.** "The CEO" needs an urgent, confidential wire for an acquisition, or gift cards for a client, and can't talk right now.
- **Payroll diversion.** "An employee" asks HR to change their direct deposit.
- **Real estate and closing fraud,** where the wiring instructions for a down payment are swapped.

Every one of these is a change to where money goes, requested through a channel the attacker can control. The control is procedural:

- **Verify every change to payment details out of band.** Call the vendor at the number in your vendor master file or the original contract, never the number in the email requesting the change. The same for payroll changes: confirm through the employee's authenticated self-service or in person.
- **Hold the first payment after a change.** A changed bank account gets a delay and a second look before money moves, and the vendor's previous contact gets a notification. Risk teams use the same signal: "a payout to a bank account changed yesterday" ([Risk Scoring](/docs/building-blocks/risk-scoring)).
- **Two people approve money movement** above a threshold, and the approver sees the change history of the destination account, not just the amount.
- **No exceptions for urgency or rank.** Secrecy plus urgency is the signature of the fraud. A written rule that a CEO's wire request goes through the same verification as anyone's protects the person who'd otherwise have to refuse the CEO.
- **Lock down the email that payments depend on.** Phishing-resistant MFA on finance mailboxes, alerts on new inbox forwarding rules (a classic BEC persistence step), and [DMARC enforcement](/docs/security/dns-and-email) so nobody can send as your domain.

## Vendor and IT Impersonation

Attackers impersonate the companies you trust as readily as your executives: a "Microsoft support" call, a "payroll provider" email asking staff to re-verify their account, a "contractor" asking for remote access to finish a job. The rule is the same as for payments. Requests that change access, install software or reveal credentials are verified through a contact you already had, and legitimate vendors don't mind. Remote support tools are installed only from your own software catalog, never from a link in a message ([Devices & Endpoints](/docs/security/devices)). Vendor access that is legitimate goes through [Vendor Security Reviews](/docs/security/vendor-security) and [Infrastructure Access](/docs/security/infrastructure-access), not a screen share.

## Consent Phishing and Device-Code Phishing

Two techniques skip the password entirely and walk away with tokens, so phishing-resistant MFA alone doesn't stop them: the victim really does sign in, on the real page.

**OAuth consent phishing.** The attacker registers an application with an inviting name and sends a link to the real consent screen asking for mailbox or file access. The user clicks Accept, and the app holds a refresh token that survives a password change. Microsoft's guidance is to allow user consent "only for applications that have been published by a verified publisher," and its built-in low-impact policy limits users to permissions you classify as low risk, with an admin consent workflow for the rest ([Microsoft Learn: Configure user consent](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent)). Google Workspace and other identity providers have equivalent app access controls. Changing the setting doesn't revoke existing grants, so review those too ([Vendor Security Reviews](/docs/security/vendor-security) covers third-party grants as a standing risk).

**Device-code phishing.** The device authorization flow exists for TVs and CLIs that can't show a browser: the device shows a code, and you type it on a real sign-in page on another device. An attacker starts the flow, sends the victim the code with a pretext ("enter this to join the Teams meeting"), and receives the tokens when the victim signs in. Microsoft documented a campaign doing this in February 2025 and recommends "blocking device code flow wherever possible," allowing it through Conditional Access only where it's needed, and revoking refresh tokens when it's suspected ([Microsoft: Storm-2372 conducts device code phishing campaign](https://www.microsoft.com/en-us/security/blog/2025/02/13/storm-2372-conducts-device-code-phishing-campaign/)).

My default: **block the device code flow for everyone except a named group that needs it, and restrict user consent to verified publishers and low-risk scopes.** Both are a settings change in the identity provider.

## QR Code Phishing

A QR code in an email is a link that email security can't read and the victim opens on their phone. The FBI's January 2026 FLASH on Kimsuky describes the pattern: QR codes "force victims to pivot from their corporate endpoint to a mobile device, bypassing traditional email security controls," lead to mobile-optimized credential pages impersonating Microsoft 365, Okta or VPN portals, and end in session token theft that bypasses MFA ([FBI FLASH AC-000001-MW](https://www.ic3.gov/CSA/2026/260108.pdf)). Codes also arrive on parking meters, posters and packages.

The defense is the same as for any phishing: phishing-resistant MFA so a harvested password and code are useless, device trust so a token replayed from an unknown device fails, and a simple rule for people: a QR code is never the way to sign in to work. If a message says to scan a code to log in, go to the site directly instead.

## Fake Candidates and Fake Employees

Hiring is now an attack surface. The FBI warns that North Korean IT workers obtain remote jobs under false identities, steal code and data, and extort employers, and that they have used "artificial intelligence and face-swapping technology during video job interviews" ([FBI PSA I-012325: North Korean IT Workers Conducting Data Extortion](https://www.ic3.gov/PSA/2025/PSA250123)). The FBI's recommendations translate directly into hiring and onboarding rules:

- **Verify identity at every stage,** not just once: interview, offer, onboarding, and periodically after. Do as much of the process in person as you can, or with a live video check against the ID document.
- **Watch for reused details** across applicants: the same phone number (often VoIP), email or resume text under different names.
- **Flag changes to address or payment details during onboarding,** especially a request to ship the laptop somewhere other than the address on the application.
- **Hold staffing firms and contractors to the same verification,** and audit them.
- **Least privilege from day one,** with monitoring for remote desktop tools, multiple simultaneous sessions from different countries, and code copied to personal repositories.

## AI Changes the Tells, Not the Controls

The FBI's December 2024 PSA lists what generative AI does for fraud: text that has no "grammatical or spelling errors," cloned audio to "impersonate well-known, public figures or personal relations," and video "for real time video chats with alleged company executives" ([FBI PSA I-120324: Criminals Use Generative AI to Facilitate Financial Fraud](https://www.ic3.gov/PSA/2024/PSA241203)). The best-known case is in Hong Kong: police said in February 2024 that a finance employee at a multinational made 15 transfers totaling about HK$200 million after a video conference in which the "executives," including the CFO, were deepfakes built from public footage ([Hong Kong Free Press](https://hongkongfp.com/2024/02/05/multinational-loses-hk200-million-to-deepfake-video-conference-scam-hong-kong-police-say/)). The Secretary for Security's reply to the Legislative Council in June 2024 confirms the core of it: a fraudster impersonating the chief financial officer of the head office in the United Kingdom invited the employee to a group video conference that police believe was pre-recorded from "downloaded online public video clips," and the employee authorised transfers of about HK$200 million to five local bank accounts ([Hong Kong Government: LCQ9, Combating frauds involving deepfake](https://www.info.gov.hk/gia/general/202406/26/P2024062600192.htm)). The count of 15 transfers comes only from press reports of the police briefing, and the company, later named in the press as Arup, confirmed the case to reporters; I haven't found a statement on its own site. <!-- source-gap: social-engineering-hk-deepfake | secondary | Hong Kong deepfake video conference fraud: the count of 15 transfers and the company's identity | closes with: a Hong Kong Police Force press release or a statement published by the company | checked: 2026-12-14 -->

So "I recognized the voice" and "I saw them on video" are no longer verification. Neither is a well-written email. What still works doesn't depend on the attacker's skill at imitation:

- **Never trust the channel the request arrived on.** A request on a call is verified by calling back a known number; a request by email is verified by phone; a request on video is verified in the system of record. An attacker who controls one channel rarely controls two.
- **Verification codes for high-risk requests.** A pre-agreed phrase or a code generated in an authenticated app that the executive reads out. The FBI suggests the same for families: "Create a secret word or phrase."
- **Two-person approval for money movement and access grants,** enforced by the system, so a single convinced employee can't complete the action alone.
- **Make refusal cheap.** If an executive's urgent request is delayed by a callback, that's the process working, and leadership says so in writing.

None of this is new. It's the same out-of-band verification that stopped wire fraud before AI; the difference is that it's now the only thing that works, so it has to be universal rather than reserved for requests that "seem off."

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
- **A verification code or callback rule** for any request by voice or video to move money, change access or share data.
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
