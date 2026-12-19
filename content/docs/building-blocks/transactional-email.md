+++
title = "Transactional Email"
description = "Getting receipts, resets and alerts to the inbox: separate streams, queued sends, bounce and complaint webhooks, templates, warmup, testing and safe links."
category = "Building Blocks"
part = "Messaging"
order = 467
tags = ["architecture", "email", "deliverability", "notifications", "security"]
+++

Transactional email is mail a person is waiting for: a password reset, a receipt, a sign-in code, a security alert. It's one API call until the reset lands in spam, marketing complaints take the receipts down, a retried job sends an invoice three times, or a mail scanner follows the magic sign-in link before the person does.

This page is the sending side. Consent, the outbound gate and the message log are in [Notifications & Consent](/docs/building-blocks/notifications); SPF, DKIM, DMARC and DNS in [DNS, Domains & Email](/docs/security/dns-and-email#email-authentication); the law in [Email: CAN-SPAM](/docs/compliance/consumer-contact#email-can-spam); provider internals in [Email Sending Platforms](/books/hosting-and-cloud/email-sending-platforms).

My default: transactional mail goes from its own subdomain and provider stream, sent by a background job with an idempotency key, from an address that accepts replies; bounces and complaints arrive by signed webhook and feed a suppression list the application owns; every template has HTML and plain-text parts; and no link in an email does anything on a `GET`.

## Transactional Is a Separate Stream

Mailbox providers judge mail by the reputation of the sending domain and IP, so a newsletter that draws complaints hurts the password resets. Separate:

- **Its own subdomain.** `mail.example.com` for transactional, `news.example.com` for marketing, each with its own DKIM selector and return path ([Email: Authentication and Streams](/docs/building-blocks/notifications#email-authentication-and-streams)).
- **Its own IPs or provider stream.** Yahoo says not to send bulk or marketing mail from the IPs used for transactional mail or alerts, and to segregate mail by IP or DKIM domain by function ([Yahoo: Sender best practices](https://senders.yahooinc.com/best-practices/)). Providers model this directly: Postmark's message streams, SES configuration sets and dedicated IP pools, Mailgun's IP pools. On low volume, a provider's shared transactional pool usually beats a cold dedicated IP (see [Warming a New Domain or IP](#warming-a-new-domain-or-ip)).
- **Its own suppression scope.** A newsletter unsubscribe must never stop a password reset. A hard bounce is different: an address that doesn't exist doesn't exist for either stream.
- **Purpose is fixed per template.** A receipt with a promotional block isn't purely transactional; the legal question is in [Email: CAN-SPAM](/docs/compliance/consumer-contact#email-can-spam), and mailbox providers treat it as marketing-shaped either way. I keep promotions out of transactional templates.

**Replies go somewhere.** Microsoft's 2025 high-volume sender requirements recommend a From or Reply-To that is valid, reflects the true sending domain and can receive replies ([Microsoft Defender for Office 365 blog](https://techcommunity.microsoft.com/blog/microsoftdefenderforoffice365blog/strengthening-email-ecosystem-outlook%E2%80%99s-new-requirements-for-high%E2%80%90volume-senders/4399730)). A bouncing `noreply@` loses the customer who replies to a receipt with a question. Route replies to support or an inbound parser that attaches them to the right record.

## Picking a Provider

Developer-facing providers (Amazon SES, Postmark, SendGrid, Mailgun, Resend and others) all offer API and SMTP, DKIM signing, bounce and complaint handling, a suppression list and webhooks. They differ in price, stream separation, onboarding review and reputation work; the comparison, pricing and warmup schedules are in [Email Sending Platforms](/books/hosting-and-cloud/email-sending-platforms). What I check:

- **Stream separation** real at the IP and suppression level, not only a label.
- **Signed event webhooks** for delivered, bounced (hard and soft distinguished), complained and suppressed.
- **A test mode or simulator** that produces bounces and complaints without hurting your reputation.
- **Data residency and retention** of content and events, since transactional email often carries personal data ([Vendor Security](/docs/security/vendor-security)).
- **An exit.** Templates you own, events you store, and a sending interface narrow enough that switching is a configuration change. Failover across two providers suits mail the product can't work without, at the cost of two sets of DKIM keys, two suppression feeds to merge and two warm reputations.

## What Mailbox Providers Require

Gmail announced in October 2023 that by February 2024 bulk senders (more than 5,000 messages to Gmail addresses in one day) must authenticate, offer one-click unsubscribe for commercial email and process unsubscribes within two days ([Google: New Gmail protections](https://blog.google/products/gmail/gmail-security-authentication-spam-protection/)). Yahoo enforced matching standards from February 2024: spam rate below 0.3%, one-click unsubscribe (with the RFC 8058 POST method "highly recommended") for marketing and subscribed messages, and unsubscribes honored within two days ([Yahoo: Sender best practices](https://senders.yahooinc.com/best-practices/)).

Microsoft followed for Outlook.com's consumer domains (outlook.com, hotmail.com, live.com): domains sending over 5,000 messages a day must pass SPF and DKIM and publish DMARC at least `p=none`, aligned with SPF or DKIM. In an April 29, 2025 update to its April 2, 2025 announcement, Microsoft said non-compliant mail would be rejected with `550; 5.7.515 Access denied` from May 5, 2025 ([Microsoft Defender for Office 365 blog](https://techcommunity.microsoft.com/blog/microsoftdefenderforoffice365blog/strengthening-email-ecosystem-outlook%E2%80%99s-new-requirements-for-high%E2%80%90volume-senders/4399730)).

For transactional mail:

- **The thresholds count the domain, not the stream.** 6,000 receipts a day makes you a Gmail bulk sender, newsletter or not. Meet the requirements from day one; they're cheap.
- **One-click unsubscribe is for marketing and subscribed mail.** Resets and receipts don't need `List-Unsubscribe`. Digests, product updates and weekly summaries are subscribed mail and do ([Email: Authentication and Streams](/docs/building-blocks/notifications#email-authentication-and-streams)).
- **Watch the rates where providers publish them.** Gmail doesn't send complaint data to SES, so a Gmail user's spam button doesn't put the address on your SES suppression list ([Amazon SES: Account-level suppression list](https://docs.aws.amazon.com/ses/latest/dg/sending-email-suppression-list.html)). Google Postmaster Tools and Microsoft's SNDS show the receiving side's view; register the transactional domain in both and alert on them.

Full requirement tables, the DMARC rollout to `reject` and how enforcement ramped are in [What Gmail and Yahoo Require](/docs/security/dns-and-email#what-gmail-and-yahoo-require) and the Hosting & Cloud volume's [Inbox Rules](/books/hosting-and-cloud/inbox-rules).

## Send Through a Queue

Sending inside the request ties the click to a third party's latency and uptime, and loses the email if the process dies between commit and send. Instead:

1. **Enqueue in the same transaction** as the change that causes the email, through an outbox or a Postgres-backed queue ([Enqueue Transactionally](/docs/architecture/background-jobs#enqueue-transactionally)). The order and the receipt job commit together or not at all.
2. **Give the job an idempotency key** from the subject and occurrence (`order 0193b1c4-…, receipt`), under a unique constraint, so a redelivered job doesn't send a second receipt ([Event-Triggered, Re-Checked at Send Time](/docs/building-blocks/notifications#event-triggered-re-checked-at-send-time)). If the provider's send API accepts an idempotency key, pass the same one; if not, store the provider's message ID before acknowledging the job, so the duplicate window is a crash between two lines, not a retry policy ([Idempotency Beyond the API](/docs/requests/idempotency#idempotency-beyond-the-api)).
3. **Retry only what's transient** (timeouts, 429s, provider 5xx) with backoff and jitter, cap attempts, and park the rest in a dead-letter queue someone owns ([Retries and Dead Letters](/docs/architecture/background-jobs#retries-and-dead-letters)). A 4xx validation error, like a malformed address, fails the same way every time.
4. **Go through the outbound gate.** Even transactional mail checks the suppression list before it reaches the provider ([One Outbound Gate](/docs/building-blocks/notifications#one-outbound-gate)).

Some retries aren't yours. A provider's 202 means accepted, not delivered: the provider retries mailbox deferrals (SMTP 4yz), and SES retries a soft bounce for a period and notifies you only when it gives up ([Amazon SES: Notification contents](https://docs.aws.amazon.com/ses/latest/dg/notification-contents.html)). Resending on a soft-bounce event duplicates that work and, eventually, the email.

A sign-in code four minutes late is a failed sign-in. Put codes, resets and security alerts on their own queue or priority so a 40,000-recipient digest doesn't block them.

## Bounces and Complaints

Feedback arrives as webhook events (SES publishes to Amazon SNS), with different names per provider: SES's `Permanent` and `Transient` bounce types, Postmark's `HardBounce` with `Inactive` and `CanActivate` flags, Mailgun's `permanent_fail` and `temporary_fail`, Resend's `email.bounced` and `email.delivery_delayed`, SendGrid's `bounce`, `deferred` and `spamreport`. Translate them at the edge into your own vocabulary:

| Outcome | What it means | What the application does |
| --- | --- | --- |
| **Delivered** | The receiving server accepted it | Record it; not proof the person saw it |
| **Hard bounce** | The address doesn't exist or will never accept mail | Suppress the address for every stream |
| **Soft bounce** | Mailbox full, message too large, a temporary refusal | Record it; suppress after repeated soft bounces over a window |
| **Complaint** | The recipient marked it as spam | Suppress the stream it came from; for marketing, append a revoke to the consent ledger |
| **Block** | The receiver refused the sender (authentication, reputation, policy), not the recipient | Don't suppress; alert, because the fault is yours |

Most handlers get the block row wrong: a `5.7.515` authentication rejection is a 5yz code, and treating it as a hard bounce suppresses good addresses for your own misconfiguration ([Bounces, Blocks and Suppression](/books/hosting-and-cloud/email-sending-platforms#bounces-blocks-and-suppression)).

```go tab="Go"
type Kind int

const (
	Delivered Kind = iota
	HardBounce
	SoftBounce // a temporary failure; the provider retries it
	Complaint
	Blocked // the receiver refused the sender, not the address
)

type Event struct {
	ID      string // the provider's event ID: webhooks are retried, dedupe on it
	Address string
	Stream  string // "transactional" or "marketing"
	Kind    Kind
}

type Action struct {
	SuppressAddress bool   // every stream: the address can't receive mail
	SuppressStream  string // this stream only: the person doesn't want it
	CountSoftBounce bool   // suppress after repeated soft bounces
	AlertSender     bool   // fix authentication or reputation, not the list
}

func Decide(e Event) Action {
	switch e.Kind {
	case HardBounce:
		return Action{SuppressAddress: true}
	case SoftBounce:
		return Action{CountSoftBounce: true}
	case Complaint:
		return Action{SuppressStream: e.Stream}
	case Blocked:
		return Action{AlertSender: true}
	default:
		return Action{} // record only
	}
}
```

```rust tab="Rust"
enum Kind {
    Delivered,
    HardBounce,
    SoftBounce, // a temporary failure; the provider retries it
    Complaint,
    Blocked, // the receiver refused the sender, not the address
}

struct Event {
    id: String, // the provider's event ID: webhooks are retried, dedupe on it
    address: String,
    stream: String, // "transactional" or "marketing"
    kind: Kind,
}

enum Action {
    Record,
    SuppressAddress,        // every stream: the address can't receive mail
    SuppressStream(String), // this stream only: the person doesn't want it
    CountSoftBounce,        // suppress after repeated soft bounces
    AlertSender,            // fix authentication or reputation, not the list
}

fn decide(e: &Event) -> Action {
    match e.kind {
        Kind::Delivered => Action::Record,
        Kind::HardBounce => Action::SuppressAddress,
        Kind::SoftBounce => Action::CountSoftBounce,
        Kind::Complaint => Action::SuppressStream(e.stream.clone()),
        Kind::Blocked => Action::AlertSender,
    }
}
```

Around that function:

- **Verify, then dedupe.** Check the webhook signature before parsing ([Verifying](/docs/api-design/webhooks#verifying)), then insert the provider's event ID under a unique constraint. Providers retry: Postmark retries on any non-2xx response or timeout and suggests deduplicating on `X-PM-Webhook-Trace-Id` ([Postmark: Bounce webhook](https://postmarkapp.com/developer/webhooks/bounce-webhook)); Resend keeps the same `svix-id` header across retries ([Resend: Event types](https://resend.com/docs/dashboard/webhooks/event-types)). Acknowledge fast and do the work in a job.
- **Expect any order and batching.** SES may send one notification for several recipients or one per recipient, doesn't guarantee order, can report a delivery and later a bounce for the same message, and adds fields without notice ([Amazon SES: Notification contents](https://docs.aws.amazon.com/ses/latest/dg/notification-contents.html)). Parse leniently and make each action idempotent.
- **Your suppression list is the system of record.** The provider's list is a backstop; yours survives a provider switch and the gate checks it before every send. SES's account-level list keeps addresses until you remove them and adds only hard bounces from bounce events ([Amazon SES: Account-level suppression list](https://docs.aws.amazon.com/ses/latest/dg/sending-email-suppression-list.html)); mirror it into yours. [Providers and Their Errors](/docs/building-blocks/notifications#providers-and-their-errors) applies the same rule across channels.
- **Let a person fix their own address.** Show a suppressed address on an active account in the product ("we couldn't deliver to this address") with a way to change or re-verify it, instead of resets that silently never arrive.
- **Watch the rates.** Alert on bounce and complaint rates per stream per day, alongside the provider's reputation dashboard. A sudden rise in hard bounces usually means a bad import or an abused signup form, not a deliverability problem ([Rate Limiting](/docs/requests/rate-limiting#auth-endpoints)).

## Templates

A template is product UI rendered in dozens of clients, most older than your design system.

- **Always send an HTML part and a plain-text part** as `multipart/alternative`, plainest first and richest last, since the receiver picks the last part it supports ([RFC 2046, section 5.1.4](https://www.rfc-editor.org/rfc/rfc2046#section-5.1.4)). Generate the text part from the same template data, not by stripping tags; the code, link and amount must be readable in it.
- **Use a tool that compiles to email HTML.** Email clients need nested tables and inline CSS. MJML is a markup language that produces it ([MJML](https://mjml.io/)); React Email builds templates as React components, and its `render` utility has a `plainText` option for the text part ([React Email: render](https://react.email/docs/utilities/render)). Templates are versioned code, reviewed, with fixture tests, as in [Templates Are Code](/docs/building-blocks/generated-documents#templates-are-code).
- **Plan for dark mode you don't control.** Some clients honor `prefers-color-scheme` in email; others invert colors themselves; support varies and changes ([Can I email: prefers-color-scheme](https://www.caniemail.com/features/css-at-media-prefers-color-scheme/)). Put the logo on a solid background matching the card, as light and dark images swapped by color scheme; a transparent logo's dark lettering vanishes when a client inverts the background but not the image. Avoid text in images, and preview both themes.
- **Accessible by default.** Set `lang` (and `dir` for right-to-left) on the root, use real headings and paragraphs, mark layout tables `role="presentation"`, give every meaningful image `alt` text and decorative ones `alt=""`, keep AA contrast in both themes, and write link text that says where it goes. The [WCAG 2.2 AA baseline](/docs/frontend/accessibility#the-baseline-wcag-2-2-aa) applies; someone may hear an email rather than see it.
- **The important thing first.** The code, the amount, the action. Preview text (the lines most clients show beside the subject) should carry it too; a reset whose preview says "View this email in your browser" wastes the one line everyone reads.
- **Localize from the recipient.** Locale, time zone and currency come from the recipient, with a fallback chain; dates and amounts go through `Intl`-style formatting ([Templates and Localization](/docs/building-blocks/notifications#templates-and-localization), [Internationalization](/docs/frontend/internationalization)). Subject lines are translated strings too, and they expand.
- **Store what was sent.** Template version and variables go in the message log, so "what did we send them?" has an answer ([The Message Log](/docs/building-blocks/notifications#the-message-log)). Attachments that must be kept, like an invoice PDF, are generated documents with their own storage ([Delivery](/docs/building-blocks/generated-documents#delivery)); a link to an access-checked download usually beats an attachment.

## Opens Are Not a Signal

Open tracking counts fetches of a unique remote image. Apple's Mail Privacy Protection broke that: it downloads remote content in the background by default, regardless of whether the person engages with the email, through two relays that hide the person's IP address ([Apple: Mail Privacy Protection & Privacy](https://www.apple.com/legal/privacy/data/en/mail-privacy-protection/)). With the feature on, every message to an Apple Mail user "opens" on arrival. Providers flag some of these (SendGrid's `sg_machine_open` for MPP opens, per [SendGrid: Event webhook reference](https://www.twilio.com/docs/sendgrid/for-developers/tracking-events/event)), but the count stays inflated in ways you can't fully correct.

Clicks are noisy too: Microsoft's Safe Links scans URLs before delivery and detonates links without a valid reputation in the background ([Microsoft Learn: Safe Links](https://learn.microsoft.com/en-us/defender-office-365/safe-links-about)).

I turn open tracking off for transactional mail: it adds a tracking image to mail the person asked for and measures nothing. Measure the outcome (reset completed, code entered, invoice paid) and time from send to action. Click tracking rewrites links through the provider's tracking domain; put it on your own subdomain with TLS, or turn it off for security-sensitive templates so the hovered link is the one they get.

## Warming a New Domain or IP

Mailbox providers trust history. Amazon's guidance for a new dedicated IP: providers are less likely to accept mail from an address with little or no history, reputation takes around two weeks with some providers and up to six with others, send to your most active users first, and slow down if you see blocking or throttling ([Amazon SES: Warming up dedicated IP addresses](https://docs.aws.amazon.com/ses/latest/dg/dedicated-ip-warming.html)). SES warms standard dedicated IPs automatically over 45 days by mixing them with its shared pool; other providers run their own schedules ([Warmup](/books/hosting-and-cloud/email-sending-platforms#warmup)).

What I do:

- **Start on the provider's shared pool.** A dedicated IP helps only once volume keeps it warm; Amazon recommends around 1,000 emails a day to each mailbox provider per dedicated IP after warmup. Below that, a well-policed shared transactional pool has the better reputation.
- **Treat a new sending subdomain the same way.** Move transactional mail to `mail.example.com` before launch, not on launch day, and ramp deliberately; transactional mail is the best warmup traffic, because people expect and open it.
- **Never move a big send and new infrastructure at once.** A provider migration, new IP and marketing blast in one week puts the sign-in flow in spam.
- **Keep it warm.** A domain or IP quiet for months loses its history.

## Testing

- **Locally, catch everything.** Point SMTP at a local catcher such as Mailpit, which captures mail, shows it in a web UI, exposes an API for tests and runs HTML, link and spam checks ([Mailpit](https://mailpit.axllent.org/)). End-to-end tests read the reset link from the captured message instead of mocking it ([Third-Party Sandboxes](/docs/quality/test-data#third-party-sandboxes)). Only production holds provider credentials that reach real inboxes.
- **Exercise failure paths with the provider's simulator.** SES's mailbox simulator has addresses for delivery, a hard bounce, an out-of-office reply, a complaint and a suppressed recipient; sends to it don't count against your quota or bounce and complaint rates, though they're billed ([Amazon SES: Mailbox simulator](https://docs.aws.amazon.com/ses/latest/dg/send-an-email-from-console.html)). That's how to test the webhook handler above against real payloads.
- **Preview in real clients.** Preview across the major clients and both color schemes in review. Visual fixture tests catch regressions in your HTML; previews catch the client that ignores it.
- **Keep a seed list.** Real mailboxes you own at Gmail, Outlook.com, Yahoo, iCloud and a business mail service get every template on every release and show where mail lands (inbox, spam, promotions) and how it looks. Check them after any DNS, provider or template change.
- **Check headers, not only looks.** DKIM pass, SPF and DMARC alignment, `List-Unsubscribe` where required, the right stream and return path: the mailbox's "show original" view shows the authentication results.

## Links in Email

An email sits in an inbox for years and gets forwarded, scanned and previewed. Write links for that.

- **No secrets in URLs beyond a single-use token.** No session tokens, API keys, email addresses or account IDs in query strings. A reset or sign-in link carries one random, single-use, expiring token, stored hashed, built from a configured base URL rather than the request's Host header, over HTTPS, with `Referrer-Policy: no-referrer` on the page it opens ([OWASP: Forgot Password Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html)). Recovery flows are in [Recovery Is the Real Login](/docs/security/authentication#recovery-is-the-real-login).
- **Short expiry for anything that grants access.** Minutes for sign-in links and codes, a short window for resets; an invitation that outlives its purpose gets reissued, not extended. Expired links land on a page that offers a new one.
- **A `GET` never consumes anything.** Mail scanners, chat previews and browser prefetchers all fetch links, so a magic link that acts on `GET` (sign in, confirm, unsubscribe, download) is spent by a robot before the person clicks. The link opens a page; a button on it `POST`s. The same rule for chat unfurlers is in [Private Content](/docs/frontend/link-previews#private-content), and RFC 8058's one-click unsubscribe is a POST for the same reason ([RFC 8058](https://www.rfc-editor.org/rfc/rfc8058)).
- **Bind sensitive links to the person.** A sign-in link opened on a different device than the one that requested it deserves a confirmation step; a forwarded invitation should require signing in as the invited address.
- **Don't put what the lock screen shouldn't show in the subject.** Subjects and preview text appear in notifications. "Your sign-in code" is fine; the code itself in the subject trades convenience for visibility to anyone holding the phone.
- **Teach one domain.** Every link in transactional mail points at your domain or a subdomain. Phishing training tells people to check the domain; routing them through a third-party tracking domain teaches them not to. Short links follow the same rule ([Short Links](/docs/building-blocks/short-links)).

## BIMI, Optionally

BIMI shows your logo next to authenticated mail in supporting clients once DMARC is at enforcement and you hold a mark certificate. It rewards finishing [the DMARC rollout](/docs/security/dns-and-email#rolling-dmarc-out-to-reject); it isn't a deliverability control, and nothing here depends on it. Requirements are in [BIMI, Briefly](/docs/security/dns-and-email#bimi-briefly).

## Checklist

- **Transactional on its own subdomain, IPs or provider stream, and suppression scope,** separate from marketing.
- **A From or Reply-To that accepts replies,** routed to support or an inbound parser.
- **Bulk-sender requirements met from day one:** SPF, DKIM, aligned DMARC, one-click unsubscribe on subscribed mail.
- **Postmaster Tools and SNDS registered** for the sending domain, with alerts.
- **Sent from a background job,** enqueued transactionally, with an idempotency key and retries only for transient errors.
- **Codes and resets on a priority queue,** ahead of bulk sends.
- **Signed, deduplicated bounce and complaint webhooks** mapped to delivered, hard, soft, complaint and block.
- **Your own suppression list** checked before every send; blocks alert instead of suppressing.
- **HTML and plain-text parts** from versioned templates, accessible, checked in both color schemes, localized from the recipient.
- **Open tracking off** for transactional mail; success measured by the outcome.
- **New domains and IPs warmed** on real transactional traffic; shared pools until volume justifies dedicated IPs.
- **Mailpit locally, the provider simulator for failures, previews and a seed list** before templates ship.
- **Links carry only single-use, expiring tokens,** point at your own domain, and never act on `GET`.

## References

**Specifications**

- [RFC 8058: Signaling One-Click Functionality for List Email Headers](https://www.rfc-editor.org/rfc/rfc8058), the POST-based unsubscribe and why header URLs get fetched automatically
- [RFC 2046: MIME Part Two, section 5.1.4](https://www.rfc-editor.org/rfc/rfc2046#section-5.1.4), `multipart/alternative` ordering from plainest to richest

**Reference**

- [Google: New Gmail protections for a safer, less spammy inbox](https://blog.google/products/gmail/gmail-security-authentication-spam-protection/), October 2023: bulk-sender requirements by February 2024, more than 5,000 a day, one-click unsubscribe and two-day processing
- [Yahoo: Sender best practices](https://senders.yahooinc.com/best-practices/), February 2024 enforcement, spam rate below 0.3%, RFC 8058, two-day unsubscribes and separating mail by function
- [Microsoft Defender for Office 365 blog: Outlook's new requirements for high-volume senders](https://techcommunity.microsoft.com/blog/microsoftdefenderforoffice365blog/strengthening-email-ecosystem-outlook%E2%80%99s-new-requirements-for-high%E2%80%90volume-senders/4399730), April 2, 2025, updated April 29 and 30: Outlook.com consumer domains, over 5,000 a day, 550 5.7.515 from May 5, 2025, and reply-capable sender addresses
- [Apple: Mail Privacy Protection & Privacy](https://www.apple.com/legal/privacy/data/en/mail-privacy-protection/), background download of remote content regardless of engagement, through two relays
- [Amazon SES: Notification contents](https://docs.aws.amazon.com/ses/latest/dg/notification-contents.html), bounce types, soft-bounce retries, complaint data, batching and ordering
- [Amazon SES: Account-level suppression list](https://docs.aws.amazon.com/ses/latest/dg/sending-email-suppression-list.html), hard bounces only, addresses kept until removed, no Gmail complaint data
- [Amazon SES: Warming up dedicated IP addresses](https://docs.aws.amazon.com/ses/latest/dg/dedicated-ip-warming.html), two to six weeks, active recipients first, 45-day automatic warmup, 1,000 a day per provider after
- [Amazon SES: Mailbox simulator](https://docs.aws.amazon.com/ses/latest/dg/send-an-email-from-console.html), simulator addresses and their effect on quota, metrics and billing
- [Postmark: Bounce webhook](https://postmarkapp.com/developer/webhooks/bounce-webhook), bounce types, `Inactive` and `CanActivate`, retries and the dedupe header
- [Mailgun: Webhooks](https://documentation.mailgun.com/docs/mailgun/user-manual/webhooks/webhooks), `permanent_fail`, `temporary_fail` and `complained` events
- [Resend: Webhook event types](https://resend.com/docs/dashboard/webhooks/event-types), bounced, delayed, complained and suppressed events and the retry dedupe header
- [Twilio SendGrid: Event webhook reference](https://www.twilio.com/docs/sendgrid/for-developers/tracking-events/event), event types and the `sg_machine_open` flag for MPP opens
- [Microsoft Learn: Safe Links](https://learn.microsoft.com/en-us/defender-office-365/safe-links-about), pre-delivery URL scanning and background detonation
- [OWASP: Forgot Password Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html), single-use expiring tokens, trusted base URLs, HTTPS and `no-referrer`
- [Can I email: prefers-color-scheme](https://www.caniemail.com/features/css-at-media-prefers-color-scheme/), dark-mode media query support by client

**In practice**

- [MJML](https://mjml.io/), a responsive email markup language that produces table-based HTML
- [React Email: render](https://react.email/docs/utilities/render), rendering components to HTML and the `plainText` option
- [Mailpit](https://mailpit.axllent.org/), a local SMTP catcher with a web UI, API and HTML, link and spam checks
