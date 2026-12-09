import { NextResponse, type NextRequest } from "next/server";
import { pathExists } from "./lib/known-paths";

/**
 * Answers unknown URLs (and listing pages past the last one) with a real 404 before rendering starts. Without
 * this, Cache Components streams a 200 shell first and notFound() can only add noindex (a soft 404).
 * See lib/known-paths.ts.
 */
export async function proxy(request: NextRequest) {
  const exists = await pathExists(request.nextUrl.pathname);
  if (exists === false) {
    return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  }
  return NextResponse.next();
}

export const config = {
  // Everything except "/", files, Next internals, and the paths next.config.ts sends to WordPress
  // (/category/, /wp-content/) and the feed.
  matcher: ["/((?!_next/|api/|category(?:/|$)|feed/?$|wp-content/|.*\\.[a-z0-9]+$).+)"],
};
