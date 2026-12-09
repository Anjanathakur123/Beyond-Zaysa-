import { SITE_ORIGIN } from "@/lib/routes";

/** robots.txt, same as the live site: allow everything and point to the sitemap index. */
export function GET() {
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
