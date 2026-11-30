import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  FORWARDED_IF_NONE_MATCH,
  errorResponse,
  requestIdHeaders,
  resolveApiVersion,
} from "@/lib/api";
import { RATE_LIMIT_KEY_HEADER, checkRateLimit, ipKey } from "@/lib/ratelimit";
import { uuidv7 } from "@/lib/uuid";
import { METHOD_OVERRIDE_HEADER, handleQuery, queryDiscoveryHeaders, queryKind } from "@/lib/query";

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS, QUERY",
    "Access-Control-Allow-Headers": `Content-Type, Authorization, Api-Version, Idempotency-Key, If-None-Match, Secret-Check, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID, ${METHOD_OVERRIDE_HEADER}`,
    "Access-Control-Expose-Headers":
      "Api-Version, Deprecation, Sunset, Link, RateLimit, RateLimit-Policy, Retry-After, Request-Id, X-Request-ID, Accept-Query, ETag, Idempotent-Replayed, Secret-Expires-At, Mcp-Session-Id",
    "Access-Control-Max-Age": "86400",
  };
}

/**
 * The request as forwarded to the route: the counted rate-limit key added,
 * and any client-supplied copy of that header replaced.
 */
function forwardedHeaders(request: NextRequest): Headers {
  const headers = new Headers(request.headers);
  headers.set(RATE_LIMIT_KEY_HEADER, ipKey(request));
  // The platform strips If-None-Match before the route; keep a copy it won't.
  headers.delete(FORWARDED_IF_NONE_MATCH);
  const ifNoneMatch = request.headers.get("if-none-match");
  if (ifNoneMatch) headers.set(FORWARDED_IF_NONE_MATCH, ifNoneMatch);
  return headers;
}

/**
 * Apply per-request API headers required by the API design docs:
 *   - Request-Id (UUID v7), plus the legacy X-Request-ID alias
 *   - X-RateLimit-Limit / -Remaining / -Reset
 *   - RateLimit-Policy / RateLimit (IETF draft-ietf-httpapi-ratelimit-headers)
 *   - Retry-After (when limited)
 *   - Api-Version / Vary, plus Deprecation / Sunset / Link for deprecated
 *     versions; an unknown Api-Version short-circuits with a 400
 *
 * Returns either a short-circuit response (429 rate limited, 400 bad
 * Api-Version), or a header bag to merge
 * into the downstream response.
 */
async function applyApiHeaders(
  request: NextRequest,
): Promise<
  { blocked: true; response: Response } | { blocked: false; headers: Record<string, string> }
> {
  const rl = await checkRateLimit(ipKey(request));
  const requestId = uuidv7();

  if (rl.limited) {
    return {
      blocked: true,
      response: Response.json(
        { message: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            ...requestIdHeaders(requestId),
            ...rl.headers,
            ...corsHeaders(),
          },
        },
      ),
    };
  }

  const version = resolveApiVersion(request.headers.get("api-version"));
  if (!version.ok) {
    return {
      blocked: true,
      response: Response.json(version.body, {
        status: 400,
        headers: {
          ...requestIdHeaders(requestId),
          ...rl.headers,
          ...corsHeaders(),
        },
      }),
    };
  }

  return {
    blocked: false,
    headers: {
      ...requestIdHeaders(requestId),
      ...rl.headers,
      ...version.headers,
    },
  };
}

function withHeaders(response: Response, headers: Record<string, string>): Response {
  for (const [k, v] of Object.entries(headers)) response.headers.set(k, v);
  return response;
}

export async function proxy(request: NextRequest): Promise<Response> {
  const host = request.headers.get("host") || "";
  const { pathname } = request.nextUrl;
  const isApiSubdomain = host.startsWith("api.");
  // The MCP server: mcp.syntaqx.com (mcp.localhost:3000 locally), or /mcp on
  // any host. All of it is API traffic, served by app/mcp.
  const isMcpSubdomain = host.startsWith("mcp.");
  const isMcpPath = pathname === "/mcp" || isMcpSubdomain;
  const isApiPath = pathname.startsWith("/api") || isApiSubdomain || isMcpPath;

  // The api and mcp hosts serve no pages, so crawlers stay off them entirely.
  // Answered before rate limiting so a crawler never spends quota on it.
  if ((isApiSubdomain || isMcpSubdomain) && pathname === "/robots.txt") {
    return new Response("User-agent: *\nDisallow: /\n", {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=86400",
      },
    });
  }

  // Handle CORS preflight for API routes
  if (request.method === "OPTIONS" && isApiPath) {
    return new Response(null, {
      status: 204,
      headers: { ...corsHeaders(), ...queryDiscoveryHeaders(pathname) },
    });
  }

  // All API traffic from here on is rate-limited and gets a Request-Id.
  if (!isApiPath) {
    return NextResponse.next();
  }

  const result = await applyApiHeaders(request);
  if (result.blocked) return result.response;
  const apiHeaders = { ...result.headers, ...queryDiscoveryHeaders(pathname) };

  // HTTP QUERY: native, or POST + X-HTTP-Method-Override. Route handlers
  // can't dispatch it, so it's served here. See /docs/requests/http-query.
  const kind = queryKind(request);
  if (kind === "invalid") {
    return withHeaders(
      errorResponse(400, `${METHOD_OVERRIDE_HEADER} only supports overriding POST to QUERY.`),
      { ...apiHeaders, ...corsHeaders() },
    );
  }
  if (kind) {
    return handleQuery(request, kind).then((res) =>
      withHeaders(res, { ...apiHeaders, ...corsHeaders() }),
    );
  }

  // Production: api.syntaqx.com/<path> → /api/<path>, with the root serving
  // the endpoint index. Unknown paths reach the /api catch-all (404).
  // mcp.syntaqx.com and /mcp → /mcp; other mcp.* paths reach that 404 too.
  if (isApiSubdomain || isMcpPath) {
    const url = request.nextUrl.clone();
    const root = pathname === "/" || pathname === "";
    if (isMcpPath) url.pathname = root || pathname === "/mcp" ? "/mcp" : `/api${pathname}`;
    else url.pathname = root ? "/api" : `/api${pathname}`;
    const response = NextResponse.rewrite(url, { request: { headers: forwardedHeaders(request) } });
    for (const [k, v] of Object.entries({ ...apiHeaders, ...corsHeaders() })) {
      response.headers.set(k, v);
    }
    return response;
  }

  // Main domain: any /api/* request — attach API headers and pass through.
  const response = NextResponse.next({ request: { headers: forwardedHeaders(request) } });
  for (const [k, v] of Object.entries(apiHeaders)) {
    response.headers.set(k, v);
  }
  if (pathname.startsWith("/api")) {
    for (const [k, v] of Object.entries(corsHeaders())) {
      response.headers.set(k, v);
    }
  }
  return response;
}

export const config = {
  matcher: [
    "/api/:path*",
    "/mcp",
    // Every path on the api and mcp subdomains. The host condition keeps the
    // main site's pages out of the proxy.
    { source: "/:path*", has: [{ type: "host", value: "api.syntaqx.com" }] },
    { source: "/:path*", has: [{ type: "host", value: "mcp.syntaqx.com" }] },
    { source: "/:path*", has: [{ type: "host", value: "mcp.localhost" }] },
  ],
};
