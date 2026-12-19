+++
title = "SDK Design"
description = "When to ship client libraries, generated versus hand-written, and the behavior every SDK should build in: retries, idempotency, pagination and errors."
category = "API Design"
order = 710
tags = ["api", "sdk", "clients", "developer-experience"]
+++

An SDK is where your API's conventions reach the developer or get lost. [Retry rules](/docs/architecture/retries-and-timeouts), [idempotency keys](/docs/requests/idempotency) and [pagination links](/docs/requests/pagination) are all documented, and busy developers half-implement each under deadline. A good SDK implements them once, correctly, for everyone; a bad one adds bugs between the developer and a fine API.

## When to Ship One

Ship SDKs when integrations are many and mistakes expensive: a payments API, where a naive retry without a key double-charges, or any API where correct pagination and error handling take real code. Otherwise each integrator rebuilds the same client, and most get the edge cases wrong.

Don't, or not yet, when the API is small and stable, consumers are few, or plain HTTP is easy. Each SDK is a product per language, with releases, a changelog, support questions and dependency upgrades. Three languages kept current beat seven left to rot: a stale SDK is worse than none, pinning people to old behavior you can't change.

## Generated, Hand-Written, or Both

| Approach | Strength | Weakness |
| -------- | -------- | -------- |
| Generated from the OpenAPI document | Every endpoint, always in sync with the spec | Reads like the spec, not like the language; edge behavior is whatever the generator does |
| Hand-written | Idiomatic, ergonomic, deliberate behavior | Drifts from the API; every new endpoint is manual work in every language |
| Generated core, hand-written layer | Coverage and sync from generation, ergonomics where they matter | Two layers to understand and test |

I use the hybrid: generate types and request plumbing from the [OpenAPI document](/docs/api) so nothing drifts, and hand-write the thin layer developers touch (retries, pagination, errors, configuration). That's why [the spec must be complete](/docs/development/documentation#api-reference-from-openapi): generation turns every gap into a bug in every language at once.

## Idiomatic per Language

Go developers expect `context.Context` and errors as values; Python developers, keyword arguments and exceptions; TypeScript developers, promises and types precise enough to autocomplete. An SDK that looks the same everywhere feels foreign everywhere. Keep concepts consistent across languages (resources, names, behavior) and the surface native to each.

## Behavior to Build In

**Retries, with idempotency keys.** Retry only what's safe, with backoff and jitter. For `POST`, generate an `Idempotency-Key` once per logical call and reuse it on every retry: the only way a retry after a timeout can't create a second payment. Keep the default count small (AWS's SDKs default to three attempts in total), and let callers pass their own key so a retry across process restarts stays one operation.

**Timeouts.** Every call gets a default timeout, configurable per client and per call. An SDK that can hang forever passes the hang to every app built on it.

**Pagination that follows `Link`.** An iterator following `rel="next"` lets `for payment in client.payments.list()` walk everything without touching a cursor. It follows the server's URL instead of rebuilding one, so the server can change pagination without breaking SDK users.

**Typed errors that carry the `Request-Id`.** Map the [error format](/docs/requests/error-responses) to typed errors (validation, not found, rate limited, conflict, server) so callers branch on type, not strings, and put the field errors, status and `Request-Id` on each. The Request-Id turns "it failed" in a support ticket into a findable log line.

**Identity in the `User-Agent`.** Send the SDK's name and version and the language's, so a bug in the API's logs shows which release sends the malformed request and who needs to upgrade.

## Versioning

An SDK has two versions: its own and the API's. It follows [SemVer](https://semver.org/) on its own surface, so a renamed method is a major release. Each release also pins the dated API version current when it shipped and sends it as `Api-Version` on every call. Upgrading the SDK is then how a customer opts into newer API behavior, as with Stripe ([Versioning & Deprecation](/docs/api-design/versioning)). Let callers override the API version per client, and note in the changelog which version each release pins.

## Testing

Test the hand-written layer against behavior, not mocks of your own code: a real test environment or recorded responses (vcrpy records real HTTP interactions once and replays them) for each scenario that matters: a retry after a timeout reuses the key, a `429` honors `Retry-After`, pagination reaches the end, every error type maps. Contract tests from the OpenAPI document run in CI, so a spec change that breaks generation fails before release ([Testing Strategy](/docs/quality/testing)).

## Deprecation

Deprecate in the SDK as the API does on the wire: mark the method deprecated in the language's own mechanism, naming the replacement, keep it working for a stated window, and remove it only in a major release. Log the API's `Deprecation` and `Sunset` headers as warnings, so developers learn of a retirement before the `410`, not from it.

## References

**Specifications**

- [Semantic Versioning 2.0.0](https://semver.org/), what major, minor and patch promise for the SDK's own surface

**Reference**

- [MDN: User-Agent](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/User-Agent), identifying the SDK and its version on every request
- [OpenAPI Generator](https://openapi-generator.tech/), generating clients from an OpenAPI document
- [vcrpy](https://vcrpy.readthedocs.io/), recording real HTTP interactions and replaying them in tests

**In practice**

- [Azure SDK: General guidelines](https://azure.github.io/azure-sdk/general_introduction.html), idiomatic, consistent, approachable, diagnosable and dependable as design principles
- [AWS SDKs: Retry behavior](https://docs.aws.amazon.com/sdkref/latest/guide/feature-retry-behavior.html), three attempts by default, exponential backoff with full jitter and a retry budget
- [Stripe: SDK versioning](https://docs.stripe.com/sdks/versioning), semantic versioning for the SDK and the API version pinned per release
- [Stripe: Advanced error handling](https://docs.stripe.com/error-low-level), SDKs that generate idempotency keys and retry automatically
