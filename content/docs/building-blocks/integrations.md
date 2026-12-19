+++
title = "Third-Party Integrations"
nav_title = "Integrations"
description = "Being a client of other companies' APIs: connections per tenant, OAuth with PKCE, token refresh races, sync with cursors and webhooks, their limits."
category = "Building Blocks"
part = "Files & Integrations"
order = 461
tags = ["architecture", "integrations", "oauth", "webhooks", "sync"]
+++

Every product eventually connects to others: the CRM the sales team lives in, the accounting system, a technician's calendar, the storefront sending orders. Each starts as "pull their contacts in" and a weekend of code. A year later there are forty connected customers, tokens expiring at 3 a.m., a provider that changed a field's type in a new API version, and a sync that silently stopped for one tenant in March. Nobody can say which.

The shape that holds up: **a connection is a record with a status, tokens are secrets with one refresher, changes arrive through one idempotent path whatever their source, and their API is a budget you spend deliberately.** This chapter is the client side of an API; partners who exchange files instead are in [File & Batch Exchange](/docs/building-blocks/file-exchange), sending webhooks is in [Webhooks](/docs/api-design/webhooks), being an OAuth provider in [API Authentication](/docs/api-design/authentication#oauth-2-0-for-delegated-access), and signing in through another identity provider in [SSO & Federation](/docs/security/sso-and-federation).

## A Connection Is a Record

The unit of an integration is the **connection**, not the provider: one tenant's link to one account at one provider. Two tenants on the same CRM are two connections, with their own tokens, scopes, rate limits and failure states. So is one tenant with two QuickBooks companies.

```sql
CREATE TABLE connections (
  id                    UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id             UUID NOT NULL REFERENCES tenants (id),
  provider              TEXT NOT NULL,                 -- 'hubspot', 'xero', 'google_calendar'
  external_account_id   TEXT NOT NULL,                 -- their id for the account, portal or company
  status                TEXT NOT NULL CHECK (status IN
                          ('active', 'needs_reconnect', 'revoked', 'disabled')),
  status_reason         TEXT,                          -- 'invalid_grant', 'scope_removed', 'plan_downgraded'
  scopes_granted        TEXT[] NOT NULL,               -- what came back, not what was asked for
  access_token_enc      BYTEA,                         -- ciphertext; see Storing Tokens
  refresh_token_enc     BYTEA,
  token_key_id          TEXT,
  access_expires_at     TIMESTAMPTZ,
  api_version           TEXT,                          -- the version this connection is pinned to
  last_success_at       TIMESTAMPTZ,
  last_error_at         TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, provider, external_account_id)
);
```

- **Status is first-class.** `active`, `needs_reconnect` (the grant broke; a person must re-authorize), `revoked` (the customer disconnected, in your product or the provider's) and `disabled` (paused by you: a billing hold, an abuse case). Every sync job checks it first; the product shows it.
- **The unique key is their account, not the user who clicked Connect.** The authorizing person may leave; the connection belongs to the tenant. Record the installer in the [audit trail](/docs/building-blocks/audit-trails), not as an owner the connection dies with.
- **Cursors and sync state live in their own table,** one row per connection and resource type (`contacts`, `invoices`), so a broken invoice sync doesn't reset the contact cursor.

## OAuth: Authorization Code With PKCE

Access to a customer's account elsewhere uses the OAuth 2.0 authorization code grant, and my default is PKCE every time, with `S256`. RFC 9700 (OAuth Security BCP) makes PKCE mandatory for public clients and says "for confidential clients, the use of PKCE is RECOMMENDED". A server-side integration is a confidential client, and PKCE costs one hash, so there's no reason to skip it. RFC 7636 says a client that can use `S256` "MUST use 'S256'". The flow is the one [SSO & Federation](/docs/security/sso-and-federation#openid-connect-is-the-default) draws for sign-in.

What's specific to integrations:

- **`state` binds the callback to the tenant.** Generate it per attempt, store it server-side with the tenant, user, requested scopes and PKCE verifier, and accept only an unused `state` you issued. Otherwise an attacker can complete their own authorization in your user's session and connect *their* account to *your customer's* tenant.
- **Exact redirect URIs.** RFC 9700 requires authorization servers to use "exact string matching" for them; register one callback per environment and never a wildcard.
- **Ask for the scopes the feature needs, when it needs them.** Google's guidance is that "it is generally a best practice to request scopes incrementally, at the time access is required, rather than up front." Read-only calendar sync and "create events for me" are separate grants, the second requested when that feature is turned on.
- **Record the scopes you got, not the ones you asked for.** When the issued scope differs, RFC 6749 says the server "MUST include the 'scope' response parameter to inform the client of the actual scope granted." Users untick boxes. Store `scopes_granted` from the token response and check it per feature before calling, so a missing scope is a clear "reconnect to enable this" rather than a 403 deep in a job.
- **Admin consent and app installs are different flows.** Some providers have an admin install an app into a whole workspace or portal; others grant per user. Model which you have: a per-user grant breaks when that user is deprovisioned.

Providers without OAuth take customer-pasted API keys. They use the same connection record and token storage, with a UI note that the key is the customer's to rotate.

## Storing Tokens

Access and refresh tokens are credentials to your customers' accounts elsewhere. A database dump containing them breaches every connected system at once.

- **Encrypt them at the application layer** with envelope encryption, the key wrapped by a KMS, as [Encryption at Rest](/docs/security/encryption-at-rest#envelope-encryption) describes. Bind the ciphertext to the connection ID as associated data, so a token copied to another tenant's row fails to decrypt.
- **One code path decrypts them,** in the service that calls the provider. Nothing else reads the columns, nothing logs them, and error reporters scrub `Authorization` headers ([Sensitive Data](/docs/security/sensitive-data#logging-and-errors)).
- **Revoke on disconnect.** Call the provider's revocation endpoint where one exists, delete the tokens, then set `revoked`. Keep the connection row and its history.

## Refresh Without Racing

Refresh tokens renew short-lived access tokens. The trap is concurrency: ten workers syncing one connection all see an expired token and all refresh at once.

That's worse than wasteful, because refresh tokens increasingly rotate: each refresh returns a new one, and RFC 6749 says "the client MUST discard the old refresh token and replace it with the new refresh token". RFC 9700 requires refresh tokens for public clients to be sender-constrained or rotated. Under rotation, a server that sees a reused refresh token can't tell your second worker from an attacker, so it "will revoke the active refresh token" (RFC 9700, section 4.14.2), and your own race logs the customer out. Even without rotation, providers cap outstanding refresh tokens: Google has "a limit of 100 refresh tokens per Google Account per OAuth 2.0 client ID," and past it, "creating a new refresh token automatically invalidates the oldest refresh token without warning."

So refresh is **single-flight per connection**: one refresher; everyone else waits and reuses its result. The simplest correct lock is the connection row:

```go tab="Go"
const refreshSkew = 2 * time.Minute

// AccessToken returns a usable token for a connection. The row lock makes the
// refresh single-flight: a second worker waits on the lock, then finds the
// token the first one saved, and never presents a rotated refresh token.
func AccessToken(ctx context.Context, begin func(context.Context) (Tx, error), p Provider, id string) (string, error) {
	tx, err := begin(ctx)
	if err != nil {
		return "", err
	}
	defer tx.Rollback()

	c, err := tx.LockConnection(ctx, id) // SELECT ... FOR UPDATE
	if err != nil {
		return "", err
	}
	if c.Status != "active" {
		return "", ErrNeedsReconnect
	}
	if time.Until(c.ExpiresAt) > refreshSkew {
		return c.AccessToken, tx.Commit()
	}

	ctx, cancel := context.WithTimeout(ctx, 10*time.Second) // the lock is held for this call
	defer cancel()
	g, err := p.Refresh(ctx, c.RefreshToken)
	if errors.Is(err, ErrInvalidGrant) {
		if err := tx.MarkNeedsReconnect(ctx, id, "invalid_grant"); err != nil {
			return "", err
		}
		if err := tx.Commit(); err != nil {
			return "", err
		}
		return "", ErrNeedsReconnect
	}
	if err != nil {
		return "", err // transient: retry later, the old refresh token is still good
	}
	if g.RefreshToken == "" {
		g.RefreshToken = c.RefreshToken // the provider didn't rotate it
	}
	if err := tx.SaveGrant(ctx, id, g); err != nil {
		return "", err
	}
	return g.AccessToken, tx.Commit()
}
```

```rust tab="Rust"
const REFRESH_SKEW: Duration = Duration::from_secs(120);

/// A usable access token for a connection. The row lock makes the refresh
/// single-flight: a second worker waits on the lock, then finds the token the
/// first one saved, and never presents a rotated refresh token.
pub async fn access_token(mut tx: impl Tx, provider: &impl Provider, id: &str) -> Result<String, TokenError> {
    let conn = tx.lock_connection(id).await?; // SELECT ... FOR UPDATE
    if conn.status != Status::Active {
        return Err(TokenError::NeedsReconnect);
    }
    if conn.expires_at > SystemTime::now() + REFRESH_SKEW {
        tx.commit().await?;
        return Ok(conn.access_token);
    }

    // The provider client carries a short timeout: the row lock is held for this call.
    match provider.refresh(&conn.refresh_token).await {
        Ok(grant) => {
            // Keep the old refresh token when the provider didn't rotate it.
            let refresh = grant.refresh_token.as_deref().unwrap_or(&conn.refresh_token).to_owned();
            tx.save_grant(id, &grant, &refresh).await?;
            tx.commit().await?;
            Ok(grant.access_token)
        }
        Err(RefreshError::InvalidGrant) => {
            tx.mark_needs_reconnect(id, "invalid_grant").await?;
            tx.commit().await?;
            Err(TokenError::NeedsReconnect)
        }
        // Transient: retry later; the old refresh token is still good.
        Err(RefreshError::Transient(e)) => Err(TokenError::Transient(e)),
    }
}
```

- **Refresh a couple of minutes ahead of expiry,** so a token doesn't expire between check and call. A 401 with a fresh token means the grant is gone; don't refresh in a loop.
- **`invalid_grant` means a person must act.** RFC 6749 defines it as a grant or refresh token that is "invalid, expired, revoked, does not match the redirection URI used in the authorization request, or was issued to another client." Retrying fixes none of those. Mark the connection `needs_reconnect` and stop.
- **Save before you use.** With rotation, the new refresh token exists only in the provider's response. Persist it in the same transaction before anything else can fail, or a crash loses the grant.
- **The lock spans an HTTP call,** the cost of this design: bound it with a timeout and keep the transaction to this row. At high volume, an advisory lock per connection or a token service does the job without a row lock.
- **Google's refresh tokens also die on their own,** for example when one "has not been used for six months"; its guidance is to "anticipate the possibility that a granted refresh token might no longer work." Every provider has a version of this; design for it, don't enumerate it.

## Connection Health and Reconnect

Integrations fail quietly: an expired token, a removed app, a lapsed trial returning 402, a renamed filter field. The job logs an error and retries, and the customer finds out from stale data weeks later.

- **Classify every failure into the connection's status,** not a log line. Auth failures (`invalid_grant`, a 401 with a fresh token, a missing scope) go to `needs_reconnect` with a reason. Transient failures (timeouts, 5xx, 429) stay `active` and retry. Permanent data errors (one record that won't map) fail that record, not the connection.
- **Show it where the customer works.** A banner in the product ("Your HubSpot connection needs to be reconnected. Contacts last synced 3 days ago.") with one-click reconnect reusing the connection record, so history and mappings survive. Notify the tenant's admins once, through [Notifications](/docs/building-blocks/notifications), not on every failed job.
- **Track freshness, not just errors.** Keep `last_success_at` per connection and resource type, and alert when it's older than the sync interval allows. Error-rate alerts miss a sync that stopped without erroring.
- **Support sees the same page.** Status, reason, last success, recent errors and provider request IDs per connection, so "my contacts aren't syncing" is answered in one look ([Customer Support Operations](/docs/operations/customer-support)).

## Sync Strategies

Most integrations copy some provider data: contacts, invoices, events, orders. Changes reach you three ways, and a correct sync uses more than one.

![Three sources of change from a third-party API join one path: their webhook goes through an inbox that verifies, dedupes and acknowledges; a cursor poll reads changes since the saved cursor; a full resync runs on a 410 or as a nightly check. All three feed a change queue per connection, then a fetch-and-map step that reads the current object, then an accented upsert by external ID.](/diagrams/integrations-sync.svg "Every source of change ends in the same idempotent upsert, so a webhook, a poll and a resync that see the same change agree.")

**Incremental pull with a cursor.** Ask for changes since the last cursor, apply them, save the new cursor. Microsoft Graph's delta query is a clean example: follow `@odata.nextLink` pages until an `@odata.deltaLink`, which is the next cursor. Its docs list what every cursor sync must handle:

- **Replays.** The same change can reappear in later responses, so applying a change must be idempotent.
- **Deletes arrive as tombstones.** Graph represents removed items "by their id and an @removed object." Without them, a deleted record lives on in your copy forever.
- **Cursors expire.** Graph can return `410 Gone`, meaning "the application must restart with a full synchronization," and directory delta tokens are valid for seven days.

With only `updated_since` filters, overlap the window by a few minutes and dedupe: clock skew and in-flight transactions on their side can commit a change timestamped before one you've read. Save the cursor after applying the page, in the same transaction where possible, so a crash re-reads a page instead of skipping one.

**Webhooks plus reconciliation.** Webhooks cut latency from minutes to seconds, but they're a hint, not the record: delivery fails, endpoints get misconfigured, events arrive out of order. Merge, a unified-API vendor, recommends "a combination of webhooks and polling," with polling "every 24 hours" as the backstop. My default for any webhook-driven sync: the webhook triggers a fetch, and a scheduled cursor pull catches what webhooks missed.

**Full resync.** Re-read everything and diff. It's the recovery path when a cursor expires, a mapping bug corrupts data, or a customer reconnects after a long gap, and it finds drift incremental sync can't. Run it as a [background job](/docs/architecture/background-jobs) at the lowest rate-limit priority, resumable by page, and make it a button support can press.

All three feed one queue and one apply step: a function that fetches or reads the object's current state and upserts by external ID. Then it doesn't matter which source saw a change first, or how many did.

## Their Rate Limits Are Your Budget

Every provider limits you, usually per connection, sometimes per app across all customers. HubSpot limits public OAuth apps so that "each HubSpot account that installs your app is limited to 110 requests every 10 seconds." Hit that during a backfill and the customer's interactive "sync this deal now" fails behind your own batch job.

- **Read the headers you get.** Providers report remaining quota in their own headers (HubSpot's `X-HubSpot-RateLimit-Remaining`, among others); some adopt the IETF `RateLimit` and `RateLimit-Policy` fields, still an Internet-Draft. Parse each into one internal shape: remaining, window reset, and partition. [Rate Limiting](/docs/requests/rate-limiting#headers) has the header semantics.
- **Honor `Retry-After` on a 429.** RFC 6585 says a 429 response "MAY include a Retry-After header indicating how long to wait," and RFC 9110 lets the value be either an HTTP date or a number of seconds. Parse both, and wait at least that long, for that connection only.
- **Budget per connection on your side.** Every caller takes from a token bucket per connection (and per app, where the provider limits apps too), sized just under their published limit. Workers slow down before the provider says no, not after a burst of 429s.
- **Prioritize.** Interactive requests first, webhook-triggered fetches second, scheduled polls third, backfills and full resyncs last. A backfill may use the whole budget but yields the moment anything else needs it.
- **Circuit-break per connection.** A provider outage or one tenant's broken account shouldn't fill your queues with retries. Exponential backoff with jitter, retry budgets and per-connection breakers are in [Retries & Timeouts](/docs/architecture/retries-and-timeouts#circuit-breakers).

## Receiving Their Webhooks

The receiving rules in [Webhooks](/docs/api-design/webhooks#consumer-expectations) apply as written: verify before parsing, acknowledge fast and process from a queue, dedupe by event ID, don't trust order, subscribe only to what you handle. Receiving from many providers adds a few more.

- **Every provider signs differently.** Stripe signs `timestamp.body` with HMAC-SHA256 into a `Stripe-Signature` header and requires the raw body ("any manipulation to the raw body of the request causes the verification to fail"); its libraries reject timestamps older than five minutes by default. Others differ in headers, encodings and tolerances. Use each provider's official verification library where one exists, and pass it the raw body untouched.
- **Find the connection from the payload.** One endpoint per provider serves every tenant; the event's account or portal ID maps to a connection through the unique key above. Events for unknown or revoked connections are acknowledged and dropped, not retried forever.
- **Know their timeout and retry policy.** GitHub says your server "should respond with a 2XX response within 10 seconds," and "GitHub does not automatically redeliver failed deliveries." Stripe retries "for up to three days with an exponential back off in live mode." A provider that doesn't retry makes reconciliation polling mandatory.
- **Fetch, don't trust the payload.** Stripe "doesn't guarantee the delivery of events in the order that they're generated" and suggests using the API "to retrieve any missing objects." The event says what to look at; you apply the current object from their API. Stripe now offers "thin" events carrying little more than the ID for this reason.
- **Store the raw event** in an inbox table before acknowledging, with the provider's event ID under a unique constraint. Processing it is then a retryable [background job](/docs/architecture/background-jobs), and a bad deploy can replay the inbox instead of asking the provider to resend.

## Mapping Their Schema to Yours

Their `Contact` is not your `Customer`. Keep translation in one adapter per provider that turns their objects into your domain's commands, so their field names, enums and quirks never leak past it.

- **External IDs in a crosswalk.** Store `(connection_id, external_type, external_id) → internal_id` for every linked record, never their ID as your primary key. When two connections or a manual entry describe the same thing, matching and merge rules are [Record Linkage](/docs/building-blocks/record-linkage#crosswalks-of-external-ids)'s.
- **Decide who owns each field.** If both systems edit a phone number, a two-way sync without an ownership rule ping-pongs forever. Per field: theirs wins, ours wins, or most recent wins by the provider's timestamp. [Survivorship per field](/docs/building-blocks/record-linkage#survivorship-per-field) is the same idea.
- **Unknown enum values are data, not crashes.** A new deal stage from the provider shouldn't make a strict parser fail the whole page. Map unknowns to an explicit `other`, keep the raw value, and alert on the first occurrence.
- **Keep the raw payload** for a while beside the mapped record, so mapping bugs can be fixed and replayed without re-fetching, within your [retention](/docs/building-blocks/data-retention) rules for their data.
- **Writes back need idempotency.** When creating records in their system, send an idempotency key if they accept one, or record the external ID in a crosswalk row you check before retrying. A retried "create invoice" that makes two invoices in a customer's accounting system is a support ticket you'll get ([Idempotency](/docs/requests/idempotency#idempotency-beyond-the-api)).

## When They Change Their API

Their release schedule isn't yours. Shopify "releases a new API version every three months," supports each stable version "for a minimum of 12 months," and when a version is retired, "Shopify falls forward and responds using the oldest accessible stable version." Code that didn't upgrade doesn't break loudly; it silently gets a newer API.

- **Pin the version explicitly** on every request (header or URL), store it on the connection, and check the version the response reports, if any.
- **Keep a calendar** of each provider's deprecation dates, owned by the adapter's team, reviewed quarterly. Changelogs and deprecation emails go to a shared list, not one engineer's inbox.
- **Webhook payloads have versions too.** Stripe structures an event by the account's API version at the time the event occurred, and "you can't change Event objects after creation." Upgrading the API version without the webhook parser breaks in the gap.
- **Contract tests on recorded fixtures.** Scrubbed real responses from each version, replayed through the adapter in CI, show which mappings an upgrade changes before production does.

## Sandboxes and Testing

Develop in the provider's sandbox, but it isn't production and often differs in ways that matter: Stripe retries live-mode webhooks for three days but sandbox events "three times over the course of a few hours."

- **Unit-test the adapter against recorded fixtures,** including error responses: 401, 403 for a missing scope, 404 for a deleted object, 429 with `Retry-After`, 410 for an expired cursor, a malformed page.
- **Run a fake provider** in integration tests: a small HTTP server that serves fixtures and fails on command, so token refresh, reconnect, rate-limit backoff and cursor expiry are tested every build. The races (two workers, one expired token) need a test, not a hope.
- **Keep one real test account per provider** for a scheduled live smoke test: connect, read, write, webhook received. It catches changes the fixtures don't know about yet.

## Build, or Buy a Unified API

Unified APIs put many providers behind one interface. Merge organizes data into "Common Models" per category (an ATS candidate, an HRIS employee), runs the syncs and reports per-model sync status. Nango says it "handles OAuth, API keys, token refresh, scopes, permissions, and credential storage" across more than a thousand APIs, with syncs you define, and offers an open-source deployment. Others fall between managed auth only and fully normalized data.

You get auth flows, token refresh and rate-limit handling for a long tail of providers you'd never build, and a day-one sales story ("we integrate with 40 HR systems"). The costs:

- **A common model is a lowest common denominator.** Shared fields matter least; the one field your customers need from one provider usually needs a passthrough call anyway.
- **Their data flows through another processor.** The vendor sees or stores your customers' source data, so it goes in your subprocessor list and DPA ([GDPR & Privacy](/docs/compliance/gdpr#controllers-processors-and-the-dpa)).
- **Their outage is your outage** for every integration at once, and their sync latency adds to the provider's.
- **Pricing usually scales with connections:** fine at forty customers, a line item at four thousand.

My default: **build the integrations that are the product in-house, and use a unified API for the long tail of a category.** If your field service product lives or dies on its accounting sync, that adapter is core code you own end to end. If customers want "any HRIS" for a one-time employee import, a unified API is the right buy. Either way, keep your own connection record and crosswalk, so moving a provider in-house later is an adapter swap, not a migration. Multi-step jobs that wait on the provider fit a [workflow engine](/docs/building-blocks/workflows).

## Checklist

- **One connection record per tenant and provider account,** with a status, a reason and last-success timestamps.
- **Authorization code with PKCE (`S256`)** and a `state` bound to the tenant; record the scopes actually granted.
- **Tokens encrypted with envelope encryption,** bound to the connection, decrypted in one place, revoked on disconnect.
- **Single-flight refresh** per connection, ahead of expiry; save rotated tokens before anything else; `invalid_grant` means reconnect.
- **Health in the product:** reconnect banners, admin notification once, freshness alerts.
- **Webhooks plus a cursor poll,** with full resync as the recovery path, all through one idempotent upsert by external ID.
- **A budget per connection** under their published limit, `Retry-After` honored, interactive work first.
- **Verify every provider's webhooks with its own scheme,** store raw events in an inbox, fetch the current object.
- **An adapter per provider,** external IDs in a crosswalk, field ownership decided, unknown enums tolerated.
- **Pinned API versions,** a deprecation calendar and contract tests on recorded fixtures.
- **Build the core integrations,** buy the long tail.

## References

**Specifications**

- [RFC 6749: The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749), granted scope in the token response, `invalid_grant`, and discarding a replaced refresh token
- [RFC 7636: Proof Key for Code Exchange](https://www.rfc-editor.org/rfc/rfc7636), the `S256` code challenge method
- [RFC 9700: OAuth 2.0 Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700), PKCE for confidential clients, exact redirect URI matching, refresh token rotation and revocation on reuse
- [RFC 6585: Additional HTTP Status Codes](https://www.rfc-editor.org/rfc/rfc6585#section-4), `429 Too Many Requests` and `Retry-After`
- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110#name-retry-after), `Retry-After` as an HTTP date or delay in seconds
- [IETF: RateLimit header fields for HTTP](https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/), the `RateLimit` and `RateLimit-Policy` draft and its partition keys

**Reference**

- [Google: Using OAuth 2.0 to access Google APIs](https://developers.google.com/identity/protocols/oauth2), incremental scopes, refresh token expiry and the 100-token limit
- [Microsoft Graph: Delta query overview](https://learn.microsoft.com/en-us/graph/delta-query-overview), delta and next links, replays, `@removed` tombstones, `410 Gone` resync and token lifetimes
- [Stripe: Receive events in your webhook endpoint](https://docs.stripe.com/webhooks), raw-body signature verification, quick 2xx, retries, ordering, duplicates and event API versions
- [GitHub: Best practices for using webhooks](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks), the 10-second response window and `X-GitHub-Delivery`
- [GitHub: Handling failed webhook deliveries](https://docs.github.com/en/webhooks/using-webhooks/handling-failed-webhook-deliveries), no automatic redelivery
- [HubSpot: API usage guidelines and limits](https://developers.hubspot.com/docs/developer-tooling/platform/usage-guidelines), per-account limits for OAuth apps and rate-limit headers
- [Shopify: API versioning](https://shopify.dev/docs/api/usage/versioning), quarterly versions, 12-month support and falling forward

**In practice**

- [Merge: Syncing data](https://docs.merge.dev/basics/syncing-data/), common models, sync status, and combining webhooks with polling
- [Nango: Introduction](https://nango.dev/docs/getting-started/intro-to-nango), managed auth, token refresh and syncs across many APIs
