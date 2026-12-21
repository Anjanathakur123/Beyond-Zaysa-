import { NextResponse, type NextRequest } from "next/server";
import { markKnownPathsStale, pathExists } from "./lib/known-paths";
import { statesPreviewAllowed } from "./lib/states-preview";
import { bearerToken, secretMatches } from "./lib/revalidate";
import { baseSecurityHeaders, contentSecurityPolicy } from "./lib/security-headers";

/**
 * The next.config.ts headers() do not reach a response made here, so the 404 pages get the security headers directly.
 */
function withSecurityHeaders(res: NextResponse): NextResponse {
  for (const { key, value } of baseSecurityHeaders()) res.headers.set(key, value);
  res.headers.set("Content-Security-Policy", contentSecurityPolicy(process.env.NODE_ENV !== "production"));
  return res;
}

/**
 * Answers unknown URLs (and listing pages past the last one) with a real 404 before rendering starts. Without
 * this, Cache Components streams a 200 shell first and notFound() can only add noindex (a soft 404).
 * See lib/known-paths.ts.
 */
export async function proxy(request: NextRequest) {
  // The publish webhook (app/api/revalidate) isn't a page: let it through, and tell the path index to rebuild.
  if (request.nextUrl.pathname.startsWith("/api/")) {
    if (request.method === "POST" && secretMatches(bearerToken(request.headers.get("authorization")), process.env.REVALIDATE_SECRET)) {
      markKnownPathsStale();
    }
    return NextResponse.next();
  }
  // QA states page: a real 404 unless this host may show it (lib/states-preview.ts).
  if (/^\/states-preview\/?$/.test(request.nextUrl.pathname) && !statesPreviewAllowed(request.headers.get("host"))) {
    return withSecurityHeaders(NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 }));
  }
  const exists = await pathExists(request.nextUrl.pathname);
  if (exists === false) {
    return withSecurityHeaders(NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 }));
  }
  return NextResponse.next();
}

export const config = {
  // Everything except "/", files, Next internals, and the paths next.config.ts sends to WordPress
  // (/category/, /wp-content/) and the feed, plus /api/revalidate/ only (see above).
  matcher: ["/((?!_next/|api/|category(?:/|$)|feed/?$|wp-content/|.*\\.[a-z0-9]+$).+)", "/api/revalidate/"],
};