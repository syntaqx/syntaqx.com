+++
title = "Mobile Releases"
description = "Shipping mobile apps when you can't roll back: release trains, phased rollouts, flags, minimum versions, health gates, signing, beta tracks and OTA rules."
category = "Delivery"
order = 2307
tags = ["mobile", "ios", "android", "release", "delivery"]
+++

[Continuous deployment](/docs/delivery/ci-pipelines) assumes a fix reaches every user within minutes. [Mobile apps](/docs/frontend/mobile-apps) break that: releases pass store review, users install when they like, and a build on a phone can't be taken back. The version you shipped two years ago is still calling your API. So mobile is the clearest case for continuous *delivery*: CI, automated tests and a releasable main branch, with a deliberate, gated release to users. The practices here make that release boring and win back as much rollback ability as possible.

## What's Different

Four constraints shape everything:

- **No rollback.** You can stop a rollout, but users who updated keep the bad build until you ship a new one. The fix is always forward, through review again.
- **Review latency.** Every binary passes store review, usually fast but never guaranteed, so a hotfix has a lead time you don't control.
- **Version fragmentation.** Users update slowly, some never. Your backend serves every version in the wild at once.
- **The binary is public.** Anything compiled in, including API keys and feature logic, can be extracted. The client is untrusted, as on the web.

Apps that work offline carry a local database and a queue of unsynced work across all those versions; see [Offline-First Sync](/docs/building-blocks/offline-sync).

## Release Trains

Ship on a fixed schedule, weekly or every two weeks, whatever's ready. On cut day a release branch is created from main; what's merged goes, the rest waits for the next train. Releasing when a feature is done sounds more responsive and works worse: big features hold releases hostage, releases grow riskier as they wait, and nobody can predict when a fix reaches users. A train keeps releases small and predictable, and ends the debate about waiting for one more thing.

What makes trains work:

- **Main is always releasable.** Unfinished work merges behind [feature flags](/docs/delivery/feature-flags), switched off, so half-done features never block the cut.
- **The release branch takes fixes only,** landed on main first and cherry-picked, so the next train never loses them.
- **The cut is automated.** Version bump, changelog, build, signing and beta upload run in CI from one trigger. A release that needs someone's laptop waits for that person.
- **One release owner per train**, rotating, who watches health metrics and makes the go/no-go call on each stage.

## Beta Tracks

Every build goes to testers before the public:

- **TestFlight (iOS):** up to 100 internal testers from your team and up to 10,000 external testers, whose builds pass a beta review first. A build can be tested for up to 90 days.
- **Google Play testing tracks:** internal testing (up to 100 testers, available within minutes), closed testing for invited groups, and open testing that anyone can join from the store listing.

Use them as stages: internal testers get every cut the day it's made, and a wider group gets it for a few days before public release. Employees dogfooding on their own phones catch more than any test plan.

## Phased Rollouts

Both stores can release to a fraction of users first; use it every time.

**App Store phased release** runs over seven days at 1%, 2%, 5%, 10%, 20%, 50% and 100% of users with automatic updates turned on. It can be paused (up to 30 days in total). Two caveats: it only governs automatic updates, so anyone can still download the new version manually, and pausing stops the spread without removing the build from anyone who has it.

**Google Play staged rollouts** go to the percentage you choose and stay until you increase it. Halting stops new users from receiving that version, and you can resume later. Users who have it keep it.

The playbook:

1. Release to the smallest stage.
2. Watch [release health](#release-health-gates) against the previous version, on the same metrics, long enough to see real usage (a day is a reasonable minimum at low percentages).
3. Advance only when the gates pass. On any regression, halt, fix forward, and start the new build from the first stage.

It's the mobile [canary](/docs/delivery/deployment-strategies), except halting limits the damage without undoing it.

## Flags and Remote Config Are Your Rollback

You can't roll back a binary, so move the risk out of it. Every significant feature ships dark behind a [feature flag](/docs/delivery/feature-flags), turned on separately from the release:

- **Binary and feature rollouts are independent.** The build reaches 100% with the feature off; then the feature rolls out by percentage, platform and app version, with its own metrics.
- **Kill switches for anything risky:** a new checkout flow, a third-party SDK, a local data migration. Turning one off takes seconds and no review.
- **Remote configuration for values that change:** timeouts, polling intervals, copy, limits. A binary to change a number is a week of latency.
- **Flags default safely offline.** The app must start and work without the flag service, on last known values or conservative defaults. Never block launch on fetching flags.
- **Target by app version.** A feature needing a fix from build 4.12 is enabled only for `>= 4.12`, and the flag system must express that.

Old binaries keep their flag checks forever, so the server serves a removed flag's value until those versions are gone.

## Every Version Is Still Out There

On the web, client and server deploy together. On mobile, your API serves today's app, last month's, and a two-year-old one someone never updated. Design for it:

- **API changes are backward compatible,** per [Versioning & Deprecation](/docs/api-design/versioning): add fields; never remove or repurpose one a supported version reads. Clients ignore unknown fields and handle unseen enum values.
- **Send the app version on every request** to measure who uses what, target flags, and decide when an old path can go.
- **Server-driven behavior where it's cheap**: option lists, copy, simple layouts, eligibility rules, all fixable without a release. Don't overdo it; a fully server-driven UI is a browser engine you build and test yourself.

### Minimum Supported Versions and Forced Upgrades

Eventually a version must stop working: a security fix that needs the client, an API you need to remove. Build the mechanism early; added later, it only reaches users who already updated.

- **A version check at launch** against a server-provided policy: a minimum supported version (below it, block with an upgrade screen linking to the store) and a recommended version (below it, a dismissible prompt).
- **Use the hard block rarely.** It's mobile's only real rollback for a dangerous build: keep it for security and data-integrity problems, and versions down to a sliver of users.
- **Publish a support window,** such as "the last 12 months of releases," so the API team knows what must keep working. It also lets old APIs go: raise the minimum past the releases that call one, then sunset it ([Retiring Old App Versions and APIs](/docs/quality/cross-platform-testing#retiring-old-app-versions-and-apis)).
- **The block screen must work on every old version.** Its contract (an endpoint, a response shape) is the one API you can never change.

## Release Health Gates

Rollout decisions depend on per-release crash and error reporting (Crashlytics, Sentry and similar). The core metric is **crash-free sessions** (or users): the share of sessions not ending in a crash, by app version. Gate stages on numbers set before the release, not impressions of a dashboard:

- **Crash-free sessions** for the new version at or above the previous version's, within a small tolerance. The absolute number varies by app; what matters is no regression.
- **App-not-responding rate and launch time** on Android, hangs and launch time on iOS, compared to the previous version.
- **Key business events** (logins, checkouts, sends) per session, against the previous version. A build that silently breaks checkout without crashing fails here.
- **Backend error rates for requests from the new version.**

Upload symbol files (dSYMs, ProGuard/R8 mappings) from CI for every build; an unsymbolicated crash report is a stack of addresses.

## Signing and Reproducible Builds

Signing proves a build came from you, and losing the keys is one of the few mobile mistakes no release can fix.

- **Builds and signing happen in CI**, never on a laptop, with signing material in CI's secret store or a managed signing service, readable only by the release job.
- **On Android, use Play App Signing**, which is required for new apps. Google holds the app signing key; you hold an upload key, which can be reset if lost or compromised. Lose a self-managed signing key and you can never update that app again.
- **On iOS, manage certificates and provisioning profiles centrally** (fastlane match or the platform's automatic signing in CI), not per developer, and know their expiry dates in advance.
- **Pin and lock everything the build uses** (toolchains, [lockfiles](/docs/development/dependencies), build images), so the release tag reproduces its build and no dependency change slips in between beta and store.
- **The store build is the beta build.** Promote the exact binary testers validated; a rebuild is a new, untested artifact.

## Hotfixes

A bad release gets the train's process, compressed:

1. **Halt the rollout** and turn off any flag that contains the damage. Most incidents end here.
2. **Fix on main**, cherry-pick to the release branch, and cut a patch version (`4.12.1`). Don't bundle anything else.
3. **Run the same pipeline**: tests, beta track, phased release. Shorten stages, don't skip them; a rushed hotfix that crashes is worse than the original bug.
4. **Request expedited review** only for real emergencies. Apple offers it, and it works best when rarely asked for.
5. **Write the [postmortem](/docs/operations/incident-response)**, especially why no flag or gate caught it.

## Over-the-Air Updates, Within the Rules

Frameworks running JavaScript or other interpreted code (such as React Native with Expo's EAS Update) can download new code and assets without a store release. My rule: OTA updates fix bugs and store releases ship features, because changing what the app does beyond what reviewers saw belongs in a reviewed binary.

That's what the stores require. Apple's App Review Guideline 2.5.2 says apps may not download or execute code that introduces or changes features or functionality; Guideline 4.7 carves out specific cases like HTML5 and JavaScript mini apps and games, each with its own requirements. Google Play's policies are similar in spirit, and Expo's documentation says updates must follow the App Store and Play Store guidelines.

Native code changes always need a binary, so tie each update to the native runtime version it was built for. OTA updates get the same staging and health gates; they're the one part of mobile you can roll back.

## References

**Reference**

- [Apple: Release a version update in phases](https://developer.apple.com/help/app-store-connect/update-your-app/release-a-version-update-in-phases/), the seven-day 1% to 100% schedule, automatic updates only, pausing
- [Apple: TestFlight](https://developer.apple.com/testflight/), internal and external testers, and review for external builds
- [Apple: TestFlight overview](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/), builds testable for up to 90 days
- [Apple: App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/), 2.5.2 on downloaded code and 4.7 on mini apps and games
- [Google Play: Release app updates with staged rollouts](https://support.google.com/googleplay/android-developer/answer/6346149), choosing percentages, halting and resuming
- [Google Play: Set up an open, closed, or internal test](https://support.google.com/googleplay/android-developer/answer/9845334), testing tracks and their limits
- [Android: Sign your app](https://developer.android.com/studio/publish/app-signing), Play App Signing and upload key resets
- [Expo: EAS Update](https://docs.expo.dev/eas-update/introduction/), what can ship over the air, and following store guidelines
- [Expo: Runtime versions](https://docs.expo.dev/eas-update/runtime-versions/), matching updates to compatible native builds

**In practice**

- [Sentry: Release health](https://docs.sentry.io/product/releases/health/), crash-free sessions and users per release
- [Firebase Crashlytics](https://firebase.google.com/docs/crashlytics), realtime crash reporting for mobile apps
- [Reproducible Builds](https://reproducible-builds.org/), why the same source should produce the same binary
