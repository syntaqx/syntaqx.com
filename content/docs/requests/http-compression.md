+++
title = "HTTP Compression"
description = "Accept-Encoding and Vary, gzip, Brotli and zstd trade-offs, precompressed static assets, dictionaries, BREACH, and capping decompressed request bodies."
category = "Requests & Responses"
order = 361
tags = ["api", "http", "compression", "performance", "security"]
+++

Text compresses well and the network is the slow part, so most text responses should travel compressed. In HTTP's content codings ([RFC 9110](https://www.rfc-editor.org/rfc/rfc9110)), the client lists what it decodes in `Accept-Encoding`, the server labels its choice with `Content-Encoding`, and caches keep the variants apart. The decisions are which algorithm, at what level, for which responses, in which layer, and which responses must never be compressed.

## Content Negotiation

```http
GET /app.js HTTP/2
Accept-Encoding: gzip, deflate, br, zstd
```

```http
HTTP/2 200
Content-Type: text/javascript
Content-Encoding: br
Vary: Accept-Encoding
```

`Accept-Encoding: gzip, deflate, br, zstd` is what MDN shows a browser sending on navigation. RFC 9110's rules:

- **q-values rank the choices.** `br;q=1.0, gzip;q=0.8, *;q=0.1` prefers Brotli, then gzip, then anything. No `q` weighs 1; `q=0` means "not acceptable".
- **`identity` (no coding) is always acceptable** unless excluded with `identity;q=0` or `*;q=0`. An empty `Accept-Encoding` asks for no coding; a missing header accepts any.
- **When nothing matches,** send the response uncompressed, unless identity is ruled out too. Not compressing is always valid.
- **`Content-Encoding` describes the representation,** not the transfer. `Content-Length`, `ETag` and `Content-Range` describe the encoded bytes. Hop-by-hop compression via `TE` and `Transfer-Encoding` exists, but MDN notes it is rarely used; those headers mostly carry chunked framing.
- **`deflate` is a trap.** It means a zlib wrapper (RFC 1950) around a deflate stream (RFC 1951), and RFC 9110 notes some non-conformant implementations send raw deflate without the wrapper. gzip (RFC 1952) uses the same algorithm with a CRC-32 and no ambiguity, so my default is never to produce `deflate` and to offer gzip instead.

## Vary and the Cache Key

