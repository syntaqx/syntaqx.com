+++
title = "Edge Protection & WAF"
description = "Putting a CDN in front of the app: hiding and locking the origin, DDoS layers, WAF rules in log mode first, bots, edge rate limits, TLS and cache bugs."
category = "Security"
order = 715
tags = ["security", "edge", "waf", "ddos", "cdn", "bots"]
+++

An edge provider is a reverse proxy run on someone else's very large network: every request for your domain lands on their servers first, gets inspected, filtered, cached or challenged there, and only what's left reaches your origin. That buys three things an application can't do for itself: absorbing traffic floods bigger than any origin could, blocking known exploit shapes before your code parses them, and spotting automated clients across millions of sites at once. It also adds a configuration surface where a wrong setting turns into a security bug of its own, and it protects nothing if the origin can still be reached without it.

Cloudflare is the worked example on this page because its documentation is public and its free plan is real. The same features exist elsewhere under different names: AWS (CloudFront with AWS WAF and Shield), Google Cloud Armor in front of Google's external load balancers, Azure Front Door with its WAF, Fastly (with its Next-Gen WAF) and Akamai (App & API Protector). How the providers built and price these products is in the Hosting & Cloud volume's [WAFs, Bots & Rate Limits](/books/hosting-and-cloud/waf-bots-and-rate-limits) and [DDoS Mitigation](/books/hosting-and-cloud/ddos-mitigation); this page is what to turn on.

My default: every public web property sits behind an edge provider, the origin accepts traffic only from that provider, managed WAF rules run in front of everything, and new rules start in log mode. The application still validates its own input, authorizes every request and enforces its own limits. The edge is the outer layer, never the only one.

## What the Edge Gives You

| Capability | Cloudflare | AWS | Google Cloud | Azure |
| --- | --- | --- | --- | --- |
| Network-layer DDoS (L3/4) | Included, all plans | Shield Standard, no extra charge | Cloud Armor, always on for global external load balancers | Front Door platform protection; DDoS Protection plans |
| Application-layer DDoS (L7) | Included, all plans | AWS WAF rules, billed per use | Cloud Armor Adaptive Protection (Enterprise) | WAF HTTP DDoS ruleset |
| Managed WAF rules | Free Managed Ruleset on all plans; full and OWASP sets from Pro | AWS Managed Rules groups | Preconfigured rules from the OWASP CRS | Default Rule Set (Front Door Premium) |
| Bot handling | Bot scores, Turnstile | Bot Control rule group, CAPTCHA and Challenge actions | reCAPTCHA assessments and tokens | Bot Manager rule set, JS challenge |
| Origin lock | Authenticated origin pulls, Tunnel | Origin access control, VPC origins | (configure at the backend) | Private Link origins (Premium) |

