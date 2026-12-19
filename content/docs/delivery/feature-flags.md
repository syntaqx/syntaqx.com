+++
title = "Feature Flags & Progressive Rollout"
nav_title = "Feature Flags"
description = "Separating deploy from release: flag types and lifetimes, OpenFeature for vendor-neutral evaluation, percentage and canary rollouts, kill switches, and cleanup."
category = "Delivery"
order = 2303
tags = ["process", "feature-flags", "deployment", "reliability"]
aliases = ["feature-flags", "engineering/feature-flags"]
+++

Feature flags separate deploying code from releasing a feature: code ships dark, turns on for a few users, then everyone, and turns off in seconds if something goes wrong. That makes [continuous deployment](/docs/delivery/ci-pipelines) safe, because unfinished work can [merge to trunk](/docs/development/repositories#trunk-based-development) and deploy daily unseen.

The cost: every flag is a branch in production that tests may not cover, and old flags are the most dangerous. In 2012, Knight Capital deployed trading code that [repurposed a flag](https://www.sec.gov/litigation/admin/2013/34-70694.pdf) once used by functionality retired years earlier. One server never got the new code, the flag woke the old code there, and in about 45 minutes the firm lost over $460 million. The dead code should have been deleted with its flag.

## Flag Types

A flag hiding a half-built feature and one that sheds load in an incident have different owners, lifetimes and failure modes, so every flag gets a type at creation ([Pete Hodgson's categories](https://martinfowler.com/articles/feature-toggles.html)):

| Type | Purpose | Lifetime | Who flips it |
| ---- | ------- | -------- | ------------ |
| Release | Hide unfinished or unreleased work | Days to weeks | Engineering |
| Experiment | A/B tests | Until the result is in | Product |
| Ops | Kill switches, load shedding, failover | Long-lived, by design | On-call |
| Permission | Betas, previews, early access for named customers | Long-lived | Product |

Release flags must die: they exist to get one change safely to 100%, and every week past that is a code path nobody exercises. Ops and permission flags stay, so they're product configuration, documented and tested like it. What a customer gets because of their plan isn't a flag: it has a contract, an end date and limits behind it, so it belongs in [entitlements](/docs/building-blocks/entitlements), which a flag may enforce but shouldn't record.

## OpenFeature

A codebase calling a vendor's SDK in two hundred places can't leave without touching all two hundred. So evaluation goes through [OpenFeature](https://openfeature.dev/), the CNCF's vendor-neutral API, with the vendor behind it as a provider. The cost, a thin abstraction and occasionally waiting on a vendor-specific feature, is cheap next to a migration.

```go tab="Go"
client := openfeature.NewDefaultClient()

useNewRouting, _ := client.BooleanValue(ctx, "processor-routing-v2", false,
	openfeature.NewEvaluationContext(merchantID, map[string]any{"country": "DE"}))
```

```rust tab="Rust"
let client = OpenFeature::singleton().await.create_client();

let context = EvaluationContext::default()
    .with_targeting_key(merchant_id)
    .with_custom_field("country", "DE");
let use_new_routing = client
    .get_bool_value("processor-routing-v2", Some(&context), None)
    .await
    .unwrap_or(false);
```

```ts tab="Node.js"
const client = OpenFeature.getClient();

const useNewRouting = await client.getBooleanValue("processor-routing-v2", false, {
  targetingKey: merchantId,
  country: "DE",
});
```

- **The provider is swappable.** A hosted service, a config file, or an in-memory provider in tests, behind the same calls.
- **Always pass a safe default.** If the flag service is unreachable, the code takes the default, so make it the old, known-good behavior.
- **Evaluate once per request** and pass the result down. A flag that flips mid-request produces half-old, half-new behavior.

## Progressive Rollout

Tests prove the code does what you expected; only production proves the expectations right. A progressive rollout limits who finds out the hard way:

1. **Internal:** employees and test accounts.
2. **[Canary](https://sre.google/workbook/canarying-releases/):** 1% of traffic, or a few low-risk customers, watched against the [SLOs](/docs/operations/slos).
3. **Ramp:** for example 5%, 25%, 50%, 100%, with a pause at each step long enough to see real traffic.
4. **Done:** the flag is removed and the old path deleted.

- **Bucket by a stable key** (`targetingKey`: the account or merchant ID), so each customer's experience doesn't flip between requests.
- **Define the abort criteria before you start.** "Authorization rate drops more than 1 point" or "p99 latency up 20%", not "if it looks bad". Halfway through, everyone wants it to succeed, and a vague criterion bends.
- **Ramp during working hours,** when the people who can fix it are awake.

## Kill Switches

Every risky integration has an ops flag that turns it off and falls back to something safe: disable a new processor route, stop a backfill, shed non-critical work. Kill switches:

- Are listed in the service's [runbooks](/docs/operations/on-call), with what flipping them does.
- Take effect in seconds, without a deploy.
- Are tested regularly. A kill switch that's never been flipped is a hypothesis.

## Remote Config

Remote config is the same mechanism carrying values instead of booleans: timeouts, polling intervals, limits, prices, copy, a drop rate, menu order. Unity pitches its service as a way "to tune your game design without deploying new versions of your application"; Firebase Remote Config does the same for apps. It's the fastest way to change production behavior, a deploy that skips most of a deploy's safety, so it needs that discipline back:

- **Typed and validated before publish.** Every key has a schema: a type, bounds and allowed values (a rate between 0 and 1, a timeout above zero, a known enum). A typo in a JSON value can take a system down as surely as a bad build, so your own service should reject schema failures in the API, not just the UI (Firebase's console validates values against a declared parameter type).
- **Versioned, with rollback as a new version.** Every published change is a version with an author, a timestamp and a reason, and services report their config version in telemetry, so "what was live at 14:02?" has an answer. Firebase keeps up to 300 versions per template and records who published each; rolling back from version 10 to version 6 creates version 11, so history only moves forward.
- **Targeting with a defined precedence.** Values vary by platform, app version, region, tenant or percentage, with the same stable bucketing as a flag. When several conditions match, exactly one must win; Firebase uses the highest-priority condition. Ambiguous precedence turns every incident into an argument about which value a client got.
- **Defaults in the code, the last good value in a cache.** The client ships built-in defaults and caches the last validated config, so a config service outage degrades to yesterday's values, never a blank screen or blocked launch. Firebase's guidance is to "set in-app default parameter values so that your app always behaves as expected" ([Mobile Releases](/docs/delivery/mobile-releases#flags-and-remote-config-are-your-rollback)).
- **Applied at a defined moment.** Fetch and activate are separate steps. Activate at startup or a natural boundary (the next session, job or match), not mid-interaction; Firebase's loading strategies include fetching now and activating on next load for that reason. A value changing halfway through a request or checkout is the half-old, half-new behavior flags avoid by evaluating once.
- **Reviewed like code for risky keys.** Changes touching money, safety or capacity need an approver and a staged percentage rollout first, watched against the same abort criteria as a feature.

Remote config isn't for legal or dated business rules with sources and effective dates; those are [rules as data](/docs/building-blocks/rules-as-data). Nor is it a secret store: anything a client can fetch, a user can read ([Environments & Configuration](/docs/operations/environments#configuration)).

## Cleanup

Removing a flag is never urgent until it is, so cleanup can't rely on memory:

- **Every release flag gets an owner and an expiry date** at creation.
- **Expired flags fail a check.** CI or a weekly report lists flags past their date, and the owner removes them.
- **Removal is part of the feature.** The ticket isn't done until the flag and its dead code are gone. Never repurpose an old flag: retire it and create a fresh one.
- **Changes are audited:** who flipped what, when and why, because a flip is a production change. See [Environments & Configuration](/docs/operations/environments).

## References

**Specifications**

- [OpenFeature Specification](https://openfeature.dev/specification/), the vendor-neutral evaluation API

**Reference**

- [Firebase: Remote Config templates and versioning](https://firebase.google.com/docs/remote-config/templates), 300 stored versions, who published each, and rollback as a new version
- [Firebase: Remote Config parameters and conditions](https://firebase.google.com/docs/remote-config/parameters), condition priority, in-app defaults and typed values validated in the console
- [Firebase: Remote Config loading strategies](https://firebase.google.com/docs/remote-config/loading), in-app defaults, activating on next load and avoiding mid-session UI changes
- [Unity: What is Remote Config](https://docs.unity.com/ugs/en-us/manual/remote-config/manual/WhatsRemoteConfig), tuning without new versions, key-value settings and overrides that target players

**In practice**

- [SEC: Knight Capital Americas LLC order (2013)](https://www.sec.gov/litigation/admin/2013/34-70694.pdf), the repurposed flag and the $460 million loss
- [Pete Hodgson: Feature Toggles](https://martinfowler.com/articles/feature-toggles.html), flag categories and lifetimes
- [Google SRE Workbook: Canarying Releases](https://sre.google/workbook/canarying-releases/), canary rollouts watched against SLOs
