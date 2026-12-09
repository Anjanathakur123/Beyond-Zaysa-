import { getWpText } from "@/lib/seo";

/** The WordPress RSS feed, with URLs rewritten to the public origin. */
export async function GET() {
  let result;
  try {
    result = await getWpText("/feed/");
  } catch {
    return new Response("Feed temporarily unavailable", { status: 503, headers: { "Retry-After": "60" } });
  }
  if (result.status === 404) return new Response("Not found", { status: 404 });
  return new Response(result.body, { headers: { "Content-Type": "application/rss+xml; charset=UTF-8" } });
}
