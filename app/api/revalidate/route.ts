import { revalidateTag } from "next/cache";
import { bearerToken, parseSaveEvent, secretMatches, tagsForEvent } from "@/lib/revalidate";

/**
 * Publish webhook: WordPress (wordpress/mu-plugins/beyond-zasya-revalidate.php) POSTs here after a save so the
 * change shows without waiting for the cache to age out. The canonical URL ends in "/" (trailingSlash).
 * The item's own tags expire at once; listings and the permalink index are marked stale and refresh on next visit.
 */
export async function POST(request: Request) {
  // Check the secret before reading the body, so an unauthenticated caller can't make us parse anything.
  if (!secretMatches(bearerToken(request.headers.get("authorization")), process.env.REVALIDATE_SECRET)) {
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
  return Response.json({ ok: true, revalidated: [...immediate, ...background] });
}
