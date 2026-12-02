// Runs in the browser before the app hydrates. It stays tiny: Sentry and
// web-vitals (lib/sentry-client.ts) load once the page is idle, which kept
// ~170 KB of script out of every page's first load. Errors thrown before
// then are held and reported when the SDK starts.

import type { RouteMark } from "@/lib/cls-report";

// Headless and automated browsers are audit harnesses and crawlers, not
// readers: their cold-cache layout shifts, slow paints and scripted clicks
// were most of Sentry's noise. Puppeteer, Playwright and Selenium set
// navigator.webdriver even when they spoof a desktop user agent. Previews
// and local builds don't report either (VERCEL_ENV reaches the browser
// through next.config.ts's `env`), so none of them download the SDK.
const production =
  process.env.VERCEL_ENV === "production" &&
  !navigator.webdriver &&
  !navigator.userAgent.includes("HeadlessChrome");

const routes: RouteMark[] = [{ at: 0, path: location.pathname }];

if (production) {
  const early: unknown[] = [];
  const onError = (e: ErrorEvent) => early.push(e.error ?? e.message);
  const onRejection = (e: PromiseRejectionEvent) => early.push(e.reason);
  addEventListener("error", onError);
  addEventListener("unhandledrejection", onRejection);

  const load = () =>
    import("@/lib/sentry-client").then(({ start }) => {
      // Sentry's own global handlers take over from here.
      removeEventListener("error", onError);
      removeEventListener("unhandledrejection", onRejection);
      start(routes, early);
    });
  if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 4000 });
  else setTimeout(load, 2000);
}

export function onRouterTransitionStart(href: string) {
  routes.push({ at: performance.now(), path: new URL(href, location.href).pathname });
}
