/**
 * Where proxy.ts sends a page request. Every page lives under app/[lang]: an English URL (/en/<path>/) matches it as it
 * is, and a Hindi URL (/<path>/, unprefixed like the live site) is rewritten to /hi/<path>/. Listing pages at
 * /<path>/page/<n>/ become /<lang>/<path>/?page=<n> (the listings read ?page, lib/pagination.ts), and a path known not
 * to exist becomes /<lang>/__404/ with status 404, so the not-found page of its language renders with a real 404.
 * Plain module, so node:test can load it.
 */
import { EN_PREFIX, HI_PREFIX, fromEnglishPath, isEnglishPath, isSharedPath } from "./english-path.ts";
import { splitPaged } from "./pagination.ts";
import { NOT_FOUND_SEGMENT } from "./routes.ts";

export type Route = { kind: "next" } | { kind: "rewrite"; url: string; status?: 404 };

/** `exists` is lib/known-paths.ts's answer: false is a 404, null leaves the page to decide. `search` includes its "?". */
export function routeFor(pathname: string, search: string, exists: boolean | null): Route {
  const english = isEnglishPath(pathname);
  const prefix = english ? EN_PREFIX : HI_PREFIX;
  if (exists === false) return { kind: "rewrite", url: `/${prefix}/${NOT_FOUND_SEGMENT}/`, status: 404 };

  const path = english ? fromEnglishPath(pathname) : pathname;
  // Served by WordPress or a route handler through next.config.ts, in both languages alike.
  if (!english && isSharedPath(path)) return { kind: "next" };
  const paged = splitPaged(path);
  if (paged) {
    const query = new URLSearchParams(search);
    query.set("page", String(paged.page));
    return { kind: "rewrite", url: `/${prefix}${paged.base}?${query}` };
  }
  if (english) return { kind: "next" };
  return { kind: "rewrite", url: `/${HI_PREFIX}${pathname}${search}` };
}
