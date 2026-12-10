+++
title = "DNS, Domains & Email"
description = "Keeping your domain yours: registrar security and locks, DNSSEC, CAA, dangling records, then SPF, DKIM and DMARC to reject, MTA-STS and parked domains."
category = "Security"
order = 716
tags = ["security", "dns", "domains", "email", "dmarc"]
+++

Whoever controls your DNS controls your website, your email and your certificates. They can point the web at their server, route your mail through theirs, and, because certificate authorities validate domain control through DNS, get a valid certificate for your name. In January 2019 CISA ordered federal agencies to act on exactly this: attackers had compromised the credentials of accounts that could change DNS records, altered A, MX and NS records to redirect web and mail traffic, and obtained valid certificates for the domains they'd taken ([CISA: Emergency Directive 19-01](https://www.cisa.gov/news-events/directives/ed-19-01-mitigate-dns-infrastructure-tampering)). None of it required breaking into a server.

This page is the defensive baseline for the names you own: the registrar account, the DNS zone and the email authentication records published in it. How registrars, registries and mailbox providers work on the inside is in the Hosting & Cloud volume ([Transfers & Locks](/books/hosting-and-cloud/transfers-and-locks), [Domain Lifecycle](/books/hosting-and-cloud/domain-lifecycle), [DNS Hosting & DNSSEC](/books/hosting-and-cloud/dns-hosting-and-dnssec), [Inbox Rules](/books/hosting-and-cloud/inbox-rules)); sending mail from an application is [Email: Authentication and Streams](/docs/building-blocks/notifications#email-authentication-and-streams).

My default: domains live on one organization-owned registrar account with security-key MFA, auto-renew and transfer lock; the production domain also gets registry lock; DNS is managed as code; every domain, sending or not, publishes SPF and a DMARC policy that ends at `p=reject`.

## The Registrar Account Is the Root

The registrar account can change the nameservers, which overrides every other control on this page. Treat it like the cloud root account ([Cloud Account Hardening](/docs/security/cloud-hardening)).

- **On an organization account, not a person's.** Domains bought on someone's personal card under their personal email leave with them, or lapse when the card expires. Move every domain the business depends on to one registrar account owned by the organization, with a role email address that a group receives.
- **Security-key MFA and few users.** CISA's directive required MFA "for all accounts" on systems that can change DNS records. Use security keys or passkeys where the registrar supports them, give named users their own logins (not a shared password), and remove people when they leave, the same day as everything else ([Infrastructure & Employee Access](/docs/security/infrastructure-access#joiners-movers-and-leavers)).
- **Auto-renew, a valid card and a long term.** An expired domain is an outage first and a takeover second: the site and mail stop, and after the grace and redemption periods the name can be registered by anyone, including someone who wants your password-reset emails. Renew important names for several years, keep auto-renew on with a card that has an owner, and put renewal dates in a calendar nobody can ignore. The timeline after expiry is in [Domain Lifecycle](/books/hosting-and-cloud/domain-lifecycle).
- **Watch for certificates you didn't ask for.** CISA's fourth required action was monitoring certificate transparency logs "for certificates issued that they did not request." A CT monitoring service is cheap and catches both a hijack and a forgotten team's shadow IT.

### Registrar Lock and Registry Lock

Two different locks, set by different parties:

| | Registrar lock | Registry lock |
| --- | --- | --- |
| EPP statuses | `clientTransferProhibited`, `clientUpdateProhibited`, `clientDeleteProhibited` | `serverTransferProhibited`, `serverUpdateProhibited`, `serverDeleteProhibited` |
| Set by | Your registrar | The registry that runs the TLD |
| Removed by | Anyone who controls your registrar account | The registry, after out-of-band verification |
| Protects against | Casual transfer theft | A compromised registrar account, or a compromised registrar |

ICANN defines client codes as "set by registrars" and server codes as "set by registries," with server codes taking "precedence over client codes" ([ICANN: EPP Status Codes](https://www.icann.org/resources/pages/epp-status-codes-2014-06-16-en)). For Verisign's .com and .net registry lock, unlocking requires an authorized person at the registrar to ask Verisign, which then calls back and asks for an individual security phrase ([Verisign: Registry Lock](https://www.verisign.com/resources/registrar-resources/registry-lock)). That phone call is the point: an attacker with your registrar password can't make it. Registrar lock on everything; registry lock on the domains whose loss would be an existential incident, accepting that every nameserver change now takes a phone call.

## The Zone

- **DNS as code.** Records live in a repository and are applied by the pipeline, with review, like any other [infrastructure](/docs/delivery/infrastructure-as-code). The provider console becomes read-only for people, and "who changed MX last Tuesday" has an answer.
- **Delegation hygiene.** Every NS record (at the registry for the apex, and in your zone for delegated subzones) points to a provider where you have a live, owned account with the zone configured. A delegation to a provider where the account lapsed, or where the zone was never created, is a *lame delegation*. Researchers named the resulting attack Sitting Ducks: on DNS providers that don't verify ownership, an attacker creates the zone in their own account and answers for your domain without touching your registrar. They estimated about a million exploitable domains and confirmed more than 30,000 hijacked since 2019 ([Eclypsium: Sitting Ducks](https://eclypsium.com/blog/ducks-now-sitting-dns-internet-infrastructure-insecurity/)). When you move DNS providers, delete the old delegations and keep the old account until nothing points at it.
- **A low TTL plan.** Know which records you'd need to change in an incident (the apex, `www`, MX) and keep their TTLs short enough that a fix takes minutes, not a day.

### DNSSEC

DNSSEC signs DNS records so a resolver can check they came from the zone owner and weren't changed in transit. RFC 4033 lists what it provides, "origin authentication and integrity," plus authenticated denial of existence, and what it doesn't: it "is not designed to provide confidentiality" and "provides no protection against denial of service attacks" ([RFC 4033](https://www.rfc-editor.org/rfc/rfc4033)). It also does nothing against the ED 19-01 attack: an attacker who controls your registrar or DNS provider account publishes records that are signed correctly.

My default: turn it on where the DNS provider signs and rolls keys automatically and the registrar takes the DS record by API, so a key rollover can't become a self-inflicted outage. A broken DNSSEC chain makes the domain unresolvable for every validating resolver, which is worse than the spoofing it prevents. Key management and provider differences are in [DNSSEC Operations](/books/hosting-and-cloud/dns-hosting-and-dnssec#dnssec-operations).

### CAA Records

A CAA record names the certificate authorities allowed to issue for your domain; a compliant CA must check it and must not issue otherwise ([RFC 8659](https://www.rfc-editor.org/rfc/rfc8659)). It narrows who an attacker with a validation trick can go to, and it stops a team from quietly buying certificates from a CA nobody approved. It doesn't stop an authorized CA from misissuing, and "Relying Parties MUST NOT use CAA records as part of certificate validation," so browsers ignore it. The CA side is [CAA: The Domain's Say](/books/hosting-and-cloud/web-pki#caa-the-domain-s-say).

```dns
example.com.  3600  IN  CAA  0 issue "letsencrypt.org"
example.com.  3600  IN  CAA  0 issue "pki.goog"
example.com.  3600  IN  CAA  0 issuewild ";"
example.com.  3600  IN  CAA  0 iodef "mailto:security@example.com"
```

Two CAs for non-wildcard names, no wildcard certificates at all, violation reports to the security inbox.

## Dangling Records and Subdomain Takeover

A record that points at a cloud resource you've deleted is a record that points at whoever creates that resource next. Microsoft's walkthrough is the canonical one: `greatapp.contoso.com` is a CNAME to `app-contogreat-dev-001.azurewebsites.net`; the app is deleted and the CNAME stays; an attacker creates an app with the same name in their own subscription and now serves content, receives cookies scoped to the parent domain, and can get a valid certificate for your subdomain ([Microsoft Learn: Prevent dangling DNS entries](https://learn.microsoft.com/en-us/azure/security/fundamentals/subdomain-takeover)). The same pattern applies to storage buckets, CDN endpoints, load balancer hostnames, SaaS custom domains and released IP addresses. MX records dangle too, and then the attacker receives your mail.

The fixes are process, not product:

- **Deprovision in order:** delete the DNS record first, then the resource. Microsoft suggests delete locks on resources with custom DNS entries as a reminder that the mapping has to go first.
- **Couple record and resource** where the platform allows: alias records that empty themselves when the target is deleted, and domain verification records (Azure's `asuid` TXT) that stop another tenant from claiming the name even if the resource name is free.
- **Inventory continuously.** Export every CNAME, A and MX, resolve each target, and check that it exists *and belongs to you*. Run it on a schedule; findings are incidents, because a takeover may already have happened.
- **Don't scope session cookies to the parent domain** unless every subdomain is as trusted as the app ([Authentication](/docs/security/authentication)).

## Email Authentication

Three records tell receiving mail servers how to judge mail claiming to be from your domain, and a fourth layer protects mail coming to you.

**SPF** lists the servers allowed to send with your domain in the envelope sender. Evaluation is capped at 10 DNS-querying terms, and exceeding it "MUST return permerror" ([RFC 7208, section 4.6.4](https://www.rfc-editor.org/rfc/rfc7208#section-4.6.4)), which is easy to hit with a few nested `include:`s from SaaS senders. End with `-all`.

**DKIM** signs each message with a key published under a selector. Gmail requires "a DKIM key of 1024 bits or longer" ([Google: Email sender guidelines](https://support.google.com/a/answer/81126)); I use 2048-bit keys, one selector per sending service so each can be rotated and revoked on its own.

**DMARC** ties them to the visible From address: a message passes if SPF or DKIM passes *and* that domain aligns with the From domain, and the policy tells receivers what to do with mail that fails. DMARC is now RFC 9989 (May 2026, Proposed Standard), which obsoletes RFC 7489 and the experimental PSD extension in RFC 9091, removes the `pct` tag in favor of a `t` (testing) flag, and moves aggregate and failure reporting to RFC 9990 and RFC 9991 ([RFC 9989](https://datatracker.ietf.org/doc/rfc9989/)). Receivers will read both generations for a while, so a record that sticks to `v`, `p`, `sp`, `rua` and the alignment tags works everywhere.

### Rolling DMARC Out to Reject

The order matters, because `p=reject` on a domain with an unaligned legitimate sender drops that sender's mail.

1. **Inventory senders.** Every system that sends as your domain: the mailbox provider, the transactional email service, marketing, support desk, billing, HR, the CRM. Each gets DKIM signing with your domain and, where it uses your envelope domain, a place in SPF.
2. **Monitor.** Publish `p=none` with aggregate reports to a mailbox or a report-processing service and read them for two to four weeks. Every unknown source is either a sender you forgot or someone spoofing you.
3. **Quarantine.** Move to `p=quarantine` once reports show only aligned, known sources. RFC 9989's `t=y` asks receivers not to apply the policy as published (they treat `quarantine` as `none` and `reject` as `quarantine`), which is the old `pct=0` trick; receivers still on RFC 7489 ignore the tag and apply the policy, so don't rely on it as a safety net.
4. **Reject.** Move to `p=reject` and keep reading the reports; a new SaaS tool someone signs up for will show up there before it shows up as a complaint.

The records, from start to finish:

```dns
; SPF: the mailbox provider and one transactional sender, nothing else
example.com.                  IN TXT "v=spf1 include:_spf.mailprovider.example include:spf.sender.example -all"

; DKIM: one selector per sending service
mp2026._domainkey.example.com. IN TXT "v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA..."

; DMARC, step 2: monitor
_dmarc.example.com.           IN TXT "v=DMARC1; p=none; rua=mailto:dmarc-reports@example.com"

; DMARC, step 3: quarantine, subdomains too
_dmarc.example.com.           IN TXT "v=DMARC1; p=quarantine; sp=quarantine; rua=mailto:dmarc-reports@example.com"

; DMARC, step 4: reject
_dmarc.example.com.           IN TXT "v=DMARC1; p=reject; sp=reject; rua=mailto:dmarc-reports@example.com"
```

Strict alignment (`adkim=s; aspf=s`) is worth it once every sender signs with the exact From domain; relaxed alignment (the default) lets `mail.example.com` align with `example.com`.

### What Gmail and Yahoo Require

Gmail and Yahoo make authentication a condition of delivery; Yahoo's page dates its enforcement from February 2024. Both require all senders to authenticate with SPF or DKIM, keep spam complaint rates below 0.3% and have valid forward and reverse DNS for sending IPs (Google also requires TLS for every sender), and both define bulk senders (Google: more than 5,000 messages a day to personal Gmail accounts) who must also:

- publish SPF *and* DKIM, and a DMARC record of at least `p=none`;
- align the From domain with the SPF or DKIM domain;
- support one-click unsubscribe on marketing and subscribed mail, which Yahoo requires to be honored "within 2 days".

Sources: [Google: Email sender guidelines](https://support.google.com/a/answer/81126) and [Yahoo: Sender best practices](https://senders.yahooinc.com/best-practices/). Google recommends staying under a 0.10% spam rate and treats 0.30% as the line not to reach. `p=none` satisfies them; it doesn't protect you. The requirements are a floor for deliverability, and reject is the policy that stops someone else sending as you. How the providers enforce, and Outlook.com's matching rules, are in [Inbox Rules](/books/hosting-and-cloud/inbox-rules).

### MTA-STS and TLS-RPT

SPF, DKIM and DMARC protect mail *from* your domain. MTA-STS protects mail *to* it: it declares that your MX hosts support TLS with publicly trusted certificates, so senders that honor it refuse to deliver over a downgraded or intercepted connection ([RFC 8461](https://www.rfc-editor.org/rfc/rfc8461)). TLS-RPT asks senders to report failures ([RFC 8460](https://www.rfc-editor.org/rfc/rfc8460)).

```dns
_mta-sts.example.com.   IN TXT "v=STSv1; id=20261210T000000"
_smtp._tls.example.com. IN TXT "v=TLSRPTv1; rua=mailto:tls-reports@example.com"
```

The policy itself is served over HTTPS at `https://mta-sts.example.com/.well-known/mta-sts.txt`:

```text
version: STSv1
mode: testing
mx: mx1.mailprovider.example
mx: mx2.mailprovider.example
max_age: 604800
```

Start in `testing`, read the TLS reports, then switch to `enforce`. Change the `id` in the TXT record whenever the policy changes, or senders keep their cached copy for up to `max_age` seconds.

### BIMI, Briefly

BIMI shows your logo next to authenticated mail in supporting clients. Gmail requires DMARC at `quarantine` or `reject` covering all mail, a Verified Mark Certificate or Common Mark Certificate, and an SVG Tiny PS logo ([Google Workspace: Set up BIMI](https://knowledge.workspace.google.com/admin/security/set-up-bimi)). It's a reward for reaching enforcement, not a security control; the details are in [Inbox Rules](/books/hosting-and-cloud/inbox-rules).

## Domains That Don't Send Mail

Every domain you own is a domain someone can spoof, including the parked ones, the old brand and the typo-protection registrations. A domain that never sends mail says so explicitly. The UK government's guidance publishes the full set ([GOV.UK: Protect domains that don't send email](https://www.gov.uk/guidance/protect-domains-that-dont-send-email)):

```dns
parked.example.        IN TXT "v=spf1 -all"
_dmarc.parked.example. IN TXT "v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s; rua=mailto:dmarc-reports@example.com"
*._domainkey.parked.example. IN TXT "v=DKIM1; p="
parked.example.        IN MX  0 .
```

A null SPF, a reject policy, an empty DKIM key for every selector and a null MX. Apply the same to subdomains that exist only for the web (`www`, `app`, `api`) if your DMARC `sp` doesn't already cover them, and use the `np` tag (non-existent subdomains, now part of RFC 9989) to cover names that don't exist at all.

## Lookalike Domains

DMARC stops mail claiming to be from `example.com`. It does nothing about `examp1e.com`, `example-billing.com` or `example.co`, which an attacker owns and authenticates perfectly. The defenses are partial:

- **Register the obvious ones** (common typos, your name on the TLDs your customers would believe) and park them as above.
- **Monitor new registrations and certificates** containing your name; CT logs show a lookalike the moment it gets a certificate.
- **Train for it,** because the last line is a person deciding whether to click ([Social Engineering](/docs/security/social-engineering)).
- **Take down** through the registrar's abuse contact when one is used against you; how registrars handle that is [DNS Abuse](/books/hosting-and-cloud/dns-abuse).

## Why AI Raises the Stakes

The FBI warned in December 2024 that "criminals use AI-generated text to appear believable to a reader in furtherance of social engineering," and use translation tools "to limit grammatical or spelling errors" ([FBI IC3: PSA241203](https://www.ic3.gov/PSA/2024/PSA241203)). The spelling mistake that used to give a phishing email away is gone, and a message can be tailored to each recipient at no extra cost. When the text can't be trusted to look wrong, the remaining signals are technical: whether the mail authenticated as your domain, and whether the domain is actually yours. DMARC at reject and lookalike monitoring are what keep your name from being the most convincing part of someone else's phishing campaign. Training, verification habits and payment controls are in [Social Engineering](/docs/security/social-engineering).

## Checklist

- **One organization-owned registrar account,** role email, named users with security-key MFA, removed on departure.
- **Auto-renew on,** multi-year terms for important names, renewal dates owned by someone.
- **Registrar lock everywhere,** registry lock on the domains you can't lose.
- **Certificate transparency monitoring** for your names and obvious lookalikes.
- **DNS as code,** reviewed and applied by the pipeline.
- **No lame or stale delegations;** old provider accounts kept until nothing points at them.
- **DNSSEC** where signing and DS updates are automated.
- **CAA** naming the CAs you use, with an `iodef` contact.
- **Dangling record inventory** on a schedule; DNS deleted before the resource.
- **SPF ending in `-all`** under 10 lookups; **DKIM** per sender, 2048-bit.
- **DMARC rolled to `p=reject`** with aggregate reports read, `sp` set.
- **Bulk sender requirements** met: alignment, one-click unsubscribe, complaint rate watched.
- **MTA-STS and TLS-RPT** in testing, then enforce.
- **Every non-sending domain** with null SPF, DMARC reject, empty DKIM and null MX.

## References

**Specifications**

- [RFC 4033: DNS Security Introduction and Requirements](https://www.rfc-editor.org/rfc/rfc4033), what DNSSEC provides and what it doesn't
- [RFC 8659: DNS Certification Authority Authorization (CAA)](https://www.rfc-editor.org/rfc/rfc8659), `issue`, `issuewild` and `iodef`, and the limits of CAA
- [RFC 7208: Sender Policy Framework](https://www.rfc-editor.org/rfc/rfc7208#section-4.6.4), the 10-lookup limit and `permerror`
- [RFC 9989: DMARC](https://datatracker.ietf.org/doc/rfc9989/), May 2026, obsoleting RFCs 7489 and 9091, the `t` tag replacing `pct`, `np` and `psd`
- [RFC 8461: SMTP MTA Strict Transport Security](https://www.rfc-editor.org/rfc/rfc8461), the TXT record, policy file, modes and `max_age`
- [RFC 8460: SMTP TLS Reporting](https://www.rfc-editor.org/rfc/rfc8460), the `_smtp._tls` record and report contents
- [ICANN: EPP Status Codes](https://www.icann.org/resources/pages/epp-status-codes-2014-06-16-en), client versus server prohibitions and who sets them

**Reference**

- [CISA: Emergency Directive 19-01](https://www.cisa.gov/news-events/directives/ed-19-01-mitigate-dns-infrastructure-tampering), DNS tampering through compromised accounts and the four required actions
- [Verisign: Registry Lock](https://www.verisign.com/resources/registrar-resources/registry-lock), server statuses and out-of-band unlock verification
- [Microsoft Learn: Prevent dangling DNS entries and avoid subdomain takeover](https://learn.microsoft.com/en-us/azure/security/fundamentals/subdomain-takeover), the takeover sequence, alias records, verification records and cleanup procedures
- [Google: Email sender guidelines](https://support.google.com/a/answer/81126), requirements for all senders and bulk senders, DKIM key length and spam rate thresholds
- [Yahoo: Sender best practices](https://senders.yahooinc.com/best-practices/), bulk sender authentication, DMARC minimum and unsubscribe timing
- [Google Workspace: Set up BIMI](https://knowledge.workspace.google.com/admin/security/set-up-bimi), DMARC enforcement, certificate and logo requirements
- [GOV.UK: Protect domains that don't send email](https://www.gov.uk/guidance/protect-domains-that-dont-send-email), the records for a non-sending domain

**In practice**

- [Eclypsium: Sitting Ducks](https://eclypsium.com/blog/ducks-now-sitting-dns-internet-infrastructure-insecurity/), July 31, 2024, lame delegation hijacks and advice for domain owners
- [FBI IC3: PSA241203](https://www.ic3.gov/PSA/2024/PSA241203), December 3, 2024, criminals using generative AI to make social engineering believable
