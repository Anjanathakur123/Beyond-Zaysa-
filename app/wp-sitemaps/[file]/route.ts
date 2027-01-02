import { getEnglishSitemap } from "@/lib/english-sitemap";
import { PATH_REDIRECTS } from "@/lib/redirects";
import { HAS_REVIEWED_ENGLISH } from "@/lib/reviewed-english";
import { getWpText } from "@/lib/seo";
import { EN_ITEM_SITEMAP_FILE, EN_SITE_SITEMAP_FILE, addEnglishSitemaps, dropRedirected, englishSiteSitemap } from "@/lib/sitemap-en";

const FILE = /^(?:sitemap_index|main-sitemap|[a-z-]+-sitemap\d*)\.(?:xml|xsl)$/;

type Sitemap = { status: 200 | 404; body: string };

/**
 * Rank Math sitemaps and stylesheet, proxied from WordPress with URLs rewritten to the public origin. The sitemap
 * index also lists the English sitemaps: en-post-sitemap<n>.xml, en-page-sitemap<n>.xml and en-vrat-katha-sitemap<n>.xml
 * (the items of each Rank Math sitemap with reviewed English, at their /en/ URLs; left out while there are none) and en-site-sitemap.xml (the pages this app makes).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!FILE.test(file)) return new Response("Not found", { status: 404 });
  let result: Sitemap;
  try {
    result = await readSitemap(file);
  } catch {
    return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "Retry-After": "60" } });
  }
  if (result.status === 404) return new Response("Not found", { status: 404 });
  // Chrome no longer runs XSLT, so Rank Math's stylesheet line only makes it show an error banner over the XML.
  // Crawlers ignore it; without it every browser shows the plain XML tree.
  const xml = file.endsWith(".xml") ? result.body.replace(/<\?xml-stylesheet[^>]*\?>\s*/, "") : result.body;
  return new Response(file === "sitemap_index.xml" ? addEnglishSitemaps(xml, HAS_REVIEWED_ENGLISH) : dropRedirected(xml, PATH_REDIRECTS), {
    headers: { "Content-Type": "text/xml; charset=UTF-8", "X-Robots-Tag": "noindex" },
  });
}

/** The sitemap `file` names: an English one is built here, any other comes from WordPress. Throws when WordPress can't be read. */
async function readSitemap(file: string): Promise<Sitemap> {
  if (file === EN_SITE_SITEMAP_FILE) return { status: 200, body: englishSiteSitemap() };
  const english = EN_ITEM_SITEMAP_FILE.exec(file);
  return english ? getEnglishSitemap(english[1]) : getWpText(`/${file}`);
}
