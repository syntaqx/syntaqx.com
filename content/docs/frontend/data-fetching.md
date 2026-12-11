+++
title = "Frontend Data Fetching"
nav_title = "Data Fetching"
description = "Server state vs client state, fetching on the server first, client caches with keys and invalidation, optimistic updates, waterfalls, retries and realtime."
category = "Frontend"
order = 410
tags = ["frontend", "data-fetching", "react", "caching"]
+++

Most frontend bugs that reach users aren't rendering bugs. They're data bugs: a list that shows yesterday's numbers after a save, a search box that displays results for "hell" because that response arrived after "hello", a page that makes five requests one after another when they could have run together, a spinner that retries a `403` forever. A `fetch` in a `useEffect` gets a demo working and leaves every one of those problems unsolved. This chapter covers how the browser side asks for data and keeps it fresh. The HTTP contract it relies on lives elsewhere: [Caching & Conditional Requests](/docs/requests/caching), [Pagination](/docs/requests/pagination), [Error Responses](/docs/requests/error-responses) and [Retries & Timeouts](/docs/architecture/retries-and-timeouts).

## Server State Is Not Client State

Two kinds of state live in a front end, and most data-fetching pain comes from treating them as one.

- **Client state** belongs to the browser: whether a menu is open, the text in an unsubmitted field, the selected tab. The UI owns it, it's synchronous, and it's never out of date.
- **Server state** is a copy of something the server owns: the order list, the account's plan, the unread count. TanStack Query's [overview](https://tanstack.com/query/latest/docs/framework/react/overview) lists what makes it different: it's "persisted remotely in a location you may not control or own," needs asynchronous APIs, "can be changed by other people without your knowledge," and "can potentially become 'out of date'."

Putting server state in a global client store (copying API responses into Redux or a context and updating them by hand) means rebuilding a cache badly: no expiry, no deduplication, no refetch when the user comes back, and invalidation by memory. A server-state cache does those jobs, and what's left for a client store is usually small.

### My Default

1. **Fetch on the server where the framework allows it.** With React Server Components, a component can await its data on the server, and credentials and query logic stay out of the client bundle ([Next.js: Fetching Data](https://nextjs.org/docs/app/getting-started/fetching-data)). The first paint contains content instead of a spinner, and a slow section streams in behind a `<Suspense>` boundary without holding up the rest.
2. **Use a server-state cache library in the browser for interactive data:** anything the user filters, paginates, edits or expects to see update. TanStack Query, SWR and Apollo Client are the ones the Next.js docs name for this; they add "focus revalidation, interval polling, request deduplication, or optimistic updates across components" ([Next.js: Client-side data fetching](https://nextjs.org/docs/app/guides/client-side-data-fetching)). The server can still provide the initial data: SWR takes it through `<SWRConfig fallback>` and TanStack Query through `<HydrationBoundary>`.
3. **Skip the library for data read once.** If a Client Component only needs server data on first render, pass it a promise from a Server Component and unwrap it with React's [`use`](https://react.dev/reference/react/use); the Next.js guide recommends exactly this to avoid "adding a library for data that never revalidates on the client."
4. **Keep global client state small.** Filters, sort order, the page and the selected record go in the URL, where they survive a reload and can be shared. Form state stays in the form ([Forms & Validation](/docs/frontend/forms)). What's left for a global store is usually a handful of UI preferences.

For GraphQL, the normalized clients (Apollo Client, Relay) are the server-state cache. Apollo's `InMemoryCache` stores results as "a flat lookup table of objects that can reference each other," keyed by `__typename` and `id` ([Apollo: Caching overview](https://www.apollographql.com/docs/react/caching/overview)), so a mutation that returns the changed object updates every screen showing it. Relay goes further: each component declares its own data needs, and Relay combines them into "efficient pre-loadable queries" ([Relay docs](https://relay.dev/docs/)). The server-side half is in [GraphQL](/docs/api-design/graphql#caching).

### Why Not a Fetch in an Effect

React's own docs walk through the bug. A search box that fetches in an Effect on every keystroke starts several requests with "no guarantee about which order the responses will arrive in," so the results for `"hell"` can overwrite the results for `"hello"` ([You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect#fetching-data)). The fix there is an `ignore` flag in the cleanup, and the page then lists what's still missing: caching responses for the back button, fetching on the server, and avoiding waterfalls. Its conclusion is that frameworks "provide more efficient built-in data fetching mechanisms than fetching data in Effects." A cache library cancels or ignores superseded requests for you, because the query key changed.

## One Fetch Function

Every request goes through one small function that sets a timeout, passes the cancellation signal on, and turns a failed response into a typed error the retry policy can read. This one reads the `Link` header for [pagination](/docs/requests/pagination) and the `Retry-After` header for backoff:

```ts
export class HttpError extends Error {
  status: number;
  retryAfterMs: number | null;
  constructor(status: number, retryAfterMs: number | null) {
    super(`HTTP ${status}`);
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

// Retry-After is either delay-seconds or an HTTP date.
function parseRetryAfter(value: string | null): number | null {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return seconds * 1000;
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now());
}

function nextLink(link: string | null): string | null {
  return link?.match(/<([^>]+)>;\s*rel="?next"?/)?.[1] ?? null;
}

export async function getJSON<T>(url: string, signal?: AbortSignal) {
  const timeout = AbortSignal.timeout(10_000);
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!res.ok) {
    throw new HttpError(res.status, parseRetryAfter(res.headers.get("Retry-After")));
  }
  return { data: (await res.json()) as T, next: nextLink(res.headers.get("Link")) };
}
```

- **Every request has a timeout.** [`AbortSignal.timeout`](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static) aborts with a `TimeoutError` rather than an `AbortError`, so the UI can tell "too slow" from "the user navigated away." [`AbortSignal.any`](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/any_static) combines it with the caller's signal; MDN lists both as widely available across browsers since 2024.
- **Cancellation is free with a library.** TanStack Query gives each query function an `AbortSignal` that aborts "when a query becomes out-of-date or inactive," but only if the function passes it to `fetch` ([query cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation)). Pass it, or superseded requests keep running.
- **Cross-origin APIs must expose the headers.** `Link`, `Retry-After`, `RateLimit` and `Request-Id` aren't [CORS-safelisted response headers](https://developer.mozilla.org/en-US/docs/Glossary/CORS-safelisted_response_header), so a browser on another origin can't read them unless the API lists them in `Access-Control-Expose-Headers`. The code above then sees `null` and quietly stops paginating.

## Caching and Invalidation

A server-state cache is stale-while-revalidate applied to the UI: show what's cached immediately, refetch in the background, swap in the result. SWR is named after the pattern ([SWR](https://vercel.com/oss/swr)), and the HTTP version of the same idea is in [Caching & Conditional Requests](/docs/requests/caching).

### Query Keys

The cache is keyed, and the key must contain every input that changes the result. A list filtered by status and sorted by date is `["payments", { status, sort }]`, not `["payments"]`; leave the filter out and two different lists share one cache entry. A key factory per resource (`paymentKeys.list(filters)`, `paymentKeys.detail(id)`) keeps the shapes consistent, which matters because invalidation matches by prefix: invalidating `["payments"]` also covers `["payments", { status: "failed" }]`, and `exact: true` narrows it to the one key ([query invalidation](https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation)).

### Freshness Defaults

Know the defaults before tuning them, because they're aggressive on purpose:

| Setting | TanStack Query v5 | SWR |
| --- | --- | --- |
| Data considered fresh for | `staleTime: 0` (stale immediately) | Revalidates on mount even with cached data (`revalidateIfStale`) |
| Refetch when the window regains focus | Yes, if stale | Yes (`revalidateOnFocus`), throttled to once per 5 s |
| Refetch when the network reconnects | Yes, if stale | Yes (`revalidateOnReconnect`) |
| Deduplicate identical requests | While one is in flight | Within `dedupingInterval`, 2 s |
| Unused data kept in memory | `gcTime`, 5 minutes | No expiry option documented |

Sources: TanStack's [important defaults](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults) and [`useQuery` reference](https://tanstack.com/query/latest/docs/framework/react/reference/useQuery), and the [SWR options](https://swr.vercel.app/docs/api).

My default is to set `staleTime` per kind of data rather than globally: tens of seconds for lists other people edit, minutes for reference data like plans and countries, and `0` for anything money-shaped where a stale number causes a wrong decision. Focus refetching stays on; it's the cheapest way to fix "I came back to the tab and the number was wrong."

### Invalidate After Every Mutation

A write makes some cached reads wrong. After it succeeds, either write the server's response into the cache (when the mutation returns the changed object, which is one reason APIs should) or invalidate the keys it affected so they refetch. When in doubt, invalidate the resource's prefix: an extra refetch is cheap, and a stale total on the dashboard is not.

With server rendering there's a second cache to invalidate. In Next.js the server-side read that provided the initial data has its own tag, cleared with `updateTag` from a Server Action or `revalidateTag` elsewhere; the guide's rule is that cache identities and invalidation "must stay coordinated across layers" ([Next.js: Client-side data fetching](https://nextjs.org/docs/app/guides/client-side-data-fetching#coordinate-mutations)).

### Optimistic Updates and Rollback

When to be optimistic (quick, likely-to-succeed actions; never payments or deletions) is in [Error & Empty States](/docs/frontend/error-states#optimistic-ui-and-rolling-back). The mechanics with a cache are four steps: cancel in-flight reads of the key so they can't overwrite the change, snapshot the current value, write the optimistic one, and restore the snapshot on error. Then refetch either way ([optimistic updates](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates)):

```ts
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useToggleStar(projectId: string) {
  const queryClient = useQueryClient();
  const key = ["projects", projectId];

  return useMutation({
    mutationFn: (starred: boolean) => setStar(projectId, starred),
    onMutate: async (starred) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Project>(key);
      queryClient.setQueryData<Project>(key, (old) => old && { ...old, starred });
      return { previous };
    },
    onError: (_error, _starred, snapshot) => {
      queryClient.setQueryData(key, snapshot?.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
  });
}
```

When only one component shows the pending change, TanStack's simpler route is to render the mutation's `variables` while it's pending, with no cache writes at all. React's [`useOptimistic`](https://react.dev/reference/react/useOptimistic) does the same for React actions, including Server Actions.

Mutations don't retry by default in TanStack Query (`retry: 0`, [`useMutation` reference](https://tanstack.com/query/latest/docs/framework/react/reference/useMutation)), and that's the right default: a write is only safe to resend with an [idempotency key](/docs/requests/idempotency), generated once per user action and reused on every attempt.

## Loading, Errors and Empty Lists

The five states every view needs, and how they should look, are in [Error & Empty States](/docs/frontend/error-states). The data layer's part is mapping onto them correctly:

- **Loading isn't "no data yet."** A first load shows a skeleton. A background refetch of data already on screen shows nothing, or a subtle indicator; replacing visible content with a skeleton every time the window regains focus is worse than stale data.
- **Empty only after a successful response.** An empty array from a finished request is the empty state; an empty array because the request hasn't returned yet is loading.
- **A failed refetch keeps the last good data** with a small notice and a retry, rather than replacing the view with an error.
- **Keep the previous page visible while the next loads.** TanStack's `placeholderData: keepPreviousData` and SWR's `keepPreviousData` option stop a paginated table from collapsing to a skeleton on every page change.

### Suspense and Streaming

Suspense moves the loading state out of the component and into a boundary that wraps it, so related sections can appear together and the rest of the page isn't blocked. It only activates for data read in a Suspense-aware way (a cached promise read with `use`, a Server Component, or a Suspense-enabled library such as TanStack's `useSuspenseQuery`); it "does not detect when data is fetched inside an Effect or event handler" ([React: Suspense](https://react.dev/reference/react/Suspense)). On the client, wrap navigations and filter changes in `startTransition` so content that's already on screen stays put instead of falling back to a skeleton.

On the server, Next.js streams each `<Suspense>` boundary as its data resolves; a `loading.js` file wraps a whole route segment in one ([Next.js: Fetching Data](https://nextjs.org/docs/app/getting-started/fetching-data#streaming)). Place boundaries around the slow, independent parts, not around everything.

### Avoiding Waterfalls

A waterfall is a request that could have started earlier but waited for another to finish. They hide in component trees: a parent fetches, renders a child, and only then does the child start its own fetch.

- **Start independent requests together.** On the server, call the functions first and `await Promise.all` after; awaiting them one by one makes them sequential ([Next.js: Parallel data fetching](https://nextjs.org/docs/app/getting-started/fetching-data#parallel-data-fetching)). On the client, `useQueries` or sibling queries in one component do the same.
- **Hoist requests above the render that needs them.** React's guidance is that promises are ideally "created before rendering, such as in an event handler, a route loader, or a Server Component," because fetching lazily in render "can create waterfalls" ([React: use](https://react.dev/reference/react/use)).
- **Preload on intent.** Start the fetch on hover or focus of a link, or in a route loader, with `queryClient.prefetchQuery` or a framework's prefetch, so the data is in the cache when the click lands. Next.js documents a `preload` pattern that starts a deduplicated server fetch before other blocking work ([Next.js: Preloading data](https://nextjs.org/docs/app/getting-started/fetching-data#preloading-data)).
- **Fix it in the API when it's structural.** A screen that needs five round trips is often asking for an endpoint shaped for that screen, or for related resources embedded in one response ([Resource Relationships](/docs/api-design/resource-relationships)).

The waterfall is visible in a DevTools network panel or a client trace ([Traces That Start on the Client](/docs/observability/frontend-and-synthetic#traces-that-start-on-the-client)), and it shows up in Largest Contentful Paint when the main content waits on it ([Web Performance](/docs/frontend/web-performance)).

## Pagination and Infinite Scroll

The API side (cursors by default, navigation in the `Link` header, why offsets drift) is [Pagination](/docs/requests/pagination). On the client, follow the `next` URL exactly as the server sent it and never build page URLs, so an infinite query's page parameter is the URL itself:

```ts
import { useInfiniteQuery } from "@tanstack/react-query";

export function usePayments(filters: Record<string, string>) {
  return useInfiniteQuery({
    queryKey: ["payments", filters],
    queryFn: ({ pageParam, signal }) => getJSON<Payment[]>(pageParam, signal),
    initialPageParam: `/payments?${new URLSearchParams(filters)}`,
    getNextPageParam: (lastPage) => lastPage.next, // null on the last page
  });
}
```

`hasNextPage` turns false when `getNextPageParam` returns `null`, which happens when the server omits `rel="next"`. When a stale infinite query refetches, TanStack refetches its pages "sequentially, starting from the first one," so cursors from the old first page can't skip or duplicate rows ([infinite queries](https://tanstack.com/query/latest/docs/framework/react/guides/infinite-queries)). The filters are in the query key, so changing a filter starts a new list instead of appending to the old one.

For the interface itself, I prefer a "Load more" button to scroll-triggered loading: it's reachable by keyboard, it doesn't trap the footer below an endless list, and it's a native `<button>`. If loading on scroll, use an `IntersectionObserver` on a sentinel near the end of the list and keep the button as the fallback. Search engines need a paginated URL behind either one ([SEO: Pagination and Infinite Scroll](/docs/frontend/seo#pagination-and-infinite-scroll)).

## Retries, Backoff and Retry-After

The retry policy is the same as on the server, in [Retries & Timeouts](/docs/architecture/retries-and-timeouts#what-is-safe-to-retry): retry what can't happen twice or was never received, back off with jitter, and stop after one or two retries when a person is waiting. Library defaults don't follow it. TanStack Query retries every failed query 3 times on the client, whatever the error, with a delay of `Math.min(1000 * 2 ** attemptIndex, 30000)` and no jitter ([query retries](https://tanstack.com/query/latest/docs/framework/react/guides/query-retries)). That means a `404` or `403` is retried three times before the user sees an error. SWR retries errors by default too (`shouldRetryOnError: true`).

Set the policy once on the client:

```ts
import { QueryClient } from "@tanstack/react-query";

const RETRYABLE = new Set([408, 429, 500, 502, 503, 504]);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (!(error instanceof HttpError)) return failureCount < 2; // network error
        if (!RETRYABLE.has(error.status)) return false; // other 4xx stay wrong
        if ((error.retryAfterMs ?? 0) > 10_000) return false; // too long to hold a person
        return failureCount < 2;
      },
      retryDelay: (failureCount, error) =>
        error instanceof HttpError && error.retryAfterMs !== null
          ? error.retryAfterMs // the server knows; the formula guesses
          : Math.random() * Math.min(5_000, 500 * 2 ** failureCount), // full jitter
    },
  },
});
```

- **Don't retry other `4xx`.** A `400`, `401`, `403`, `404` or `422` will fail the same way next time; show it now. A `401` is a session problem to handle once, globally, not per query.
- **Honor `Retry-After`.** It comes as delay-seconds or an HTTP date, on `429` and `503` responses ([MDN: Retry-After](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After)); the parser above handles both. When it's longer than a person will wait, stop and say when to try again. The server side is in [Rate Limiting](/docs/requests/rate-limiting).
- **Retry at one layer.** If the cache library retries, the fetch function doesn't, and neither does a service worker.
- **Offline isn't an error to retry in a loop.** Refetch-on-reconnect covers it; say "you're offline" once, globally ([Error & Empty States](/docs/frontend/error-states#retry-and-offline)). Apps that must keep working without a network need a local store and an outbox, which is [Offline Sync](/docs/building-blocks/offline-sync).

## Realtime: Polling, SSE or WebSockets

How the server holds connections is in [Realtime Connections](/docs/architecture/realtime-connections#choosing-a-transport). The client-side choice:

| Need | Choose | Why |
| --- | --- | --- |
| Changes every few minutes, or a handful of users | Polling (`refetchInterval` in TanStack, `refreshInterval` in SWR) | No new infrastructure; it reuses the cache, retries and auth you already have |
| The server pushes, the client mostly listens: status, feeds, dashboards, streamed output | Server-Sent Events | Plain HTTP, reconnects on its own and resumes from `Last-Event-ID` |
| Both sides send often: chat, collaborative editing, games | WebSockets | One two-way connection |

- **Pause polling in hidden tabs.** Listen for the Page Visibility API's `visibilitychange` event, or rely on focus refetching instead of a short interval.
- **SSE needs HTTP/2.** Over HTTP/1.1, browsers allow 6 connections per browser and domain across all tabs, and Chrome and Firefox have marked the limit "won't fix"; over HTTP/2 the number of streams is negotiated, 100 by default ([MDN: Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)).
- **Push into the cache, not beside it.** When an event arrives, `setQueryData` with the payload or invalidate the affected key. A second store for realtime data drifts from the cached one, and the screen shows both.
- **Refetch after reconnecting.** Events sent while the connection was down are lost unless the server replays them, so invalidate the keys the stream covers when it reconnects.

## Security Notes

- **Nothing in the client bundle is secret.** Every byte shipped to the browser can be read. In Next.js, a `NEXT_PUBLIC_` variable is inlined "into the js bundle that is delivered to the client" at build time ([Next.js: Environment Variables](https://nextjs.org/docs/app/guides/environment-variables)), so the prefix is a publication decision. API keys with privileges stay on the server: fetch from a Server Component or a backend route that holds the key. Where secrets live instead is in [Secrets Management](/docs/security/secrets-management).
- **Mutations need CSRF protection** when the session is a cookie. `SameSite` blocks most cross-site requests; state-changing endpoints also check `Origin` or require a token, and nothing changes state on `GET` ([Authentication: CSRF](/docs/security/authentication#csrf)). Next.js Server Actions accept only `POST` and compare the `Origin` header with the host ([Next.js: Data Security](https://nextjs.org/docs/app/guides/data-security)); a Route Handler or a separate API is an ordinary endpoint and needs those checks itself.
- **CORS doesn't protect your API.** It controls which origins can read responses in a browser, nothing more ([CORS Is Not a Security Boundary](/docs/security/security-headers#cors-is-not-a-security-boundary)).
- **Don't keep tokens where scripts can read them.** A token in `localStorage` is one cross-site scripting bug from theft ([Authentication](/docs/security/authentication)).
- **Clear the cache when the session ends.** A shared device that keeps the last user's cached data, in memory or persisted, shows it to the next one. Call `queryClient.clear()` on sign-out, and never persist account data the API marked `no-store` ([Caching](/docs/requests/caching#cache-control)).

## Checklist

- Server state lives in a server-state cache, not a hand-maintained global store; global client state is small, and filters, sort and page live in the URL.
- The first render's data is fetched on the server where the framework allows, and streamed behind `<Suspense>` boundaries around the slow parts.
- No data fetching in Effects without a cache library or framework handling races and caching.
- One fetch function: timeout, cancellation signal passed through, typed errors, `Link` and `Retry-After` read (and exposed by CORS for cross-origin APIs).
- Query keys contain every input; a key factory per resource; invalidation after every mutation, on the client and any server cache.
- `staleTime` set per kind of data, focus and reconnect refetching on.
- Optimistic updates cancel, snapshot, write and roll back, and only for cheap, reversible actions.
- Loading, empty, error and partial states map correctly; background refetches never blank visible data.
- Independent requests start together; links preload on intent; no parent-child fetch chains.
- Pagination follows the server's `next` link; "Load more" is a real button.
- Retries skip other `4xx`, honor `Retry-After`, back off with jitter, stop after one or two; writes retry only with an idempotency key.
- Realtime picks polling, SSE or WebSockets by direction and frequency, writes into the same cache, and refetches after reconnecting.
- No secrets in the bundle; cookie-authenticated mutations have CSRF checks; the cache is cleared on sign-out.

## References

**Specifications**

- [MDN: Retry-After](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After), delay-seconds or an HTTP date, on `429`, `503` and redirects
- [MDN: CORS-safelisted response header](https://developer.mozilla.org/en-US/docs/Glossary/CORS-safelisted_response_header), which headers scripts can read cross-origin without `Access-Control-Expose-Headers`
- [MDN: AbortSignal.timeout()](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static), timeouts that abort with `TimeoutError`
- [MDN: AbortSignal.any()](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/any_static), combining a timeout with a caller's signal
- [MDN: Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events), the HTTP/1.1 connection limit and HTTP/2 streams

**Reference**

- [React: use](https://react.dev/reference/react/use), reading promises and why they must be cached and created before render
- [React: Suspense](https://react.dev/reference/react/Suspense), what activates a boundary and keeping revealed content with transitions
- [React: You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect#fetching-data), race conditions in Effect-based fetching
- [React: useOptimistic](https://react.dev/reference/react/useOptimistic), optimistic state during an action
- [Next.js: Fetching Data](https://nextjs.org/docs/app/getting-started/fetching-data), Server Components, streaming, parallel fetching and preloading
- [Next.js: Client-side data fetching](https://nextjs.org/docs/app/guides/client-side-data-fetching), choosing a client pattern, providing initial data and coordinating cache layers
- [Next.js: Environment Variables](https://nextjs.org/docs/app/guides/environment-variables), `NEXT_PUBLIC_` values inlined into the browser bundle
- [Next.js: Data Security](https://nextjs.org/docs/app/guides/data-security), Server Actions' `POST`-only and `Origin` checks
- [TanStack Query: Overview](https://tanstack.com/query/latest/docs/framework/react/overview), how server state differs from client state
- [TanStack Query: Important Defaults](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults), stale data, refetch triggers, garbage collection and retries
- [TanStack Query: useQuery](https://tanstack.com/query/latest/docs/framework/react/reference/useQuery), `staleTime`, `gcTime`, `retry`, `retryDelay` and `placeholderData`
- [TanStack Query: useMutation](https://tanstack.com/query/latest/docs/framework/react/reference/useMutation), mutations not retrying by default
- [TanStack Query: Query Invalidation](https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation), prefix matching and `exact`
- [TanStack Query: Optimistic Updates](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates), cache writes with rollback, or rendering pending variables
- [TanStack Query: Query Cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation), the `AbortSignal` passed to each query function
- [TanStack Query: Query Retries](https://tanstack.com/query/latest/docs/framework/react/guides/query-retries), default retry count and delay
- [TanStack Query: Infinite Queries](https://tanstack.com/query/latest/docs/framework/react/guides/infinite-queries), page params and sequential refetching
- [SWR: API options](https://swr.vercel.app/docs/api), revalidation, deduplication, retry and `keepPreviousData` defaults
- [Apollo Client: Caching overview](https://www.apollographql.com/docs/react/caching/overview), the normalized `InMemoryCache`
- [Relay docs](https://relay.dev/docs/), component-declared data combined into pre-loadable queries

**In practice**

- [SWR](https://vercel.com/oss/swr), the stale-while-revalidate pattern the library is named after
