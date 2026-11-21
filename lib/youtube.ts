import { cacheLife, cacheTag } from "next/cache";
import { decodeEntities } from "./wordpress";

export type Video = {
  id: string;
  title: string;
  url: string;
  thumbnail: string;
};

const FEED_URL = "https://www.youtube.com/feeds/videos.xml?channel_id=UC6L8N24TotnLDVdxGKl7RZA";

/** Latest uploads from the channel's public RSS feed (no API key). Throws on failure; callers fall back to []. */
export async function getLatestVideos(limit = 8): Promise<Video[]> {
  "use cache";
  cacheLife({ stale: 600, revalidate: 3600, expire: 86400 });
  cacheTag("youtube");
  const res = await fetch(FEED_URL, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`YouTube feed failed (${res.status})`);
  const xml = await res.text();
  const videos: Video[] = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = m[1].match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
    const title = m[1].match(/<title>([\s\S]*?)<\/title>/)?.[1];
    if (!id || !title) continue;
    videos.push({
      id,
      title: decodeEntities(title).trim(),
      url: `https://www.youtube.com/watch?v=${id}`,
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    });
    if (videos.length >= limit) break;
  }
  return videos;
}
