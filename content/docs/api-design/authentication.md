+++
title = "API Authentication"
nav_title = "Authentication"
description = "How API callers prove who they are: prefixed, hashed API keys, restricted by default, OAuth 2.0 for delegated access, scopes, and 401 vs 403 vs 404."
category = "API Design"
order = 304
tags = ["api", "authentication", "oauth", "security"]
aliases = ["api-authentication"]
+++

Authentication answers "who is calling?"; [authorization](/docs/security/authorization) answers "are they allowed to do this?". They fail differently, so keep them separate in code, status codes and error messages. Most API breaches are authorization bugs, a valid credential reaching data it shouldn't, not broken cryptography ([API Security](/docs/security/api-security)). This doc covers the credential programs use to call an API; people signing in are in [Authentication & Sessions](/docs/security/authentication) and [SSO & Identity Federation](/docs/security/sso-and-federation).

## Credentials Go in the Authorization Header

```http
GET /payments
Authorization: Bearer sk_live_4f2a9c...
```

- **Never in the URL.** Query strings land in access logs, proxy logs, browser history and `Referer` headers, none of which you control. [RFC 6750](https://datatracker.ietf.org/doc/html/rfc6750) says bearer tokens "SHOULD NOT be passed in page URLs".
- **Not in a cookie,** for a server-to-server API. Browsers attach cookies automatically, which makes CSRF possible; a server-called API gains nothing and inherits the risk.
- **HTTPS only.** Reject a credential sent over plain HTTP and treat it as leaked, because it was.

## API Keys

For one server calling another as itself, a long-lived API key is simplest. Keys go wrong in the details.

### Prefixes Say What a Key Is

| Prefix | Type | Safe to expose |
| ------ | ---- | -------------- |
| `pk_live_`, `pk_test_` | Publishable: identifies the account, can only create tokens | Yes |
| `rk_live_`, `rk_test_` | Restricted: only the permissions it was granted | No |
| `sk_live_`, `sk_test_` | Secret: full access | No |

A prefix pays off three ways. Whoever finds a key in a log sees whether it's live and how bad the leak is. Secret scanners match by pattern, so a distinctive prefix gets a leaked key revoked within minutes of a public push. And live infrastructure can refuse a test key before any lookup. Stripe's keys and GitHub's tokens (`ghp_`, `gho_`) work this way.

### Restricted by Default

A leaked full-access secret key is the worst case, so new integrations get **restricted keys** with only the permissions they need, and full access must be justified. An integration that only creates refunds can't read your customer list when its key shows up in a pastebin.

### Store a Hash, Show the Key Once

The API only needs to recognize a key, never read it back. Store a hash and show the plaintext once, at creation.

- **Plain SHA-256 is right here,** unlike for passwords. Slow hashes like bcrypt exist because passwords are guessable; a random 32-byte key isn't, so a fast hash is as safe and adds no latency.
- **Look up by prefix, compare in constant time.** Store a short non-secret identifier with the hash for indexed lookups, then compare hashes in constant time so timing doesn't leak how much of a guess was right.
- **Show the prefix plus the last four characters** in dashboards (`sk_live_...9c3e`), saved at creation, so people can tell keys and their types apart.

## OAuth 2.0 for Delegated Access

When a third-party app acts on someone's account, don't ask for their API key. A pasted key is all-or-nothing, never expires, and can't be revoked for one app without breaking the rest. [OAuth 2.0](https://datatracker.ietf.org/doc/html/rfc6749) issues each app its own scoped, revocable token:

| Situation | Grant |
| --------- | ----- |
| A user authorizes an app to act for them | Authorization code with [PKCE](https://datatracker.ietf.org/doc/html/rfc7636) |
| A service calls another service as itself | Client credentials |
| A device without a browser (a CLI, a TV) | [Device authorization](https://datatracker.ietf.org/doc/html/rfc8628) |

The [OAuth security BCP](https://datatracker.ietf.org/doc/html/rfc9700) retires the implicit grant (leaks tokens through redirects) and the password grant (trains users to type passwords into third-party apps). Access tokens live minutes to an hour, and refresh tokens rotate on every use, so a stolen one dies when the legitimate client next uses it.

## Scopes

Every credential carries the smallest set of permissions it needs.

- Scopes are `resource:action`: `payments:read`, `payments:write`, `refunds:write`, readable in a consent screen and a log.
- `write` doesn't imply `read`. A webhook relay that only creates objects shouldn't list them.
- Check every request against the credential's scopes, and let the owner see each credential's scopes.

## 401, 403 or 404

| Situation | Status | Header |
| --------- | ------ | ------ |
| No credential | `401` | `WWW-Authenticate: Bearer realm="api"` |
| Credential malformed, expired or revoked | `401` | `WWW-Authenticate: Bearer error="invalid_token"` |
| Valid credential, missing scope | `403` | `WWW-Authenticate: Bearer error="insufficient_scope", scope="refunds:write"` |
| Valid credential, resource belongs to someone else | `404` | None |

`401` means "I don't know who you are" and must say how to authenticate with `WWW-Authenticate`. `403` means "I know who you are, and you can't do this"; the scope hint says what to request.

The last row matters most. A `403` for another account's resource confirms it exists, so an attacker iterating IDs learns which are real. Return `404`, identical to an ID never issued, as GitHub does for private repositories.

Error bodies use the standard [error format](/docs/requests/error-responses), name the missing permission, and never say which part of a credential was wrong:

```json
{ "message": "This API key does not have the refunds:write permission." }
```

## Rotation

Every credential must be replaceable without downtime, because one day it will need replacing in a hurry. Where keys live and how secrets reach services is in [Environments & Configuration](/docs/operations/environments).

- **Overlap.** A rotated key works for a grace period while deployments pick up the new one. I use up to 7 days: long enough for a weekly deploy cycle, short enough that a leaked key doesn't linger. Stripe's rolling keys allow the same window.
- **Expire on evidence.** Retire the old key once its traffic has been at zero for a while, not on a timer.
- **Rotate on departure.** When someone with access leaves or changes roles, rotate the keys they could see.
- **Show last use.** Show when and from where each key was last used, so forgotten keys get deleted before they leak.

## References

**Specifications**

- [RFC 6750: OAuth 2.0 Bearer Token Usage](https://datatracker.ietf.org/doc/html/rfc6750), the `Authorization: Bearer` header and `WWW-Authenticate` errors
- [RFC 6749: The OAuth 2.0 Authorization Framework](https://datatracker.ietf.org/doc/html/rfc6749), grants and tokens
- [RFC 7636: PKCE](https://datatracker.ietf.org/doc/html/rfc7636), protecting the authorization code grant
- [RFC 8628: OAuth 2.0 Device Authorization Grant](https://datatracker.ietf.org/doc/html/rfc8628), sign-in for devices without a browser
- [RFC 9700: OAuth 2.0 Security Best Current Practice](https://datatracker.ietf.org/doc/html/rfc9700), why the implicit and password grants are out
- [RFC 9110: HTTP Semantics, 401](https://datatracker.ietf.org/doc/html/rfc9110#name-401-unauthorized), `WWW-Authenticate` on every `401`

**Reference**

- [MDN: HTTP authentication](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Authentication), the challenge and response framework
- [MDN: WWW-Authenticate](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/WWW-Authenticate), the header sent with every `401`

**In practice**

- [Stripe: API keys](https://docs.stripe.com/keys), key prefixes, restricted keys and rolling keys
- [GitHub: Behind GitHub's new authentication token formats](https://github.blog/engineering/platform-security/behind-githubs-new-authentication-token-formats/), prefixed tokens that secret scanners can find
- [GitHub REST API: Troubleshooting](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api), returning `404` instead of `403` so private resources aren't confirmed