A compressed response is a different representation of the same URL. Without `Vary: Accept-Encoding`, a shared cache can hand a stored Brotli variant to a gzip-only client. Per RFC 9110, `Vary` expands the cache key: a stored response serves a later request only if the listed headers match. Every response negotiated on encoding carries `Vary: Accept-Encoding`, including the uncompressed one ([Caching & Conditional Requests](/docs/requests/caching#vary)).

- **Raw `Accept-Encoding` values fragment the cache.** A cache keyed on the literal header stores one copy per distinct string. Normalize it to the few codings the origin produces before keying.
- **Validators differ per encoding.** RFC 9110's weak-validator example is one an origin sends unchanged for the gzip and uncompressed representations: the bytes differ, so a strong `ETag` can't be shared. Give each encoding its own strong `ETag`, or make the shared one weak ([weak ETags](/docs/requests/caching#validators-etag-and-last-modified)). On-the-fly middleware typically weakens it for you, as Django's `GZipMiddleware` does. A weak `ETag` is fine for `If-None-Match`, but `If-Match` compares strongly, so an endpoint taking conditional writes needs a strong validator computed on the uncompressed representation and carried through.

## Choosing an Algorithm

| Coding | Specification | Levels | Notes |
| ------ | ------------- | ------ | ----- |
| `gzip` | RFC 1952 (deflate, RFC 1951) | 1 to 9 | Universal; the fallback every client decodes |
| `br` | RFC 7932 | 0 to 11 | Built-in static dictionary; window up to 16 MiB |
| `zstd` | RFC 8878, RFC 9659 | up to 22; default 3 | Fast at moderate levels; 8 MB window for HTTP |

- **Brotli** ships a 122,784-byte static dictionary in the format, with 121 transformed forms per word, so even a small response finds matches without history. Its window runs from 1 KiB to 16 MiB (minus 16 bytes each). The highest qualities cost the most CPU, which suits anything compressed once and served many times.
- **Zstandard** is tuned for speed. [RFC 9659](https://www.rfc-editor.org/rfc/rfc9659) (September 2024) requires HTTP decoders to support a window up to 8 MB and forbids encoders from needing more, because browsers cap decoder memory.
- **Measured trade-off.** In Cloudflare's Q3 2024 production test at zstd level 3, average ratios were 2.56:1 for gzip, 2.86:1 for zstd and 3.08:1 for Brotli; zstd compressed in 0.848 ms on average against Brotli's 1.544 ms. Brotli's output is smaller; zstd's advantage is CPU per request.
- **`zstd` support, as of December 2026,** per caniuse: Chrome and Edge from 123, Firefox from 126, Opera from 109, Safari on iOS from 26.3; desktop Safari is partial, and Samsung Internet has none. Other clients get Brotli or gzip, so offering it costs nothing.

My default: precompressed Brotli at quality 11 for static assets, zstd or Brotli at a moderate level for dynamic responses, gzip for clients that advertise nothing better.

## Static and Dynamic Responses

**Static assets are compressed once, at build time, at the maximum level,** so the cost is paid in CI, not per request. The build writes `app.3f9a1c.js.br`, `.zst` and `.gz` beside the original, and the server picks the variant the client accepts: nginx's `gzip_static` and `brotli_static` serve `.gz` and `.br` files when they exist. nginx recommends matching modification times on original and compressed files so derived validators agree. Content-hashed names plus `immutable` caching mean each variant is downloaded once per client ([Web Performance](/docs/frontend/web-performance#caching)).

**Dynamic responses are compressed per request at a moderate level,** because a higher level's cost recurs on every request. The defaults reflect that: nginx's `gzip_comp_level` is 1, ngx_brotli's `brotli_comp_level` is 6, zstd's is 3. My default is the server's default level, raised only when a measurement shows the bytes saved are worth the CPU. Node's documentation adds a warning that applies everywhere: compression is expensive, so cache results instead of recompressing the same bytes.

## Streaming Responses

A compressor buffers input to find matches, the opposite of what a stream wants. Server-sent events, streamed HTML, and incremental model or log output can sit in its buffer while the client waits.

- **Flush after each meaningful chunk.** Node's `.flush()` on a compression stream returns as much output as possible "at the cost of degraded compression quality"; every library has an equivalent. A framework that compresses for you must flush when the application does.
- **Or don't compress the stream.** For small events where latency is the point, uncompressed is reasonable.
- **Errors after the first byte can't change the status.** Once a `200` has started, Node's guidance is to end the response and log the error; the client gets a truncated body, and Node's decoders throw on truncated compressed input by default.

## What Not to Compress

- **Already-compressed formats.** JPEG, PNG, WebP, AVIF, video, audio, zip, gzip archives and WOFF2 fonts. MDN warns that compressing them again "can increase the file size." Compress by content-type allowlist (text, JSON, JavaScript, CSS, SVG, XML, WebAssembly), not denylist.
- **Tiny responses.** Below a few hundred bytes, framing and CPU outweigh the saving. Thresholds vary: nginx's `gzip_min_length` defaults to 20 bytes (judged only from `Content-Length`), Cloudflare skips responses under 48 bytes for gzip and 50 for Brotli and zstd, and Django's `GZipMiddleware` skips bodies under 200 bytes.
- **Responses that mix secrets with attacker input,** covered under BREACH below.

**Compression is CPU an attacker can spend.** Each request for a large dynamic response at a high level costs the server work the attacker doesn't pay. Keep dynamic levels moderate, put expensive endpoints behind [rate limits](/docs/requests/rate-limiting), and be ready to stop compressing under load: identity is always acceptable, and MDN cites Microsoft's guidance not to compress above 80% CPU.

## Compression Dictionaries

A shared dictionary lets a response be compressed against bytes the client already has, usually the previous version of the same file. [RFC 9842](https://www.rfc-editor.org/rfc/rfc9842), Compression Dictionary Transport, is a Proposed Standard published in September 2025.

```http
HTTP/2 200
Content-Type: text/javascript
Use-As-Dictionary: match="/js/app.*.js"
Cache-Control: public, max-age=31536000, immutable
```

```http
GET /js/app.7c2e10.js HTTP/2
Accept-Encoding: gzip, br, zstd, dcb, dcz
Available-Dictionary: :pZGm1Av0IEBKARczz7exkNYsZb8LzaMrV7J32a2fFG4=:
```

```http
HTTP/2 200
Content-Encoding: dcb
Vary: accept-encoding, available-dictionary
```

- **`Use-As-Dictionary`** marks a response as a dictionary for future requests matching the `match` pattern (a URL Pattern, no regular expressions), optionally narrowed by `match-dest`, with an optional `id` the client echoes in `Dictionary-ID`.
- **`Available-Dictionary`** carries the SHA-256 hash of the single best-matching dictionary the client holds.
- **`dcb` and `dcz`** are dictionary-compressed Brotli and Zstandard. A `dcb` body starts with a 36-byte header (4-byte magic number, 32-byte hash); a `dcz` body with a 40-byte header built as a zstd skippable frame. The server must use only the dictionary named by that hash.
- **Rules:** HTTPS only; dictionary and response same-origin, or readable through CORS; cacheable responses carry `Vary: accept-encoding, available-dictionary`; clients clear stored dictionaries with cookies, since a dictionary's hash could otherwise track users. `Link: <...>; rel="compression-dictionary"` lets a page tell the browser to prefetch a dictionary.
- **Support:** shipped in Chrome 130, with Chromium browsers including Edge following. MDN marks it "Limited availability" (not Baseline) as of December 2026, so it's an enhancement over Brotli and zstd, never a requirement. Google reports a 23% average reduction in Search's HTML payload against plain Brotli.

Dictionaries pay off for large, frequently updated bundles fetched by repeat visitors, and for HTML sharing a template. A build can produce the delta files ahead of time, keeping the per-request cost at zero.

## BREACH and Secrets in Compressed Responses

Compression leaks information through size. If a response contains a secret and reflects attacker-controlled input, a guess matching part of the secret compresses better, and an attacker watching encrypted response lengths extracts the secret a character at a time. CRIME (2012) did this to TLS-level compression and ended it. BREACH (Black Hat USA 2013) does the same to HTTP body compression, and [RFC 7457](https://www.rfc-editor.org/rfc/rfc7457) notes there is no TLS-level mitigation. A response is exposed when all three hold:

1. It is compressed.
2. It reflects user input (a query parameter, a form field, a search term).
3. It contains a secret (a CSRF token, an API key, personal data).

Mitigations, each removing one condition:

- **Keep secrets and reflected input out of the same compressed body.** Serve tokens and keys from their own uncompressed endpoint, not inline in a page that echoes the query.
- **Mask per response.** Django scrambles its CSRF form value with a fresh random mask on every render and compares only the underlying secret, so there's nothing stable to guess ([CSRF](/docs/security/authentication#csrf)).
- **Don't compress sensitive endpoints:** pages showing an API key or one-time secret, and endpoints echoing input next to account data.
- **Pad lengths** where nothing else works. Django's `GZipMiddleware` implements Heal the BREACH, adding up to 100 random bytes per response. Padding raises the attacker's request count; it doesn't remove the leak.
- **Rate limit,** since the attack needs many requests.

## Compressed Request Bodies

Clients can send `Content-Encoding: gzip` on a request body, and JSON uploads of logs or events shrink well. The danger is on receipt: a few kilobytes of gzip can expand to gigabytes. Body parsers often inflate by default (Express's body-parser inflates gzip, deflate and Brotli unless told not to), and Node's convenience decompression functions default `maxOutputLength` to the largest buffer the runtime allows.

- **Cap the decompressed size,** not just the wire bytes, and stop inflating the moment it's crossed, answering `413 Content Too Large`.
- **Accept only the codings you need.** An unsupported coding gets `415 Unsupported Media Type` with an `Accept-Encoding` header listing the accepted ones, as RFC 9110 specifies.
- **Inflate as a stream,** never buffering the whole decoded body before checking it.
- **Archives are uploads.** A zip or tarball is a file, not a content coding; check its decompressed size and entry count as in [File Uploads](/docs/building-blocks/file-uploads#checking-what-arrived).

## Where Compression Runs

Compress in exactly one layer, as close to the client as possible: the CDN or reverse proxy for dynamic responses, the build for static ones. Compressing in the application as well causes the familiar bugs:

- **Double compression.** The application gzips, the proxy gzips again, and the client decodes once and gets binary. A compressing layer must skip responses that already have `Content-Encoding`, as Django's middleware does.
- **Lost headers.** An edge that compresses may drop `Content-Length`, no longer knowing the final size; Cloudflare documents this, and `Cache-Control: no-transform` from the origin stops it re-encoding.
- **What the origin sees.** CDNs fetch with their own `Accept-Encoding` (Cloudflare sends `br, gzip`), keep the origin's compression when the client supports it, and otherwise decode and re-encode. Check what your CDN does per coding and which status codes it compresses: Cloudflare compresses only `200`, `403` and `404`.
- **`Content-Length` versus streaming.** A precompressed file has a known length; an on-the-fly response usually doesn't, so HTTP/1.1 sends it chunked and HTTP/2 and HTTP/3 use their own framing. A client needing the total size for a progress bar gets it only from precompressed or buffered responses.

## Measuring It

Compare transfer size with resource size. In Chrome DevTools' Network panel, with big request rows enabled, the Size column shows bytes transferred (headers plus encoded body) on top and the decoded size below, and the status bar totals each. In the field, the Resource Timing API exposes `encodedBodySize` (before decoding) and `decodedBodySize` (after); equal and nonzero means the resource arrived uncompressed. `curl --compressed -v` shows the `Content-Encoding` a server chose. Set JavaScript budgets on the compressed size, the one users pay for ([Budgets in CI](/docs/frontend/web-performance#budgets-in-ci)).

## APIs

JSON compresses well, and API responses are dynamic, so they take the moderate-level, per-request path. Compress list endpoints and large documents; leave responses under the threshold alone. Not every HTTP client sends `Accept-Encoding` or decodes by default, so an SDK sets `Accept-Encoding: br, gzip` (or `zstd`) and decodes for the caller ([SDK Design](/docs/api-design/sdk-design)). BREACH applies whenever a response echoes request input next to a token or key. gRPC compresses per message, not per response: peers advertise accepted encodings in `grpc-accept-encoding`, individual messages can skip compression, and an unsupported encoding fails the call with `UNIMPLEMENTED`.

## Checklist

- Text types are compressed by content-type allowlist; images, video, archives and fonts are not.
- Every negotiated response carries `Vary: Accept-Encoding`, and caches normalize the header.
- Strong ETags differ per encoding, or the shared one is weak; conditional writes use a strong validator.
- Static assets are precompressed at build time at maximum level, in Brotli, zstd and gzip.
- Dynamic responses use a moderate level; nobody raises it without a measurement.
- Streamed responses flush, or aren't compressed.
- Responses below a small threshold are sent uncompressed.
- Compression runs in one layer, which skips responses that already have `Content-Encoding`.
- No compressed response holds a secret next to reflected input; CSRF tokens are masked per response.
- Compressed request bodies are capped by decompressed size; unsupported codings get `415`.
- Dictionaries, if used, are an enhancement with Brotli and zstd as the fallback.
- Transfer size and decoded size are both measured, and budgets are set on the compressed one.

## References

**Specifications**

- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110), `Content-Encoding`, `Accept-Encoding` q-values and identity, `415` with `Accept-Encoding`, `Vary` and the cache key, the gzip weak-validator example, non-conformant raw `deflate`
- [RFC 1951: DEFLATE Compressed Data Format](https://www.rfc-editor.org/rfc/rfc1951), the algorithm under gzip and deflate
- [RFC 1952: GZIP File Format](https://www.rfc-editor.org/rfc/rfc1952), the gzip container
- [RFC 7932: Brotli Compressed Data Format](https://www.rfc-editor.org/rfc/rfc7932), the 122,784-byte static dictionary, 121 word transforms, 1 KiB to 16 MiB windows, the `br` coding
- [RFC 8878: Zstandard Compression and the application/zstd Media Type](https://www.rfc-editor.org/rfc/rfc8878), the `zstd` coding
- [RFC 9659: Window Sizing for Zstandard Content Encoding](https://www.rfc-editor.org/rfc/rfc9659), the 8 MB window requirement for HTTP and why
- [RFC 9842: Compression Dictionary Transport](https://www.rfc-editor.org/rfc/rfc9842), `Use-As-Dictionary`, `Available-Dictionary`, `Dictionary-ID`, `dcb` and `dcz` headers, HTTPS and same-origin rules, `Vary`, `rel=compression-dictionary`, cookie-like clearing
- [RFC 7457: Summarizing Known Attacks on TLS](https://www.rfc-editor.org/rfc/rfc7457), CRIME, BREACH, and no TLS-level mitigation for BREACH

**Reference**

- [MDN: Compression in HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Compression), not recompressing compressed formats, `Vary: Accept-Encoding`, end-to-end versus hop-by-hop
- [MDN: Accept-Encoding](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Accept-Encoding), the browser's header, q-value example, identity, skipping compression under load and the 80% CPU guidance
- [MDN: Content-Encoding](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Encoding), the codings including `dcb` and `dcz`, compressed media growing
- [MDN: Compression Dictionary Transport](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Compression_dictionary_transport), limited-availability status, delta and common-strings dictionaries, building `dcb` and `dcz` files
- [MDN: PerformanceResourceTiming.encodedBodySize](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming/encodedBodySize), encoded versus decoded body size in the field
- [caniuse: zstd](https://caniuse.com/zstd), `zstd` content-encoding support by browser as of December 2026
- [Chrome DevTools: Network features reference](https://developer.chrome.com/docs/devtools/network/reference), transferred versus uncompressed size in the Size column
- [Node.js: zlib](https://nodejs.org/api/zlib.html), zstd default level 3, `.flush()` and its cost, caching compression results, `maxOutputLength` default, errors after a `200` has started
- [nginx: ngx_http_gzip_module](https://nginx.org/en/docs/http/ngx_http_gzip_module.html), levels 1 to 9, default level 1, `gzip_min_length` 20 from `Content-Length`
- [nginx: ngx_http_gzip_static_module](https://nginx.org/en/docs/http/ngx_http_gzip_static_module.html), serving precompressed `.gz` files, matching modification times
- [Google: ngx_brotli](https://github.com/google/ngx_brotli), Brotli levels 0 to 11, default level 6, `brotli_static`
- [Express: body-parser](https://github.com/expressjs/body-parser), inflating compressed request bodies by default, `413` and `415` errors
- [gRPC: Compression](https://grpc.io/docs/guides/compression/), per-message compression, `grpc-accept-encoding`, `UNIMPLEMENTED` on unsupported encodings

**Security**

- [BREACH](https://www.breachattack.com/), the three conditions, mitigations in order of effectiveness, Black Hat USA 2013
- [Django: Cross Site Request Forgery protection](https://docs.djangoproject.com/en/stable/ref/csrf/), per-response masking of the CSRF token against BREACH
- [Django: Middleware](https://docs.djangoproject.com/en/stable/ref/middleware/), `GZipMiddleware` 200-byte minimum, skipping already-encoded responses, weak ETags, Heal the BREACH padding up to 100 bytes
- [OWASP: File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html), checking decompressed size of archives

**In practice**

- [Cloudflare: Content compression](https://developers.cloudflare.com/speed/optimization/content/compression/), gzip, Brotli and zstd to visitors, 48 and 50 byte minimums, `br, gzip` to origins, status codes compressed, dropped `Content-Length` and `no-transform`
- [Cloudflare: New standards for a faster and more private Internet](https://blog.cloudflare.com/new-standards/), the Q3 2024 gzip, zstd and Brotli ratios and compression times at zstd level 3
- [Chrome for Developers: Improving Google Search with Compression Dictionaries](https://developer.chrome.com/blog/search-compression-dictionaries), shipping in Chrome 130, the 23% HTML reduction against Brotli
