+++
title = "Visual & Cross-Platform Testing"
nav_title = "Visual & Cross-Platform"
description = "A browser and device matrix from real usage with support tiers and version floors, desktop OS differences, device clouds, mobile checks and visual regression."
category = "Quality"
order = 1057
tags = ["quality", "testing", "visual-regression", "browsers", "mobile"]
+++

Functional tests prove the button works. They don't notice it's now white on white, hidden behind the cookie banner on a small phone, or two lines tall in German. Visual and cross-platform testing covers enough of the browsers, devices, sizes and languages people use, without a matrix too large to keep green.

## Visual Regression Testing

A visual test screenshots a page or component and compares it pixel by pixel with an approved baseline. A difference beyond a tolerance fails the test and shows a diff image. It catches what assertions can't: a CSS change that shifts layout three screens away, a z-index regression, a token change that alters every button.

Two ways to run it:

- **In the test runner.** Playwright's [`toHaveScreenshot`](https://playwright.dev/docs/test-snapshots) writes a baseline on the first run and compares against it afterwards; baselines live in the repository next to the test, one per browser and platform. Free, local, and all in the pull request.
- **A hosted service.** [Chromatic](https://www.chromatic.com/) (from the Storybook team) and [Percy](https://www.browserstack.com/docs/percy/overview/visual-testing-basics) render snapshots in the cloud across browsers and widths, with a web UI to approve or reject each change. You pay for consistent rendering and a review workflow you don't build.

My default: Playwright screenshots for a handful of key pages when the team already uses Playwright, and a hosted service once a component library has hundreds of states, where the review UI pays for itself.

## Keeping Visual Diffs Deterministic

Visual tests are the flakiest kind unless rendering is pinned. Playwright's docs warn that rendering varies with the host OS, its version and settings, the hardware and headless mode, and say to compare only against baselines made in the same environment.

- **Render in a pinned container.** Generate and compare baselines in one container image pinned to an exact version (Playwright [recommends pinning its image](https://playwright.dev/docs/docker)), on CI and on any developer machine that updates baselines. A Mac baseline compared on Linux fails on font smoothing alone.
- **Fonts are the usual culprit.** Ship the web fonts with the app or install them in the image, and wait for them to load before the screenshot. One frame of fallback font produces a diff unrelated to your change.
- **Freeze motion and time.** Disable animations and hide the text caret (both `toHaveScreenshot` options), inject a fixed clock, and seed random data, per [deterministic fixtures](/docs/quality/testing#deterministic-fixtures).
- **Mask what's dynamic.** Timestamps, avatars, ads, maps and live counters get masked (the `mask` option paints a box over them) or replaced with fixtures. Masking one element beats loosening the whole comparison.
- **Keep thresholds tight.** `threshold` tolerates per-pixel color differences; `maxDiffPixels` or `maxDiffPixelRatio` tolerate a count. My rule: a small pixel tolerance for anti-aliasing, never a ratio large enough to hide a moved border or missing icon. A test that needs a big tolerance means the environment isn't pinned yet.
- **Move the mouse away.** Hover states end up in the screenshot.

### Reviewing Diffs

A visual diff is a code review artifact, not a result to clear. Updated baselines ship in the pull request that caused them, and the reviewer checks each: intended changes get approved, anything else is a bug. The failure mode matches [snapshot tests](/docs/quality/automated-testing#snapshot-tests): once "update all baselines" is a reflex, the suite asserts nothing. A change that legitimately touches hundreds of screenshots (a new font, a token change) gets its own pull request, reviewed by sampling, with nothing else in it.

## Component or Full Page

- **Component-level visual tests** render each component state in isolation, usually from [Storybook](https://storybook.js.org/docs/writing-tests/visual-testing) stories, each story a test. They're fast, cover states hard to reach in the full app (error, empty, loading, very long text), and a diff points at one component.
- **Full-page tests** catch what only appears in composition: layout, spacing between components, stacking, a leaking global style. They're slower and more fragile, since every page has more dynamic content.

My default: component tests for every state of the design system and shared components, and full-page screenshots only for a few pages per critical journey, at each breakpoint. Don't screenshot every page; review burden grows faster than coverage.

## Choosing the Browser and Device Matrix

You can't test every browser, and testing only your own is negligent. Build the matrix from data.

- **Start from real usage.** Pull browser, OS, device class and viewport from your [product analytics](/docs/telemetry/product-analytics), weighted by sessions and, if different, by revenue or key conversions. A browser with 2% of sessions and 10% of purchases is not a 2% browser. Global market-share tables are a fallback before launch.
- **Test engines, not brands.** Chrome, Edge, Opera and Samsung Internet are Chromium; Safari is WebKit; Firefox is Gecko. Three engines cover most behavior differences, which is why Playwright tests [Chromium, Firefox and WebKit](https://playwright.dev/docs/browsers). Its WebKit build tracks upstream WebKit rather than shipping Safari, so a small real-Safari pass still belongs in the matrix.
- **iOS is its own case.** App Store [guideline 2.5.6](https://developer.apple.com/app-store/review/guidelines/#2.5.6) requires iOS browsers to use WebKit, with entitlements for alternative engines only in specific regions. Chrome on an iPhone mostly renders like Safari, not like Chrome on Android.
- **Write the matrix down,** with tiers, and revisit it quarterly from the same analytics. Unmaintained, it drifts to browsers nobody uses and skips the ones they do.

### Tiers of Support

Not every combination deserves the same effort. Three tiers, each with a clear promise:

- **Full:** everything works and looks as designed. Automated functional and visual tests on every pull request; bugs fixed like any other.
- **Functional:** every journey works; minor visual differences are acceptable. Automated functional tests on merge or nightly; visual bugs fixed when cheap.
- **Best effort:** no known blocking bugs at release; nothing automated. Reported bugs are triaged normally, but cosmetic issues may be closed.

My rule for placing combinations: 5% or more of sessions (or revenue) is full, 1% to 5% functional, under 1% best effort, and anything with a contractual or accessibility commitment is full regardless. A sample, not a template:

| Tier | Engine | Browsers and platforms | Versions | Automation |
| ---- | ------ | ---------------------- | -------- | ---------- |
| Full | Chromium | Chrome and Edge on Windows and macOS, Chrome on Android | Latest two stable | Functional and visual, every PR |
| Full | WebKit | Safari on macOS and iOS | Latest two major | Functional and visual, every PR; real-device pass before release |
| Functional | Gecko | Firefox on Windows and macOS | Latest stable and ESR | Functional, nightly |
| Functional | Chromium | Samsung Internet on Android | Latest stable | Functional, nightly on a device cloud |
| Best effort | Any | Everything else that supports the baseline features | | None; manual on report |

Publish the tiers where support and sales can see them, and decide what the product does below the floor: a working but plain page, or a clear "unsupported browser" message, never a blank screen.

### Versions and Dropping a Browser

"Latest two" means different things per browser. Chrome [moved to a new stable version every four weeks](https://developer.chrome.com/blog/faster-release-cycle) in 2021, so its latest two are about two months apart. Safari ships with Apple's operating systems, so its latest two can be a year or more apart and are stuck on whatever OS a device can still run. Firefox has a regular release and an Extended Support Release (ESR) that organizations pin to, hence ESR's own row. Write each floor in that browser's release terms.

- **Pin the floor to features, not version numbers.** [Baseline](https://web.dev/baseline) tracks when a web feature works in all core browsers (Chrome, Edge, Firefox and Safari, desktop and mobile): "newly available" once it does, "widely available" when "30 months have passed since the newly interoperable date." My default floor is Baseline widely available: I use anything in it without a fallback; anything newer gets one or waits.
- **Make the build agree with the matrix.** [Browserslist](https://github.com/browserslist/browserslist) is the list your bundler, CSS tooling and polyfills read. Its `defaults` query is `> 0.5%, last 2 versions, Firefox ESR, not dead`, a reasonable start; once you have analytics, replace it with your own tiers so the build doesn't ship polyfills for unsupported browsers or drop syntax a supported one needs.
- **Drop a browser on purpose.** When a version falls below the functional threshold, announce the date in the support policy, watch its share and any tied revenue until then, and ship the below-the-floor experience (plain page or clear message) rather than letting it quietly break.

### Browserslist in Practice

- **One list, one place.** Put the queries in the `browserslist` key of `package.json` or a `.browserslistrc` file; the README promises that "all tools will find target browsers automatically" from there. A second target list in a bundler or transpiler config drifts.
- **Check what a query means.** `npx browserslist` prints the browsers a query resolves to, and `--coverage` reports the share of users covered. Paste both outputs into the pull request that changes the list, so a reviewer sees browsers, not a query string.
- **Keep the data fresh.** Queries like `> 0.5%` and `last 2 versions` resolve against a usage database shipped in a dependency. Update it with [`update-browserslist-db`](https://github.com/browserslist/update-db) on the same schedule as other dependencies (a Dependabot group works), or the build targets last year's browsers.
- **Mirror the tiers.** Full and functional tiers belong in the query; best effort doesn't, since nobody promised it a polyfill. The test matrix and build list then describe the same browsers.

## Publishing a Support Policy

The matrix is what I test; the support policy is what I promise. It's a public page in plain language for users, support and sales, written so it needn't change every time a browser ships.

- **A rule, not a version list.** "Safari 17 and later" goes stale on its own. A rolling rule stays current: "browsers that support Baseline widely available features," using [Baseline](https://web.dev/baseline)'s definition above. Browserslist queries work too: `last 2 versions, not dead` (dead meaning no official support or updates for 24 months), a time window such as `last 2 years`, or `baseline widely available` itself, so the published sentence and the [build target](#browserslist-in-practice) can be the same rule.
- **Tiers, each with a bug promise.** _Fully supported_: everything works, bugs fixed at normal priority. _Works with a degraded experience_: core journeys work, some features fall back or are missing; anything blocking a journey is fixed, cosmetic issues may not be. _Unsupported_: it may work, with no promise; a report is closed with a link to the policy unless it reproduces in a supported browser. Back each with a [test tier](#tiers-of-support) (full behind fully supported, functional and best effort behind degraded), so nothing is promised that isn't tested.
- **Mobile OS floors.** Native apps state the minimum iOS and Android versions and the app's support window, set from store requirements and your own usage ([Minimum OS Versions](/docs/frontend/mobile-apps#minimum-os-versions)). On iOS, Safari ships with the OS, so the OS floor is also the mobile web floor.
- **Enterprise customers and pinned browsers.** Managed fleets pin versions or run extended releases such as Firefox ESR. Ask during sales, write any exception into the contract with an end date, and treat it as a contractual commitment (full tier regardless of share). One customer's exception shouldn't silently widen the policy for everyone.
- **Tell users, don't block them.** Detect missing features rather than parsing user-agent strings, and show a dismissible notice that links the policy and says what won't work. Block only when the core journey can't function, and then name a browser that works. Never a blank screen.
- **Revisit on a schedule.** Review the rule with the quarterly matrix review, from the same analytics: the share of sessions and revenue outside it, and how many reports come from unsupported browsers. Announce any tightening with a date, as in [dropping a browser](#versions-and-dropping-a-browser).

My default: Baseline widely available as the published rule, three tiers on one public page, and a non-blocking notice for everything below it.

## Real Devices, Emulators and Device Clouds

- **Emulation in the browser** (Playwright's [device descriptors](https://playwright.dev/docs/emulation): viewport, user agent, touch, pixel ratio) is a desktop engine pretending. Right for layout and responsive checks on every pull request; wrong for anything about the real device: performance, memory, keyboard behavior, safe areas, OS dialogs.
- **Simulators and emulators** run the real OS image on your hardware. Good for most functional mobile tests in CI; they still don't reproduce real performance, sensors, push notifications or manufacturer customizations.
- **Real devices** are the only truth for those, and the only place some bugs exist. Rent rather than keep a drawer of phones: device clouds such as [AWS Device Farm](https://docs.aws.amazon.com/devicefarm/latest/developerguide/welcome.html), [Firebase Test Lab](https://firebase.google.com/docs/test-lab) and [BrowserStack](https://www.browserstack.com/) host physical devices and run standard frameworks like Appium, Espresso and XCUITest against them.

My default: emulation on every pull request, simulators and emulators for the mobile suite on merge, and a real-device run of the critical journeys on full-tier devices before each release.

### Running a Device Cloud

- **Real or virtual is a line item.** Vendors price physical devices and hosted virtual ones (emulators and simulators) differently. Put only full-tier real-device runs on physical hardware; everything else on virtual devices or your own CI.
- **Parallel sessions are the budget.** Clouds typically sell concurrency: sessions running at once. A suite taking an hour on one session takes ten minutes on six, so size the plan to the release run you need, not the catalog. Playwright already [runs test files in parallel across workers and shards a suite across machines](https://playwright.dev/docs/test-parallel); the cloud plan has to keep up.
- **Reaching staging.** Device clouds can't see your internal network by default. A tunnel such as [BrowserStack Local](https://www.browserstack.com/docs/automate/selenium/local-testing-introduction) lets "remote browsers and devices from the BrowserStack cloud" reach "websites hosted on your internal networks," so a preview environment needn't be public to be tested.
- **Treat the devices as shared.** Real devices are reused between customers. Use test accounts and synthetic data ([Test Data & Environments](/docs/quality/test-data)), never production credentials or real customer data.
- **Expect more flake.** Real devices on someone else's network add timeouts and device-side failures. Retry once for infrastructure failures (the one exception to [no retries in CI](/docs/quality/testing#flaky-tests)), record which device failed, and quarantine a device that keeps failing rather than the test.

## Responsive Layouts and Touch

- **Test at the breakpoints and between them.** Each layout breakpoint gets a run, plus the narrowest supported width (320px is a common floor, and the one [accessibility](/docs/frontend/accessibility) reflow checks use) and one awkward in-between width, where layouts usually break.
- **Touch is not a click.** Touch devices have no hover, so nothing important can hide behind one. Check tap target size, on-screen keyboards covering inputs, and gestures (swipe, pinch) on a touch-enabled context or real device.
- **Orientation and safe areas.** Rotate at least once per journey on a phone, and check notches and home indicators don't cover controls.

## Desktop Operating Systems

The same browser renders a page differently on Windows and macOS. The differences are small, so they ship.

- **Fonts and text.** Text rasterizes differently per OS, so line breaks can move by a word, and visual baselines must be captured per platform. OS-specific styles make it worse: WebKit's `-webkit-font-smoothing` "[only works on macOS](https://developer.mozilla.org/en-US/docs/Web/CSS/font-smooth)," so text tuned on a Mac renders untouched on Windows.
- **Scrollbars.** Windows draws classic scrollbars that take space; macOS defaults to overlay scrollbars that don't. Per MDN, "Classic scrollbars are always placed in a gutter, consuming space when present," while "Overlay scrollbars are placed over the content." A layout that fits exactly on a Mac can overflow by a scrollbar's width on Windows. [`scrollbar-gutter: stable`](https://developer.mozilla.org/en-US/docs/Web/CSS/scrollbar-gutter) reserves the space so layout doesn't shift when content starts to scroll.
- **Contrast themes.** The [`forced-colors`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors) media feature detects a forced color palette; "an example of a forced colors mode is Windows High Contrast mode." The OS replaces your colors, and anything that carried meaning only through a background color or image can disappear. Run the critical journeys once with a contrast theme on.
- **Reduced motion.** [`prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) reflects the OS setting (Animation Effects on Windows, Reduce motion on macOS). Test with it on, and make sure nothing depends on an animation finishing.
- **Display scaling and zoom.** Windows laptops often run display scaling above 100%, shrinking the effective viewport on the same screen; do one scaled run, plus the [200% zoom](/docs/frontend/accessibility#testing) reflow check.
- **Keyboard.** Shortcuts use Ctrl on Windows and Cmd on macOS, and button and link focus behavior differs between platforms. Test keyboard journeys on both if you support both.

## Mobile Specifics

Native apps add a dimension the web mostly lacks: old versions of your app and the OS stay in use for years ([Mobile Releases](/docs/delivery/mobile-releases#every-version-is-still-out-there)).

- **OS versions:** test the minimum supported and latest OS on every release, plus the current beta in the months before a major OS release.
- **Screen sizes and densities:** the smallest supported phone, a large phone, and a tablet if supported. Small screens find most truncation and overlap bugs.
- **Android fragmentation:** manufacturer skins, aggressive battery management and different WebView versions change behavior on the same OS version. Pick devices from your install base by manufacturer, not just OS version.
- **Upgrade paths:** install the previous release, create data, upgrade, and check it survived. Fresh installs never find migration bugs.
- **A support window, not a museum:** test app versions inside the published window and nothing older. The window keeps the matrix (and the API) from carrying every version you've shipped; enforcement is below.

### Retiring Old App Versions and APIs

A web release replaces itself; a mobile release lives until the user updates or the phone dies. Without a plan, the API serves five app generations, each pinned to endpoints and fields nobody can remove. Tie these together:

1. **Publish a support window** for the app, such as the last 12 months of releases ([Mobile Releases](/docs/delivery/mobile-releases#minimum-supported-versions-and-forced-upgrades)). The API team designs against it: what's inside must keep working, what's outside needn't.
2. **Send the app version on every request** and chart it. Removal decisions come from how many people are on a version, not how old it is.
3. **Deprecate on the wire.** Mark an outgoing endpoint or field with the [`Deprecation` and `Sunset` headers](/docs/api-design/versioning#deprecation-headers), setting the sunset date when deprecation starts.
4. **Raise the minimum version before the sunset.** Move the minimum supported version past the last release that calls the old API, soft prompt first, hard block only once the remaining share is small. The sunset comes after, never before, so nobody inside the window loses a feature to a removed endpoint.
5. **Remove it.** After the sunset the endpoint answers `410 Gone` ([After the Sunset](/docs/api-design/versioning#after-the-sunset)), and the server code, tests and matrix row for that app version all go.

The result is a rolling window instead of a growing pile: the API supports the versions in the window plus whatever is mid-sunset, and the test matrix covers the same set.

## Automated Accessibility Checks

Run [axe-core](https://github.com/dequelabs/axe-core) inside the functional and visual suites (Playwright has [`@axe-core/playwright`](https://playwright.dev/docs/accessibility-testing)) on every page and component state you already render, and fail the build on new violations. It costs almost nothing on pages already rendered.

Know its limits: automated rules catch missing names, contrast failures and invalid ARIA, not whether reading order makes sense or a screen reader user can finish the task. [Accessibility](/docs/frontend/accessibility#testing) owns the full process, including the manual keyboard and screen-reader passes automation can't replace.

## Localization Checks

Run the visual and functional suites in a pseudo-locale as well as the default. Accented, padded, bracketed strings expose unexternalized text, truncation and concatenation in screenshots, and a right-to-left pseudo-locale checks mirrored layouts. [Internationalization](/docs/frontend/internationalization#pseudo-localization-in-ci) covers how pseudo-localization works; here it's one more matrix column. Add your longest real language (often German) and one right-to-left locale for full-page screenshots of critical journeys.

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
