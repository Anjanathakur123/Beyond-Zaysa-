import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { translateSaved } from "@/lib/english-job";
import { hasValidSecret, parseSaveEvent, tagsForEvent } from "@/lib/revalidate";

/** The English translation runs after the answer (see the end of POST) and can take minutes for a long article. */
export const maxDuration = 300;

/**
 * Publish webhook: WordPress (wordpress/mu-plugins/beyond-zasya-revalidate.php) POSTs here after a save so the
 * change shows without waiting for the cache to age out. The canonical URL ends in "/" (trailingSlash).
 * The item, its listings and the permalink index expire at once; the sitemaps and feed refresh in the background.
 * After the answer, the item is translated into English once and stored (lib/english-job.ts): WordPress isn't kept waiting.
 */
export async function POST(request: Request) {
  // Check the secret before reading the body, so an unauthenticated caller can't make us parse anything.
  if (!hasValidSecret(request.headers.get("authorization"))) {
    return Response.json({ ok: false }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid JSON" }, { status: 400 });
  }
  const event = parseSaveEvent(body);
  if (!event) return Response.json({ ok: false, error: "invalid event" }, { status: 400 });

  const { immediate, background } = tagsForEvent(event);
  for (const tag of immediate) revalidateTag(tag, { expire: 0 });
  for (const tag of background) revalidateTag(tag, "max");
  console.log(`[beyond-zasya] revalidate ${event.type} ${event.slug}: ${immediate.length + background.length} tags`);
  after(() => translateSaved(event));
  return Response.json({ ok: true, revalidated: [...immediate, ...background] });
}
