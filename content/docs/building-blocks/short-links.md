+++
title = "Short Links"
description = "Short links on a domain you own: random codes, redirect status and caching, abuse checks, enumeration, expiry, codes never reused, click counts bots inflate."
category = "Building Blocks"
part = "Messaging"
order = 468
tags = ["architecture", "links", "sms", "security", "redirects"]
+++

Every organization eventually wants short links: one that fits in a text message, a code on a flyer, a QR code on a box, a share link that reads well in chat. The service is a table and a redirect, an afternoon to build; the hard part is everything around it. The status code decides whether you can ever change where a link goes. The domain decides whether carriers deliver the text. If anyone can create a link, you're running a phishing relay. Codes can be guessed. And every click count includes robots that open links before people do.

## Your Own Domain, Never a Shared Shortener

Whoever owns the domain decides how long a short link works.

- **Carriers expect it.** A shared public shortener puts your texts on the same domain as everyone's spam. CTIA's Messaging Principles and Best Practices, the US wireless industry's business texting guidance, says a sender using a shortener "should use a shortener with a web address and IP address(es) dedicated to the exclusive use of the Message Sender" (section 5.3.2, [CTIA: Messaging Principles and Best Practices](https://api.ctia.org/wp-content/uploads/2023/05/230523-CTIA-Messaging-Principles-and-Best-Practices-FINAL.pdf)). The same section asks that links and their redirect targets identify the site's owner.
- **Someone else's shortener shuts down on its schedule.** Google deprecated goo.gl in 2018, stopped accepting new links and kept serving existing ones. In July 2024 it announced they would "no longer return a response after August 25th, 2025," then in August 2025 changed course to keep actively used links and deactivate the rest ([Google for Developers: Google URL Shortener links will no longer be available](https://developers.googleblog.com/en/google-url-shortener-links-will-no-longer-be-available/)). Every printed goo.gl link depended on that decision.
- **Messaging providers support this.** Twilio's link shortening rewrites outgoing links onto "your own company-branded domain," and "You must own the domain you use" ([Twilio: Link Shortening](https://www.twilio.com/docs/messaging/features/link-shortening)). A provider's shortener on your domain is a fine start, as long as codes and destinations can be exported if you leave.
- **One domain teaches people one thing.** Use a domain people can tell is yours: a short registration of your brand, or a subdomain like `go.example.com`. The same rule for email is in [Links in Email](/docs/building-blocks/transactional-email#links-in-email).

Treat the short domain like the main one: same registrar account, transfer lock, auto-renew and monitoring ([The Registrar Account Is the Root](/docs/security/dns-and-email#the-registrar-account-is-the-root)). A lapsed short domain takes every printed link with it, and whoever registers it next can serve anything at your old links.

## The Link Record

A short link is a row, not a string mapping. The code is a public identifier beside the real key ([Short Random Strings](/docs/data-types/identifier-conventions#short-random-strings)).

```sql
CREATE TABLE short_links (
  id              uuid PRIMARY KEY,         -- v7; what everything joins on
  code            text NOT NULL UNIQUE,     -- 8 Crockford Base32 characters, stored uppercase
  destination     text NOT NULL,            -- absolute https URL, validated at creation
  purpose         text NOT NULL,            -- sms, print, share, campaign
  created_by      uuid NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  expires_at      timestamptz,              -- null only for links that may be printed
  disabled_at     timestamptz,              -- abuse, takedown or owner request
  disabled_reason text
);
```

- **Random codes, not counters.** A sequential code (or a Base62-encoded counter) reveals how many links exist and lets anyone walk them all. Generate codes randomly, insert under the unique constraint, and retry on conflict.
- **Pick the alphabet for how the code is used.** Click-only links can use case-sensitive Base62. Codes people type, read aloud or copy from paper should be case-insensitive without letters that look like digits: [Crockford's Base32](https://www.crockford.com/base32.html) omits I, L, O and U, and decodes I and L as 1 and O as 0. Eight Crockford characters give 32⁸, about 1.1 trillion codes; seven Base62 characters give 62⁷, about 3.5 trillion.
- **A code is never reused,** even after it expires or is disabled. A recycled code sends old texts, emails and flyers to whatever was created next.
- **Destinations are absolute `https` URLs,** parsed and normalized at creation, not passed through. Reject other schemes (`javascript:`, `data:`, `file:`) and URLs with credentials.
- **Editing a destination is an audited change.** Fixing a typo in a printed campaign is why edits exist; record who changed what and when ([Audit Trails](/docs/building-blocks/audit-trails)).

## Redirect Status and Caching

The status code is the decision that's hard to take back. HTTP defines 301 and 308 as permanent and 302 and 307 as temporary, but what matters for a shortener is that 301 and 308 are "heuristically cacheable," while 302 and 307 are not ([RFC 9110, section 15.1](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.1)). With no explicit lifetime, a browser or CDN can store such a response for as long as it estimates it's fresh ([RFC 9111, section 4.2.2](https://www.rfc-editor.org/rfc/rfc9111.html#section-4.2.2)). So when you need to repoint a permanent redirect, because the destination moved or the link was abused, caches you don't control keep sending people to the old place.

| Status | Permanent | Heuristically cacheable | Method kept on redirect | For short links |
| --- | --- | --- | --- | --- |
| 301 Moved Permanently | Yes | Yes | A client may change POST to GET | Avoid |
| 302 Found | No | No | A client may change POST to GET | **The default** |
| 307 Temporary Redirect | No | No | Yes | Same as 302 for a clicked link |
| 308 Permanent Redirect | Yes | Yes | Yes | Avoid |

The method column is from RFC 9110 ([15.4.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.2), [15.4.3](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.3), [15.4.8](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.8), [15.4.9](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.9)). Short links are always followed with GET, so 302 and 307 behave the same; 302 is conventional.

My rule: **302 with an explicit `Cache-Control`,** so caching is a decision, not an estimate. `private, max-age=300` lets a person's browser skip the lookup for five minutes and keeps shared caches out, so a changed or disabled link takes effect within minutes. The lookup is a single-row read by unique key; add a Redis cache if traffic calls for it ([Application Caching](/docs/architecture/application-caching)).

Two more statuses:

- **410 Gone for a link expired or disabled on purpose.** RFC 9110 defines 410 as unavailable with the condition "likely to be permanent," and says to use 404 when the server can't tell ([RFC 9110, section 15.5.11](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.11)). Serve a real page: what the link was for, if safe to say, and where to go instead.
- **Never a 404 for a failed lookup.** A 404 is heuristically cacheable too. If the database is down, answer 503, so no cache stores "this link doesn't exist" for a link that does.

```go tab="Go"
func (h *Handler) Follow(w http.ResponseWriter, r *http.Request) {
	code, ok := crockford.Normalize(r.PathValue("code")) // uppercase; I and L to 1, O to 0
	if !ok {
		http.NotFound(w, r)
		return
	}
	link, err := h.links.ByCode(r.Context(), code)
	switch {
	case errors.Is(err, ErrNotFound):
		http.NotFound(w, r)
		return
	case err != nil:
		// Never a 404 here: a cache could keep it.
		w.Header().Set("Retry-After", "30")
		http.Error(w, "temporarily unavailable", http.StatusServiceUnavailable)
		return
	}
	if link.DisabledAt != nil || (link.ExpiresAt != nil && time.Now().After(*link.ExpiresAt)) {
		w.WriteHeader(http.StatusGone)
		h.pages.Gone(w, link)
		return
	}
	h.clicks.Enqueue(link.ID, r) // counted off the request path
	w.Header().Set("Cache-Control", "private, max-age=300")
	http.Redirect(w, r, link.Destination, http.StatusFound)
}
```

```rust tab="Rust"
async fn follow(State(app): State<App>, Path(raw): Path<String>, headers: HeaderMap) -> Response {
    // Uppercase; I and L to 1, O to 0.
    let Some(code) = crockford::normalize(&raw) else {
        return StatusCode::NOT_FOUND.into_response();
    };
    let link = match app.links.by_code(&code).await {
        Ok(Some(link)) => link,
        Ok(None) => return StatusCode::NOT_FOUND.into_response(),
        // Never a 404 here: a cache could keep it.
        Err(_) => {
            return (StatusCode::SERVICE_UNAVAILABLE, [(header::RETRY_AFTER, "30")]).into_response()
        }
    };
    let expired = link.expires_at.is_some_and(|t| t < OffsetDateTime::now_utc());
    if link.disabled_at.is_some() || expired {
        return (StatusCode::GONE, app.pages.gone(&link)).into_response();
    }
    app.clicks.enqueue(link.id, &headers); // counted off the request path
    (
        StatusCode::FOUND,
        [
            (header::LOCATION, link.destination.as_str()),
            (header::CACHE_CONTROL, "private, max-age=300"),
        ],
    )
        .into_response()
}
```

## Who Can Create Links

A shortener only your own systems write to is a convenience. One that customers, partners or any account holder can write to is a redirect service on your domain. As [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html) puts it, because "the server name in the modified link is identical to the original site, phishing attempts may have a more trustworthy appearance". Its defenses map directly onto a shortener.

- **Internal only, if you can.** Most organizations need links from their own campaigns, notifications and support tools, not the public. Creating a link is then an authenticated, authorized write like any other.
- **Allowlist destinations where the set is known.** Notification links point at your own domains; enforce that on the parsed host, not a prefix or suffix string match, which `https://example.com.attacker.net` passes.
- **Check open destinations against a threat list,** at creation and on a schedule, because a destination clean on Monday can serve malware on Friday. Google's Safe Browsing API "is for non-commercial use only"; for commercial use Google points to its Web Risk API, which checks URLs against lists of social engineering, malware and unwanted software sites ([Google: Safe Browsing](https://developers.google.com/safe-browsing), [Google Cloud: Web Risk overview](https://docs.cloud.google.com/web-risk/docs/overview)).
- **Show an interstitial for links you didn't vet.** OWASP recommends a page "notifying users that they are going off of your site." For user-created links, show the destination's domain and make the person click through.
- **Rate-limit creation and take reports.** Per-account and per-IP limits on creation ([Rate Limiting](/docs/requests/rate-limiting)), a way to report a link, and a disable path that takes effect at once and records why ([Reports and Queues](/docs/building-blocks/trust-and-safety#reports-and-queues)).

## Short Links Are Public

A code short enough to type is short enough to guess. In 2016, Georgiev and Shmatikov showed the 5- and 6-character token space of the big public shorteners was "so small that it can be scanned using brute-force search." Scanning bit.ly links turned up shared OneDrive files, and 7% of the OneDrive accounts exposed that way were writable by anyone. Scanning goo.gl links revealed people's shared driving directions ([Georgiev and Shmatikov: Gone in Six Characters](https://arxiv.org/abs/1604.02734)).

For your own service: with ten million live links among 32⁸ codes, a random guess hits a real link about once in 110,000 tries. Per-IP rate limits slow one scanner, not one spread across many machines (the paper's sampling ran from 189), so the rule is about destinations, not codes:

- **A short link is never the only thing protecting its destination.** If the destination is private, it checks who's asking. A short link to a signed, unauthenticated download URL makes the code a bearer credential, only shorter.
- **Longer codes for links that carry anything sensitive,** like a document share link. A 21-character Nano ID carries about 126 random bits ([Short Random Strings](/docs/data-types/identifier-conventions#short-random-strings)); nobody types those or guesses them.
- **Don't publish a listing.** No endpoint enumerates links, and lookups answer a missing code and a disabled one the same way to anyone but the owner.

## Lifecycle

- **Expiry by purpose.** A delivery text's link is dead weight after the delivery; a share link lasts as long as the share; a flyer link or packaging QR code can never expire, because paper doesn't know you changed your mind. Set `expires_at` from the purpose, and allow no expiry only for printable purposes.
- **Printed links are forever.** A printed code outlives the campaign, the landing page and sometimes the product. Point it at a page you control and can update, not a third-party page, and plan for it to say "this offer ended" for years.
- **Disabled means disabled everywhere.** Disabling writes `disabled_at` and evicts the cache entry; the short explicit `Cache-Control` bounds how long a browser can still follow it.
- **An expired link explains itself.** The 410 page says the link expired and offers the obvious next step (sign in, open the app, visit the home page), not a bare error.

## Counting Clicks

Clicks are why marketing wants a shortener. Two cautions.

**Robots open links first.** Slack fetches posted links to build previews ("Our servers must fetch every URL in a message") as `Slackbot-LinkExpanding`, ignoring `robots.txt` ([Slack: Unfurling links](https://docs.slack.dev/messaging/unfurling-links-in-messages/), [Slack: Robots](https://api.slack.com/robots)). Microsoft Defender's Safe Links scans email URLs "prior to message delivery" and again at click time ([Microsoft: Safe Links](https://learn.microsoft.com/en-us/defender-office-365/safe-links-about)). Meta's crawler announces itself as `facebookexternalhit` ([Meta: Web crawlers](https://developers.facebook.com/docs/sharing/webmasters/web-crawlers)). A link sent to a company inbox can show clicks before anyone reads the message. So:

- **Count fetches, label known bots,** and report people-clicks as an estimate. Matching crawler user agents catches honest robots; security scanners running a full browser look like people.
- **A redirect never does anything else.** Following a short link never confirms, unsubscribes, signs in or spends a token ([Links in Email](/docs/building-blocks/transactional-email#links-in-email) has the reasons).

**Count without collecting.** A click counter needs the link, the time, and coarse context (country from IP, device class from user agent, referring domain). It doesn't need the full IP or a cookie; keeping them turns a counter into personal data you must justify, retain and disclose ([Analyzing Product Data](/docs/product-analytics/analyzing-product-data)). Record clicks from a queue, off the request path, so a slow analytics store never slows the redirect.

## Deep Links

A short link on your domain can open your app directly. Associate the short domain with the app like the main one, with `apple-app-site-association` and `assetlinks.json` under `/.well-known/`; the redirect target is then a universal link or App Link that opens the right screen, or the web page if the app isn't installed ([Deep Links](/docs/frontend/mobile-apps#deep-links)).

## Checklist

- **A short domain you own,** in DNS inventory with registrar lock and auto-renew; no shared public shorteners in messages.
- **Links are rows:** random code beside a v7 key, absolute `https` destination, purpose, creator, expiry, disabled state.
- **Codes are random, unique and never reused;** Crockford Base32 for anything typed or printed.
- **302 with explicit `Cache-Control`;** 410 for expired or disabled links, 503 when the lookup fails, never 301 or 308.
- **Creation is authenticated,** destinations are allowlisted or checked against a threat list at creation and on a schedule, and unvetted links get an interstitial.
- **Nothing private depends on a code staying secret;** long codes for share links.
- **Expiry set from purpose;** printed links point at pages you'll keep.
- **Destination edits and disables are audited** and take effect within the cache lifetime.
- **Clicks counted off the request path,** known bots labeled, no full IPs or cookies kept.
- **Following a link never changes anything.**

## References

- [CTIA: Messaging Principles and Best Practices (PDF)](https://api.ctia.org/wp-content/uploads/2023/05/230523-CTIA-Messaging-Principles-and-Best-Practices-FINAL.pdf), section 5.3.2 on embedded links and dedicated shortener domains
- [Twilio: Link Shortening](https://www.twilio.com/docs/messaging/features/link-shortening), provider link shortening on a domain you own
- [Google for Developers: Google URL Shortener links will no longer be available](https://developers.googleblog.com/en/google-url-shortener-links-will-no-longer-be-available/), the goo.gl shutdown and its August 2025 update
- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html), redirect status codes, heuristic cacheability, 404 and 410
- [RFC 9111: HTTP Caching](https://www.rfc-editor.org/rfc/rfc9111.html#section-4.2.2), heuristic freshness
- [Crockford's Base32](https://www.crockford.com/base32.html), the alphabet and its decoding of lookalike characters
- [OWASP: Unvalidated Redirects and Forwards Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html), open redirects, server-side mapping, allowlists and interstitials
- [Google: Safe Browsing](https://developers.google.com/safe-browsing), threat types and the non-commercial restriction
- [Google Cloud: Web Risk overview](https://docs.cloud.google.com/web-risk/docs/overview), the commercial URL threat lists
- [Georgiev and Shmatikov: Gone in Six Characters: Short URLs Considered Harmful for Cloud Services](https://arxiv.org/abs/1604.02734), scanning public shortener code spaces
- [Slack: Unfurling links in messages](https://docs.slack.dev/messaging/unfurling-links-in-messages/), how Slack fetches posted links
- [Slack: Robots](https://api.slack.com/robots), Slack's crawler user agents
- [Microsoft: Safe Links in Defender for Office 365](https://learn.microsoft.com/en-us/defender-office-365/safe-links-about), pre-delivery and time-of-click URL scanning
- [Meta: Web crawlers](https://developers.facebook.com/docs/sharing/webmasters/web-crawlers), the `facebookexternalhit` user agent
