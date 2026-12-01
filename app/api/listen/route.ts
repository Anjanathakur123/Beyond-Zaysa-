import type { NextRequest } from "next/server";
import { postBody, vratBody } from "@/lib/post-body";
import { hindiOnlyTitle } from "@/lib/post-html";
import { audioStream, cachedAudio, ttsConfigured } from "@/lib/tts";
import { getPostBySlug, getVratBySlug } from "@/lib/wordpress";

/**
 * GET /api/listen?kind=post|vrat&slug=<slug>&v=<modified>
 * The article read aloud by Azure's male Hindi voice, as MP3. `v` (the post's last-modified date) is only
 * there so a new version gets a new URL; browsers and the CDN may keep each version for a long time.
 * 503 when Azure is not configured, so the player falls back to the browser's own voice.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const kind = params.get("kind");
  const rawSlug = params.get("slug") ?? "";
  if ((kind !== "post" && kind !== "vrat") || !rawSlug || rawSlug.length > 300) {
    return new Response("Bad request", { status: 400 });
  }
  if (!ttsConfigured()) return new Response("Voice not configured", { status: 503 });

  let slug = rawSlug;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    /* already decoded */
  }
  const post = kind === "vrat" ? await getVratBySlug(slug) : await getPostBySlug(slug);
  if (!post) return new Response("Not found", { status: 404 });

  const headers = {
    "Content-Type": "audio/mpeg",
    "Cache-Control": "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=86400",
  };
  const key = `${kind}:${post.id}:${post.modified}`;
  const cached = cachedAudio(key);
  if (cached) {
    return new Response(cached as Uint8Array<ArrayBuffer>, { headers: { ...headers, "Content-Length": String(cached.length) } });
  }
  const { html } = kind === "vrat" ? vratBody(post) : postBody(post);
  try {
    return new Response(await audioStream(key, hindiOnlyTitle(post.title), html), { headers });
  } catch (error) {
    console.error("[beyond-zasya] /api/listen:", error instanceof Error ? error.message : error);
    return new Response("Voice unavailable", { status: 502 });
  }
}
