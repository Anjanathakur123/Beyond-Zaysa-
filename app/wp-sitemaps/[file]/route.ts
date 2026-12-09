import { getWpText } from "@/lib/seo";

const FILE = /^(?:sitemap_index|main-sitemap|[a-z-]+-sitemap\d*)\.(?:xml|xsl)$/;

/** Rank Math sitemaps and stylesheet, proxied from WordPress with URLs rewritten to the public origin. */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!FILE.test(file)) return new Response("Not found", { status: 404 });
  let result;
  try {
    result = await getWpText(`/${file}`);
  } catch {
    return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "Retry-After": "60" } });
  }
  if (result.status === 404) return new Response("Not found", { status: 404 });
  return new Response(result.body, {
    headers: { "Content-Type": "text/xml; charset=UTF-8", "X-Robots-Tag": "noindex" },
  });
}
