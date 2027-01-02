import { cacheLife, cacheTag } from "next/cache";
import { englishFor } from "./english-store";
import { ITEM_TYPE, isItem, resolvePath } from "./resolve-path";
import { TAGS } from "./revalidate";
import { isReviewedEnglish } from "./reviewed-english";
import { safeResult } from "./safe";
import { SITEMAP_LIFE, getWpText } from "./seo";
import { englishLocs, sitemapLocs, toEnglishSitemap } from "./sitemap-en";

/** Some item could not be looked up (WordPress or the English store failed): asked again soon, so the gap doesn't stay for hours. */
const INCOMPLETE_LIFE = { stale: 300, revalidate: 300, expire: SITEMAP_LIFE.expire };

/** True when the item at this public URL has reviewed English for its current Hindi text; false for anything else; null when it can't be told. */
async function hasCurrentEnglish(loc: string): Promise<boolean | null> {
  if (!isReviewedEnglish(loc)) return false;
  const lookup = async (): Promise<boolean | null> => {
    const resolved = await resolvePath(new URL(loc).pathname.split("/").filter(Boolean));
    if (!resolved || !isItem(resolved)) return false;
    const english = await englishFor(resolved.post, ITEM_TYPE[resolved.kind]);
    return english.ok ? english.data !== null : null;
  };
  const result = await safeResult(lookup());
  return result.ok ? result.data : null;
}

/**
 * The English twin of a Rank Math item sitemap (`wpFile`, e.g. "post-sitemap.xml"): only the items that have English
 * for their current Hindi text, each at its /en/ URL. Tagged so a saved translation (lib/english-job.ts) or a change in
 * WordPress rebuilds it. Throws when the WordPress sitemap can't be read, so that isn't cached.
 */
export async function getEnglishSitemap(wpFile: string): Promise<{ status: 200 | 404; body: string }> {
  "use cache: remote";
  cacheTag(TAGS.sitemaps, TAGS.englishSitemaps);
  const source = await getWpText(`/${wpFile}`);
  if (source.status === 404) {
    cacheLife(SITEMAP_LIFE);
    return source;
  }
  const { withEnglish, unknown } = await englishLocs(sitemapLocs(source.body), hasCurrentEnglish);
  cacheLife(unknown > 0 ? INCOMPLETE_LIFE : SITEMAP_LIFE);
  return { status: 200, body: toEnglishSitemap(source.body, withEnglish) };
}
