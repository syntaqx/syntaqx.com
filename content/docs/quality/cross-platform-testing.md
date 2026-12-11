+++
title = "Visual & Cross-Platform Testing"
nav_title = "Visual & Cross-Platform"
description = "A browser and device matrix from real usage with support tiers and version floors, desktop OS differences, device clouds, mobile checks and visual regression."
category = "Quality"
order = 1057
tags = ["quality", "testing", "visual-regression", "browsers", "mobile"]
+++

Functional tests prove the button works. They don't notice that it's now white on white, hidden behind the cookie banner on a small phone, or two lines tall in German. Visual and cross-platform testing covers how the product looks and behaves across the browsers, devices, sizes and languages people actually use, and the trick is covering enough of that space without a matrix so large nobody can keep it green.

## Visual Regression Testing

A visual test renders a page or component, takes a screenshot, and compares it pixel by pixel with an approved baseline. Any difference beyond a tolerance fails the test and shows a diff image. It catches what assertions can't: a CSS change that shifts layout three screens away, a z-index regression, a token change that alters every button.

Two ways to run it:

- **In the test runner.** Playwright's [`toHaveScreenshot`](https://playwright.dev/docs/test-snapshots) writes a baseline on the first run and compares against it afterwards; baselines live in the repository next to the test, one per browser and platform. Free, local, and everything is in the pull request.
- **A hosted service.** [Chromatic](https://www.chromatic.com/) (from the Storybook team) and [Percy](https://www.browserstack.com/docs/percy/overview/visual-testing-basics) render snapshots in the cloud, across browsers and widths, and give reviewers a web UI to approve or reject each change. You pay for consistent rendering and a review workflow you don't have to build.

My default: Playwright screenshots for a handful of key pages when the team already uses Playwright, and a hosted service once there's a component library with hundreds of states, where the review UI pays for itself.

## Keeping Visual Diffs Deterministic

A visual test is the flakiest kind of test there is unless the rendering is pinned. Playwright's own docs warn that rendering varies with the host OS, its version and settings, the hardware and headless mode, and tell you to compare only against baselines made in the same environment.

- **Render in a pinned container.** Generate and compare baselines in one container image, pinned to an exact version (Playwright [recommends pinning its image](https://playwright.dev/docs/docker)), on CI and on any developer machine that updates baselines. A baseline made on a Mac and compared on Linux fails on font smoothing alone.
- **Fonts are the usual culprit.** Ship the web fonts with the app or install them in the image, and wait for them to load before the screenshot. A fallback font for one frame produces a diff that has nothing to do with your change.
- **Freeze motion and time.** Disable animations and hide the text caret (both are `toHaveScreenshot` options), inject a fixed clock, and seed any random data, per [deterministic fixtures](/docs/quality/testing#deterministic-fixtures).
- **Mask what's dynamic.** Timestamps, avatars, ads, maps and live counters get masked (the `mask` option paints a box over them) or replaced with fixtures. Masking one element is better than loosening the whole comparison.
- **Keep thresholds tight.** `threshold` tolerates color differences per pixel and `maxDiffPixels` or `maxDiffPixelRatio` tolerate a count. My rule: a small pixel tolerance to absorb anti-aliasing, never a ratio large enough to hide a moved border or a missing icon. If a test needs a big tolerance to pass, the environment isn't pinned yet.
- **Move the mouse away.** Hover states end up in the screenshot.

### Reviewing Diffs

A visual diff is a code review artifact, not a test result to clear. Updated baselines ship in the same pull request as the change that caused them, and the reviewer looks at each one: an intended change gets approved, anything else is a bug. The failure mode is the same as for [snapshot tests](/docs/quality/automated-testing#snapshot-tests): once "update all baselines" is a reflex, the suite asserts nothing. If a change legitimately touches hundreds of screenshots (a new font, a token change), that is a pull request of its own, reviewed by sampling, with nothing else in it.

## Component or Full Page

- **Component-level visual tests** render each component state in isolation, usually from [Storybook](https://storybook.js.org/docs/writing-tests/visual-testing) stories, where every story becomes a test. They're fast, they cover states that are hard to reach in the full app (error, empty, loading, very long text), and a diff points at one component.
- **Full-page tests** catch what only appears in composition: layout, spacing between components, stacking, a global style leaking in. They're slower and more fragile, because every page has more dynamic content.

My default: component tests for the design system and shared components, every state, and full-page screenshots only for a few pages per critical journey, at each breakpoint. Don't screenshot every page of the app; the review burden grows faster than the coverage.

## Choosing the Browser and Device Matrix

Testing "every browser" is impossible and testing only the one on your laptop is negligent. Build the matrix from data.

- **Start from real usage.** Pull browser, OS, device class and viewport from your [product analytics](/docs/telemetry/product-analytics), weighted by sessions and, if it differs, by revenue or key conversions. A browser with 2% of sessions and 10% of purchases is not a 2% browser. Global market-share tables are a fallback for a product that hasn't launched yet.
- **Test engines, not brands.** Chrome, Edge, Opera and Samsung Internet are all Chromium; Safari is WebKit; Firefox is Gecko. Three engines cover most of the behavior differences, which is why Playwright tests [Chromium, Firefox and WebKit](https://playwright.dev/docs/browsers). Its WebKit build tracks upstream WebKit rather than shipping Safari, so a small real-Safari pass still belongs in the matrix.
- **iOS is its own case.** On iOS, App Store [guideline 2.5.6](https://developer.apple.com/app-store/review/guidelines/#2.5.6) requires browsers to use WebKit, with entitlements for alternative engines only in specific regions. Chrome on an iPhone mostly renders like Safari, not like Chrome on Android.
- **Write the matrix down,** with tiers, and revisit it quarterly from the same analytics. A supported list nobody updates drifts until it supports browsers nobody uses and skips the ones they do.

### Tiers of Support

Not every combination deserves the same effort. Three tiers, each with a clear promise:

- **Full:** everything works and looks as designed. Automated functional and visual tests run on every pull request; bugs are fixed like any other bug.
- **Functional:** every journey works; minor visual differences are acceptable. Automated functional tests run on merge or nightly; visual bugs are fixed when cheap.
- **Best effort:** no known blocking bugs at release; nothing automated. Reported bugs are triaged like any other, but cosmetic issues may be closed.

My rule for placing combinations: 5% or more of sessions (or of revenue) is full, 1% to 5% is functional, under 1% is best effort, and anything with a contractual or accessibility commitment is full regardless. A sample, not a template:

| Tier | Engine | Browsers and platforms | Versions | Automation |
| ---- | ------ | ---------------------- | -------- | ---------- |
| Full | Chromium | Chrome and Edge on Windows and macOS, Chrome on Android | Latest two stable | Functional and visual, every PR |
| Full | WebKit | Safari on macOS and iOS | Latest two major | Functional and visual, every PR; real-device pass before release |
| Functional | Gecko | Firefox on Windows and macOS | Latest stable and ESR | Functional, nightly |
| Functional | Chromium | Samsung Internet on Android | Latest stable | Functional, nightly on a device cloud |
| Best effort | Any | Everything else that supports the baseline features | | None; manual on report |

Publish the tiers where support and sales can see them, and decide what the product does below the floor: a working but plain page, or a clear "unsupported browser" message, never a blank screen.

### Versions and Dropping a Browser

"Latest two" sounds precise until you count. Chrome [moved to a new stable version every four weeks](https://developer.chrome.com/blog/faster-release-cycle) in 2021, so its latest two are about two months apart; Safari ships with Apple's operating systems, so its latest two can be a year or more apart and are stuck on whatever OS a device can still run. Firefox has a regular release and an Extended Support Release (ESR) that organizations pin to, which is why ESR gets its own row. Write each tier's floor in the terms that browser actually releases in.

- **Pin the floor to features, not version numbers.** [Baseline](https://web.dev/baseline) tracks when a web feature works in all of the core browsers (Chrome, Edge, Firefox and Safari, desktop and mobile): "newly available" once it does, "widely available" when "30 months have passed since the newly interoperable date." My default floor is Baseline widely available: anything in it I use without a fallback, anything newer gets one or waits.
- **Make the build agree with the matrix.** [Browserslist](https://github.com/browserslist/browserslist) is the list your bundler, CSS tooling and polyfills read. Its `defaults` query is `> 0.5%, last 2 versions, Firefox ESR, not dead`, a reasonable start; once you have your own analytics, replace it with your own tiers so the build doesn't ship polyfills for browsers you don't support or drop syntax a supported one needs.
- **Drop a browser on purpose.** When a version falls below the functional threshold, announce the date in the support policy, watch its share and any revenue tied to it until then, and ship the below-the-floor experience (plain page or clear message) rather than letting it quietly break.

### Browserslist in Practice

- **One list, one place.** Put the queries in the `browserslist` key of `package.json` or in a `.browserslistrc` file; the README's promise is that "all tools will find target browsers automatically" from there. A second target list in a bundler or transpiler config drifts from the first.
- **Check what a query means.** `npx browserslist` prints the browsers a query resolves to, and `--coverage` reports the share of users it covers. Run both when you change the list and paste the output into the pull request, so a reviewer sees "these browsers" instead of a query string.
- **Keep the data fresh.** Queries like `> 0.5%` and `last 2 versions` are resolved against a usage database that ships in a dependency. Update it with [`update-browserslist-db`](https://github.com/browserslist/update-db) on the same schedule as other dependencies (a Dependabot group works), or the build targets last year's browsers.
- **Mirror the tiers.** Full and functional tiers belong in the query; best effort doesn't, since nobody promised it a polyfill. The test matrix and the build list then describe the same browsers.

## Publishing a Support Policy

The matrix is what I test; the support policy is what I promise. Users, support and sales read it, so it lives on a public page in plain language, written so it doesn't need an edit every time a browser ships.

- **A rule, not a version list.** "Safari 17 and later" goes stale on its own. A rolling rule stays current: "browsers that support Baseline widely available features," where [Baseline](https://web.dev/baseline) calls a feature newly available once it works in every core browser (Chrome, Edge, Firefox and Safari, desktop and mobile) and widely available when "30 months have passed since the newly interoperable date." Browserslist queries work too: `last 2 versions, not dead` (dead meaning no official support or updates for 24 months), a time window such as `last 2 years`, or `baseline widely available` itself, so the published sentence and the [build target](#browserslist-in-practice) can be the same rule.
- **Tiers, each with a bug promise.** _Fully supported_: everything works, and bugs are fixed at normal priority. _Works with a degraded experience_: core journeys work, some features fall back or are missing; anything that blocks a journey is fixed, cosmetic issues may not be. _Unsupported_: it may work, with no promise; a report is closed with a link to the policy unless it reproduces in a supported browser. Back each tier with a [test tier](#tiers-of-support) (full behind fully supported, functional and best effort behind degraded), so nothing is promised that isn't tested.
- **Mobile OS floors.** Native apps state the minimum iOS and Android versions and the app's support window, set from store requirements and your own usage ([Minimum OS Versions](/docs/frontend/mobile-apps#minimum-os-versions)). On iOS, Safari ships with the OS, so the OS floor is the mobile web floor too.
- **Enterprise customers and pinned browsers.** Managed fleets pin versions or run extended releases such as Firefox ESR. Ask during sales, write any exception into the contract with an end date, and treat it as a contractual commitment (full tier regardless of share). One customer's exception shouldn't silently widen the policy for everyone.
- **Tell users, don't block them.** Detect missing features rather than parsing user-agent strings, and show a dismissible notice that links the policy and says what won't work. Block only when the core journey can't function, and then name a browser that works. Never a blank screen.
- **Revisit on a schedule.** Review the rule with the quarterly matrix review, from the same analytics: the share of sessions and revenue outside it, and how many reports come from unsupported browsers. Announce any tightening with a date, as in [dropping a browser](#versions-and-dropping-a-browser).

My default: Baseline widely available as the published rule, three tiers on one public page, and a non-blocking notice for everything below it.

## Real Devices, Emulators and Device Clouds

- **Emulation in the browser** (Playwright's [device descriptors](https://playwright.dev/docs/emulation): viewport, user agent, touch, pixel ratio) is a desktop engine pretending. It's right for layout and responsive checks on every pull request and wrong for anything about the real device: performance, memory, keyboard behavior, safe areas, OS dialogs.
- **Simulators and emulators** run the real OS image on your hardware. Good for most functional mobile tests in CI; they still don't reproduce real performance, sensors, push notifications or manufacturer customizations.
- **Real devices** are the only truth for those, and the only place some bugs exist. Rent them rather than maintain a drawer of phones: device clouds such as [AWS Device Farm](https://docs.aws.amazon.com/devicefarm/latest/developerguide/welcome.html), [Firebase Test Lab](https://firebase.google.com/docs/test-lab) and [BrowserStack](https://www.browserstack.com/) host real, physical devices and run standard frameworks like Appium, Espresso and XCUITest against them.

My default: emulation on every pull request, simulators and emulators for the mobile suite on merge, and a real-device run of the critical journeys on the full-tier devices before each release.

### Running a Device Cloud

- **Real or virtual is a line item.** Vendors sell real physical devices and virtual ones (emulators and simulators they host) at different prices. Put only the full-tier real-device runs on physical hardware, and everything else on virtual devices or your own CI.
- **Parallel sessions are the budget.** Clouds typically sell concurrency: how many sessions run at once. A suite that takes an hour on one session takes ten minutes on six, so size the plan to the release run you need, not to the number of devices in the catalog. Playwright already [runs test files in parallel across workers and shards a suite across machines](https://playwright.dev/docs/test-parallel); the cloud plan has to keep up with that.
- **Reaching staging.** Device clouds can't see your internal network by default. A tunnel such as [BrowserStack Local](https://www.browserstack.com/docs/automate/selenium/local-testing-introduction) lets "remote browsers and devices from the BrowserStack cloud" reach "websites hosted on your internal networks," so a preview environment doesn't have to be public to be tested.
- **Treat the devices as shared.** Real devices are reused between customers. Use test accounts and synthetic data ([Test Data & Environments](/docs/quality/test-data)), never production credentials or real customer data.
- **Expect more flake.** Real devices on someone else's network add timeouts and device-side failures that local runs don't have. Retry once for infrastructure failures (the one exception to [no retries in CI](/docs/quality/testing#flaky-tests)), record which device failed, and quarantine a device that keeps failing rather than the test.

## Responsive Layouts and Touch

- **Test at the breakpoints and between them.** Each layout breakpoint gets a run, plus the narrowest width you support (320px is a common floor, and the one [accessibility](/docs/frontend/accessibility) reflow checks use) and one awkward in-between width, where layouts usually break.
- **Touch is not a click.** No hover on touch devices, so nothing important can hide behind one. Check tap target size, on-screen keyboards covering inputs, and gestures (swipe, pinch) on a touch-enabled context or a real device.
- **Orientation and safe areas.** Rotate at least once per journey on a phone, and check notches and home indicators don't cover controls.

## Desktop Operating Systems

The same browser on Windows and macOS doesn't render the same page. The differences are small, which is why they ship.

- **Fonts and text.** Text rasterizes differently on each OS, so wrapping and line breaks can move by a word, and visual baselines have to be captured per platform. Styles that only apply on one OS make it worse: WebKit's `-webkit-font-smoothing` "[only works on macOS](https://developer.mozilla.org/en-US/docs/Web/CSS/font-smooth)," so text tuned to look right on a Mac renders untouched on Windows.
- **Scrollbars.** Windows draws classic scrollbars that take up space; macOS defaults to overlay scrollbars that don't. MDN describes the split: "Classic scrollbars are always placed in a gutter, consuming space when present," while "Overlay scrollbars are placed over the content." A layout that fits exactly on a Mac can overflow by a scrollbar's width on Windows. [`scrollbar-gutter: stable`](https://developer.mozilla.org/en-US/docs/Web/CSS/scrollbar-gutter) reserves the space so the layout doesn't shift when content starts to scroll.
- **Contrast themes.** The [`forced-colors`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors) media feature detects a forced color palette; "an example of a forced colors mode is Windows High Contrast mode." In it, the OS replaces your colors, and anything that carried meaning only through a background color or an image can disappear. Run the critical journeys once with a contrast theme on.
- **Reduced motion.** [`prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) reflects the OS setting (Animation Effects on Windows, Reduce motion on macOS). Test with it on, and make sure nothing depends on an animation finishing.
- **Display scaling and zoom.** Windows laptops often run with display scaling above 100%, which shrinks the effective viewport on the same physical screen; do one scaled run, plus the [200% zoom](/docs/frontend/accessibility#testing) reflow check.
- **Keyboard.** Shortcuts use Ctrl on Windows and Cmd on macOS, and focus behavior on buttons and links differs between platforms. Test keyboard journeys on both if you support both.

## Mobile Specifics

Native apps add a dimension the web mostly doesn't have: old versions of your own app and of the OS stay in use for years ([Mobile Releases](/docs/delivery/mobile-releases#every-version-is-still-out-there)).

- **OS versions:** test the minimum supported OS version and the latest on every release, plus the current beta in the months before a major OS release, when your app is about to meet it.
- **Screen sizes and densities:** the smallest supported phone, a large phone, and a tablet if you support one. Small screens find most of the truncation and overlap bugs.
- **Android fragmentation:** manufacturer skins, aggressive battery management and different WebView versions change behavior on the same OS version. Pick devices from your own install base by manufacturer, not just by OS version.
- **Upgrade paths:** install the previous release, create data, upgrade, and check it survived. Fresh installs never find migration bugs.
- **A support window, not a museum:** test the app versions inside the published window and nothing older. The window is what keeps the matrix (and the API) from carrying every version you've ever shipped; how it's enforced is below.

### Retiring Old App Versions and APIs

A web release replaces itself; a mobile release lives on until the user updates or the phone dies. Without a plan, the API ends up serving five generations of the app, each pinned to endpoints and fields nobody can remove. The pieces that prevent it already exist; they only work if they're tied together:

1. **Publish a support window** for the app, such as the last 12 months of releases ([Mobile Releases](/docs/delivery/mobile-releases#minimum-supported-versions-and-forced-upgrades)). It's the number the API team designs against: what's inside must keep working, what's outside doesn't.
2. **Send the app version on every request** and chart it. Removal decisions come from how many people are still on a version, not from how old it is.
3. **Deprecate on the wire.** When an endpoint or field is going away, mark it with the [`Deprecation` and `Sunset` headers](/docs/api-design/versioning#deprecation-headers) and set the sunset date when deprecation starts.
4. **Raise the minimum version before the sunset.** Move the minimum supported version past the last release that calls the old API, using the soft prompt first and the hard block only once the remaining share is small. The sunset date comes after that, never before, so nobody inside the window loses a feature to a removed endpoint.
5. **Remove it.** After the sunset the endpoint answers `410 Gone` ([After the Sunset](/docs/api-design/versioning#after-the-sunset)), and the server code, the tests and the matrix row for that app version all go with it.

The result is a rolling window instead of a growing pile: at any time the API supports the versions in the window, plus whatever is mid-sunset, and the test matrix covers the same set.

## Automated Accessibility Checks

Run [axe-core](https://github.com/dequelabs/axe-core) inside the functional and visual suites (Playwright has [`@axe-core/playwright`](https://playwright.dev/docs/accessibility-testing)) on every page and component state you already render, and fail the build on new violations. It costs almost nothing once the pages are rendered for other tests.

Know its limits: automated rules catch missing names, contrast failures and invalid ARIA, not whether the reading order makes sense or a screen reader user can finish the task. [Accessibility](/docs/frontend/accessibility#testing) owns the full process, including the manual keyboard and screen-reader passes that automation can't replace.

## Localization Checks

Run the visual and functional suites in a pseudo-locale as well as the default one. Accented, padded, bracketed strings make unexternalized text, truncation and concatenation visible in the screenshots, and a right-to-left pseudo-locale checks mirrored layouts. [Internationalization](/docs/frontend/internationalization#pseudo-localization-in-ci) covers how pseudo-localization works; here it's one more column in the matrix. Add your longest real language (often German) and one right-to-left locale for the full-page screenshots of critical journeys.

## References

**Reference**

- [Playwright: Visual comparisons](https://playwright.dev/docs/test-snapshots), `toHaveScreenshot`, baselines and why rendering differs between environments
- [Playwright: PageAssertions](https://playwright.dev/docs/api/class-pageassertions), the `mask`, `animations`, `caret` and threshold options
- [Playwright: Docker](https://playwright.dev/docs/docker), the official image and pinning its version
- [Playwright: Browsers](https://playwright.dev/docs/browsers), Chromium, Firefox and WebKit, and how its WebKit relates to Safari
- [Playwright: Emulation](https://playwright.dev/docs/emulation), device descriptors for viewport, user agent and touch
- [Playwright: Accessibility testing](https://playwright.dev/docs/accessibility-testing), running axe in the suite and what it can't detect
- [Storybook: Visual tests](https://storybook.js.org/docs/writing-tests/visual-testing), every story as a visual test
- [Chromatic](https://www.chromatic.com/), hosted visual testing for Storybook
- [Percy: Visual testing basics](https://www.browserstack.com/docs/percy/overview/visual-testing-basics), baselines and the approval workflow
- [axe-core](https://github.com/dequelabs/axe-core), the accessibility rules engine
- [AWS Device Farm](https://docs.aws.amazon.com/devicefarm/latest/developerguide/welcome.html), real devices for automated and manual testing
- [Firebase Test Lab](https://firebase.google.com/docs/test-lab), physical and virtual test devices in the cloud
- [BrowserStack](https://www.browserstack.com/), real browsers and devices in the cloud
- [BrowserStack Local](https://www.browserstack.com/docs/automate/selenium/local-testing-introduction), reaching internal and private environments from the cloud
- [Playwright: Parallelism](https://playwright.dev/docs/test-parallel), workers and sharding a suite across machines
- [Baseline](https://web.dev/baseline), newly and widely available features across the core browsers
- [web-features: Baseline](https://github.com/web-platform-dx/web-features/blob/main/docs/baseline.md), how the newly and widely available statuses and the core browser set are computed
- [Browserslist](https://github.com/browserslist/browserslist), the shared browser list, its `defaults`, `not dead`, time-based and `baseline widely available` queries, and `--coverage`
- [update-browserslist-db](https://github.com/browserslist/update-db), refreshing the browser usage data queries resolve against
- [Chrome: A faster release cycle](https://developer.chrome.com/blog/faster-release-cycle), the move to a four-week stable cycle
- [MDN: forced-colors](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors), detecting forced color palettes such as Windows High Contrast mode
- [MDN: scrollbar-gutter](https://developer.mozilla.org/en-US/docs/Web/CSS/scrollbar-gutter), classic and overlay scrollbars and reserving the gutter
- [MDN: font-smooth](https://developer.mozilla.org/en-US/docs/Web/CSS/font-smooth), `-webkit-font-smoothing` and macOS
- [MDN: prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion), the OS reduce-motion setting

**Policy**

- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/), guideline 2.5.6 on WebKit for iOS browsers