Fastly and Akamai offer the same layers; Akamai describes App & API Protector as a WAF, layer 7 DDoS defense, API protection and bot controls in one product ([Akamai: App & API Protector](https://www.akamai.com/products/app-and-api-protector)).

## Hide the Origin, Then Lock It

A proxy only protects traffic that goes through it. If the origin answers on a public IP address, an attacker who finds that address skips the edge entirely: no WAF, no DDoS absorption, no rate limit. Cloudflare puts it plainly: without an origin lock, "anyone who discovers its IP address can send requests directly" ([Cloudflare: Authenticated Origin Pulls](https://developers.cloudflare.com/ssl/origin-configuration/authenticated-origin-pull/)). Origin addresses leak through old DNS history, mail servers on the same host, certificate transparency logs, error pages and outbound webhooks, so assume the address is known and make it useless.

Three ways to lock it, from strongest to weakest:

- **No inbound path at all.** A tunnel connector runs next to the origin and dials out to the edge. Cloudflare Tunnel "initiates an outbound connection through your firewall from the origin to the Cloudflare global network," so you can "block all inbound traffic" ([Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/)). AWS's version is VPC origins: load balancers and instances in private subnets, "making CloudFront the single point of entry" ([AWS: Restrict access with VPC origins](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-vpc-origins.html)). Azure Front Door Premium reaches origins over Private Link, which "removes the need for your origin to be accessed publicly" ([Azure Front Door: Private Link](https://learn.microsoft.com/en-us/azure/frontdoor/private-link)).
- **Mutual TLS from the edge.** The origin demands a client certificate the edge presents. Use a certificate that identifies *your* zone. Cloudflare's global certificate is shared by every customer, "does not identify your account or zone," and "only guarantees that a request is coming from the Cloudflare network," so another customer's zone could pass the check; zone-level or per-hostname origin pulls with your own CA close that gap.
- **Firewall to the provider's ranges plus a secret header.** Allowing only the provider's published IP ranges (AWS publishes a CloudFront origin-facing managed prefix list) stops random scanners but not another customer of the same provider. A secret header the edge adds and the origin checks narrows it further. It's the weakest of the three; use it only where the others aren't available.

A tunnel ingress, as `cloudflared` reads it:

```yaml
# /etc/cloudflared/config.yml: the origin listens on localhost only
tunnel: 6ff42ae2-765d-4adf-8112-31c55c1551ef
credentials-file: /etc/cloudflared/6ff42ae2-765d-4adf-8112-31c55c1551ef.json
ingress:
  - hostname: app.example.com
    service: http://localhost:8080
  - service: http_status:404
```

And mutual TLS at an nginx origin, trusting only the CA you uploaded for your own zone:

```nginx
server {
    listen 443 ssl;
    server_name app.example.com;
    ssl_certificate         /etc/ssl/origin.pem;
    ssl_certificate_key     /etc/ssl/origin.key;
    ssl_client_certificate  /etc/ssl/zone-origin-pull-ca.pem;
    ssl_verify_client       on;
}
```

After locking, move the origin to a new address. The old one is in someone's notes.

## DDoS: Two Different Problems

**Network and transport floods (L3/4)** are volumetric: UDP reflection, SYN floods, packets by the hundreds of millions per second. Nothing at the origin can absorb them; only a network bigger than the attack can. Every major provider includes this layer without a separate charge. Cloudflare provides "unmetered and unlimited" DDoS protection at layers 3, 4 and 7 on all plans ([Cloudflare: About DDoS Protection](https://developers.cloudflare.com/ddos-protection/about/)); "all AWS customers benefit from the automatic protection of Shield Standard, at no additional charge," with the most benefit for CloudFront, Route 53 and Global Accelerator ([AWS: Shield Standard overview](https://docs.aws.amazon.com/waf/latest/developerguide/ddos-standard-summary.html)); Cloud Armor gives "always-on protection from L3 and L4 volumetric and network protocol-based DDoS attacks" for global external Application Load Balancers regardless of tier ([Google Cloud Armor overview](https://docs.cloud.google.com/armor/docs/cloud-armor-overview)).

**Application floods (L7)** are valid-looking HTTP requests, each cheap for the attacker and expensive for you: a search endpoint, a login, a report export. They pass every network-layer filter by design. The defenses are the rest of this page: managed L7 DDoS rules, rate limits, bot challenges, caching what can be cached, and an origin that sheds load instead of falling over ([Admission Control](/docs/architecture/admission-control)).

Attacks are short and large. Cloudflare's report for the first half of 2026 counted 23.2 million network-layer attacks, 935 of them above 1 Tbps, with 90.60% ending in under 10 minutes ([Cloudflare: DDoS threat report for 2026 H1](https://blog.cloudflare.com/ddos-threat-report-2026-h1)). Ten minutes is shorter than a page, an acknowledgement and a login; mitigation that needs a human is mitigation that arrives after the attack. That's the argument for automatic, always-on protection over a scrubbing service you call.

## WAF: Managed Rules First, Custom Rules Second

A web application firewall matches requests against patterns: SQL injection shapes, path traversal, known exploit payloads for specific products. Two kinds of rules:

- **Managed rulesets** are written and updated by the provider. Their value is speed: when a widely exploited vulnerability drops, the provider ships a rule across its network faster than you can patch. Cloudflare's Free Managed Ruleset is "available on all Cloudflare plans"; its fuller Managed Ruleset and its OWASP Core Ruleset start at Pro ([Cloudflare: Managed rules](https://developers.cloudflare.com/waf/managed-rules/)). Cloud Armor's preconfigured rules are built from the OWASP ModSecurity Core Rule Set. A managed rule is virtual patching: it buys time, and [the patch is still the fix](/docs/security/vulnerability-management#why-speed-is-the-strategy).
- **Custom rules** encode what only you know: the admin path that should only be reached from your identity-aware proxy, the API that only accepts JSON, the country you don't operate in, the method a route never takes. Cloudflare allows 5 custom rules on Free, 20 on Pro, 100 on Business and 1,000 on Enterprise ([Cloudflare: Custom rules](https://developers.cloudflare.com/waf/custom-rules/)).

### Log Before You Block

Every new rule or raised sensitivity level starts in a mode that records what it would have done. AWS: test "in count mode with your production traffic before enabling" ([AWS WAF: Testing and tuning](https://docs.aws.amazon.com/waf/latest/developerguide/web-acl-testing.html)). Azure Front Door's Detection mode "only monitors and logs the request and its matched WAF rule" ([Azure WAF on Front Door](https://learn.microsoft.com/en-us/azure/web-application-firewall/afds/afds-overview)). Fastly's equivalent is Logging (Not Blocking), which "never blocks requests" ([Fastly: protection mode](https://www.fastly.com/documentation/guides/next-gen-waf/about-the-protection-mode/)). Cloudflare's Log action is Enterprise only; on other plans, use a Managed Challenge or a narrow path scope as the trial step and watch the security events.

False positives are why teams turn WAFs off, so plan for them: run the log period long enough to cover a billing cycle or a release, scope exclusions to a path and a field (the rich-text editor that legitimately posts `<script>` in a code sample), never disable a whole ruleset to fix one route, and record which rule blocked each request so support can answer "why was I blocked?" with a rule ID. A rule change is a deploy: version it, review it and roll it out the way [infrastructure changes](/docs/delivery/infrastructure-as-code) are.

## Rate Limiting at the Edge and in the App

The edge and the application limit different things, and you want both.

| | Edge rate limit | Application rate limit |
| --- | --- | --- |
| Counts by | IP, ASN, header, fingerprint | Account, API key, tenant |
| Good for | Floods, credential stuffing, scrapers, abuse | Quotas, fairness, contractual limits |
| Accuracy | Approximate, per location | Exact, against your store |
| Costs the origin | Nothing | A lookup per request |

Edge counters are approximate on purpose. Cloudflare's counters have a "per-data-center scope," with "a delay of up to a few seconds between detecting a request and updating rate counters," and the Free plan gets one rule counted by IP over 10 seconds ([Cloudflare: Rate limiting rules](https://developers.cloudflare.com/waf/rate-limiting-rules/)). That's fine for stopping a login flood and wrong for "1,000 calls per month on the starter plan." The quota belongs in the application, keyed on the account, with the headers and algorithms in [Rate Limiting](/docs/requests/rate-limiting).

The edge rules worth having on day one: a tight limit on login, signup, password reset and OTP verification endpoints; a looser one on search and any endpoint that fans out to expensive work; and a generous global ceiling per IP that only an attack hits.

## Bots, Challenges and Accessibility

Most traffic you'll want to stop isn't an exploit; it's automation doing something allowed at a volume or for a purpose you don't want: credential stuffing, scraping, inventory hoarding, fake signups. The edge sees the same client across many sites and scores it.

The response to a suspicious client is a challenge, and the challenge has a cost borne by real people. A puzzle CAPTCHA is a cognitive test. WCAG 2.2's success criterion 3.3.8 (Accessible Authentication, level AA) forbids a cognitive function test in any authentication step unless an alternative exists, with an exception for object recognition at AA that doesn't extend to transcribing distorted text or doing arithmetic ([W3C: Understanding SC 3.3.8](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html)). Puzzles also fail people on screen readers, slow connections and old devices, and modern models solve many of them anyway.

My rule: **non-interactive challenges first, interactive ones never on login or checkout.** Cloudflare's Turnstile verifies visitors "without showing visitors a CAPTCHA," offers a non-interactive mode where "visitors never need to interact with the widget," and Cloudflare states it "is WCAG 2.2 AA compliant" ([Cloudflare: Turnstile](https://developers.cloudflare.com/turnstile/)). AWS WAF's Challenge action runs "a silent challenge" that verifies a browser "without involving the end user" ([AWS WAF: CAPTCHA and Challenge](https://docs.aws.amazon.com/waf/latest/developerguide/waf-captcha-and-challenge.html)), and Azure's JavaScript challenge works the same way. Use challenges on the specific endpoints bots target, not across the whole site, and give API clients (which can't run JavaScript) an authenticated path that never sees one. The application side of bot-targeted flows is [API6:2023 in API Security](/docs/security/api-security#api6-2023-unrestricted-access-to-sensitive-business-flows).

## AI Crawlers and Automated Attacks

AI changes the edge in two ways.

**Crawling for training and retrieval.** AI crawlers fetch pages at volumes that cost real bandwidth and compute and return little or no referral traffic. Edge providers now treat this as a policy choice: on July 1, 2025 Cloudflare began asking every new domain whether to allow AI crawlers and started blocking AI crawlers "accessing content without permission or compensation, by default" ([Cloudflare press release, July 1, 2025](https://www.cloudflare.com/press/press-releases/2025/cloudflare-just-changed-how-ai-crawlers-scrape-the-internet-at-large/)). Decide deliberately: docs and marketing pages may *want* to be read by assistants; authenticated content, pricing data and anything expensive to render usually doesn't. robots.txt states your wishes and binds only crawlers that honor it; the edge's verified-bot lists and blocking rules enforce them.

**Attacks at machine speed.** Anthropic reported in November 2025 that an attacker used its coding agent to run 80 to 90% of an intrusion campaign against roughly thirty targets, making "thousands of requests, often multiple per second" ([Anthropic: Disrupting the first reported AI-orchestrated cyber espionage campaign](https://www.anthropic.com/news/disrupting-AI-espionage)). Reconnaissance, vulnerability probing and credential testing that used to be paced by a person now run continuously. The remedies aren't new: managed rules that update without you, rate limits on every authentication surface, challenges on abused flows, and alerts on the security event stream instead of a weekly look at a dashboard. What changes is that tuning after the first incident stops being viable; the defaults have to be on before the first request.

## TLS at the Edge

There are two TLS legs: visitor to edge, and edge to origin. Both are encrypted and both are verified. Protocol profiles, certificate automation and post-quantum key exchange are in [Cryptography & TLS](/docs/security/cryptography).

- **Full (strict) to the origin.** Cloudflare's Full (strict) mode requires the origin certificate to be unexpired, issued by a public CA or Cloudflare's Origin CA, and matching the hostname ([Cloudflare: Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/)). Flexible mode, where the edge talks plain HTTP to your origin, gives visitors a padlock over a connection that isn't encrypted end to end; never use it.
- **A minimum version of TLS 1.2.** NIST requires government TLS servers to support TLS 1.2 and to support TLS 1.3 by January 1, 2024 ([NIST SP 800-52 Rev. 2](https://csrc.nist.gov/pubs/sp/800/52/r2/final)). I set the edge minimum to 1.2 and leave 1.3 on.
- **HSTS** once every hostname serves HTTPS, with the caveats in [HSTS and Preload](/docs/security/security-headers#hsts-and-preload). Cloudflare warns that after enabling it, turning HTTPS off makes the site "inaccessible to visitors for the duration of the Max Age Header" ([Cloudflare: HSTS](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/http-strict-transport-security/)). Pausing the proxy or moving DNS during an incident is how teams discover this.

## Caching Bugs Are Security Bugs

A cache that stores a response meant for one person serves it to the next. Two ways that happens:

- **Caching authenticated responses.** A "cache everything" rule, a page rule written for the marketing site that also matches `/account`, or a missing `Cache-Control` on a personalized page. Every response that depends on who's asking gets `Cache-Control: private, no-store`, and edge cache rules never override origin headers on authenticated paths. If a response varies by a header, say so with `Vary` ([Caching](/docs/requests/caching#vary)).
- **Web cache deception.** The attacker gets a victim to request `/account/settings/x.css`; the origin ignores the suffix and returns the account page, and the cache sees `.css` and stores it publicly. PortSwigger's mitigations are the ones to apply: `no-store` and `private` on dynamic resources, CDN rules that don't override `Cache-Control`, a check that the response `Content-Type` matches the URL's extension, and no discrepancy in how the origin and the cache interpret paths ([PortSwigger: Web cache deception](https://portswigger.net/web-security/web-cache-deception)). Cloudflare's Cache Deception Armor does the extension check ([Cloudflare: Cache Deception Armor](https://developers.cloudflare.com/cache/cache-security/cache-deception-armor/)).

Test both on every new route that serves personal data: request it signed in, request it again from a clean browser, and check the cache status header on both.

## Emergency Modes

Every provider has a lever for the moment the normal rules aren't enough: Cloudflare's Under Attack mode puts an interstitial challenge in front of every visitor and calls itself "one of the last resorts when a zone is under attack" ([Cloudflare: Under Attack mode](https://developers.cloudflare.com/fundamentals/reference/under-attack-mode/)). It requires JavaScript and can "temporarily pause access to your site," so it also stops every client that can't run JavaScript, which includes API clients and webhook senders.

Prepare it before you need it: know which hostnames and paths it should cover (the web app, not the API or the webhook receiver), write the exact steps into the [incident runbook](/docs/operations/incident-response), decide who can flip it without asking, and set a reminder to turn it off. An emergency mode left on for a month is an outage nobody declared.

## What the Free Plans Cover

Per the vendors' own pages, as of December 2026:

- **Cloudflare Free:** unmetered DDoS protection, a WAF with the Free Managed Ruleset, "simple bots" mitigation, Universal SSL ([Cloudflare plans](https://www.cloudflare.com/plans/)); 5 custom WAF rules and 1 rate limiting rule; no Log action.
- **AWS:** Shield Standard at no additional charge. AWS WAF is billed per use: $5.00 a month per web ACL, $1.00 per rule and $0.60 per million requests through January 31, 2027, then $0.01 an hour per protected resource plus the request fee ([AWS WAF pricing](https://aws.amazon.com/waf/pricing/)).
- **Google Cloud:** L3/4 protection on global external load balancers regardless of Cloud Armor tier; Adaptive Protection needs Cloud Armor Enterprise.
- **Azure Front Door:** Standard supports only custom WAF rules; managed rule sets and bot protection need Premium.

For a small product, a free edge plan with an origin lock, the free managed rules and one login rate limit covers most of the risk. The paid tiers buy more rules, longer windows, finer bot scores and log mode, which matter once you're tuning rather than starting.

## First-Hour Checklist

- **Proxy every public hostname** through the edge; inventory the ones that aren't and decide on each.
- **Lock the origin:** tunnel or private origin first, zone-specific mTLS second, provider IP ranges plus a secret header last. Then rotate the origin address.
- **TLS:** Full (strict) to the origin, minimum TLS 1.2, HSTS once every subdomain serves HTTPS.
- **Managed WAF rules on**, in their default actions; any custom rule starts in log or challenge mode.
- **Rate limits** on login, signup, password reset and OTP endpoints.
- **Bot handling** with non-interactive challenges, scoped to abused endpoints; API clients on an authenticated path that never sees one.
- **AI crawler policy** decided per section of the site, not left to the default.
- **Authenticated responses** send `Cache-Control: private, no-store`; no cache-everything rule matches them; cache deception protection on.
- **Security events** streamed to your logs and alerting, not only visible in the dashboard.
- **Emergency mode** steps written into the incident runbook, with scope and an owner.
- **Edge config in code** (Terraform or the provider's API), reviewed like any other change.

## References

**Specifications**

- [W3C: Understanding SC 3.3.8 Accessible Authentication (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html), cognitive function tests in authentication and the object recognition exception
- [NIST SP 800-52 Rev. 2](https://csrc.nist.gov/pubs/sp/800/52/r2/final), TLS 1.2 required for government servers, TLS 1.3 support by January 1, 2024

**Reference**

- [Cloudflare: Authenticated Origin Pulls](https://developers.cloudflare.com/ssl/origin-configuration/authenticated-origin-pull/), direct-to-IP bypass and why the global certificate doesn't identify your zone
- [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/), outbound-only connections and blocking all inbound traffic
- [AWS: Restrict access with VPC origins](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-vpc-origins.html), private-subnet origins with CloudFront as the single point of entry
- [Cloudflare: About DDoS Protection](https://developers.cloudflare.com/ddos-protection/about/), unmetered L3, L4 and L7 protection on all plans
- [AWS: Shield Standard overview](https://docs.aws.amazon.com/waf/latest/developerguide/ddos-standard-summary.html), automatic network and transport layer protection at no additional charge
- [Google Cloud Armor overview](https://docs.cloud.google.com/armor/docs/cloud-armor-overview), always-on L3/L4 protection, CRS-based preconfigured rules, Adaptive Protection
- [Microsoft Learn: Azure WAF on Azure Front Door](https://learn.microsoft.com/en-us/azure/web-application-firewall/afds/afds-overview), Detection and Prevention modes, rule types, Standard versus Premium
- [Microsoft Learn: Secure your origin with Private Link in Azure Front Door Premium](https://learn.microsoft.com/en-us/azure/frontdoor/private-link), private origins on the Premium tier
- [Google Cloud Armor: Bot management](https://docs.cloud.google.com/armor/docs/bot-management), reCAPTCHA redirects and inline token assessment
- [AWS WAF: CAPTCHA and Challenge](https://docs.aws.amazon.com/waf/latest/developerguide/waf-captcha-and-challenge.html), puzzle versus silent browser challenge
- [AWS WAF pricing](https://aws.amazon.com/waf/pricing/), per web ACL, rule and request until January 31, 2027, per protected resource after
- [Fastly: About the protection mode](https://www.fastly.com/documentation/guides/next-gen-waf/about-the-protection-mode/), Blocking, Logging (Not Blocking) and Off
- [Akamai: App & API Protector](https://www.akamai.com/products/app-and-api-protector), WAF, L7 DDoS, API and bot protection in one product
- [Cloudflare: Managed rules](https://developers.cloudflare.com/waf/managed-rules/), which managed rulesets each plan gets
- [Cloudflare: Custom rules](https://developers.cloudflare.com/waf/custom-rules/), rule counts per plan and the Enterprise-only Log action
- [Cloudflare: Rate limiting rules](https://developers.cloudflare.com/waf/rate-limiting-rules/), per-data-center counters, counter delay and the Free plan's single rule
- [AWS WAF: Testing and tuning your protections](https://docs.aws.amazon.com/waf/latest/developerguide/web-acl-testing.html), count mode with production traffic before blocking
- [Cloudflare: Turnstile](https://developers.cloudflare.com/turnstile/), CAPTCHA-free and non-interactive challenges, WCAG 2.2 AA statement
- [Cloudflare: Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/), origin certificate requirements
- [Cloudflare: HTTP Strict Transport Security](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/http-strict-transport-security/), lockout risk when HTTPS is turned off after enabling HSTS
- [PortSwigger: Web cache deception](https://portswigger.net/web-security/web-cache-deception), the attack and its mitigations
- [Cloudflare: Cache Deception Armor](https://developers.cloudflare.com/cache/cache-security/cache-deception-armor/), matching URL extension to `Content-Type`
- [Cloudflare: Under Attack mode](https://developers.cloudflare.com/fundamentals/reference/under-attack-mode/), the interstitial challenge as a last resort and its side effects
- [Cloudflare: Plans](https://www.cloudflare.com/plans/), what the Free and Pro plans include

**In practice**

- [Cloudflare: DDoS threat report for 2026 H1](https://blog.cloudflare.com/ddos-threat-report-2026-h1), attack counts, terabit-scale attacks and how short most attacks are
- [Cloudflare press release: AI crawlers blocked by default](https://www.cloudflare.com/press/press-releases/2025/cloudflare-just-changed-how-ai-crawlers-scrape-the-internet-at-large/), the July 1, 2025 permission-by-default change
- [Anthropic: Disrupting the first reported AI-orchestrated cyber espionage campaign](https://www.anthropic.com/news/disrupting-AI-espionage), an agent running most of an intrusion campaign at machine speed
