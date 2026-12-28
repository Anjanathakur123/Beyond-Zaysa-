import { NextResponse, type NextRequest } from "next/server";
import { markKnownPathsStale, pathExists } from "./lib/known-paths";
import { routeFor } from "./lib/locale-routing";
import { statesPreviewAllowed } from "./lib/states-preview";
import { hasValidSecret } from "./lib/revalidate";

/**
 * Sends every page to its app/[lang] route (lib/locale-routing.ts): Hindi URLs stay unprefixed and are rewritten to
 * /hi/<path>/, English ones are /en/<path>/. Unknown URLs (and listing pages past the last one) get a real 404 before
 * rendering starts: without this, Cache Components streams a 200 shell first and notFound() can only add noindex (a soft
 * 404). See lib/known-paths.ts.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // The publish webhook (app/api/revalidate) isn't a page: let it through, and tell the path index to rebuild.
  if (pathname.startsWith("/api/")) {
    if (request.method === "POST" && hasValidSecret(request.headers.get("authorization"))) {
      markKnownPathsStale();
    }
    return NextResponse.next();
  }
  // QA states page: a real 404 unless this host may show it (lib/states-preview.ts).
  const hiddenPreview = /^\/states-preview\/?$/.test(pathname) && !statesPreviewAllowed(request.headers.get("host"));
  const route = routeFor(pathname, search, hiddenPreview ? false : await pathExists(pathname));
  if (route.kind === "next") return NextResponse.next();
  return NextResponse.rewrite(new URL(route.url, request.url), route.status ? { status: route.status } : undefined);
}

export const config = {
  // "/" and every other path except files, Next internals, and the paths next.config.ts sends to WordPress
  // (/category/, /wp-content/) and the feed, plus /api/revalidate/ only (see above).
  matcher: ["/", "/((?!_next/|api/|category(?:/|$)|feed/?$|wp-content/|.*\\.[a-z0-9]+$).+)", "/api/revalidate/"],
};
