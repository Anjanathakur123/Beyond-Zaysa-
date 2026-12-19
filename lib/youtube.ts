import { cacheLife, cacheTag } from "next/cache";
import { THIRTY_DAYS, decodeEntities, wpJsonRoot } from "./wordpress";

export type Video = {
  id: string;
  title: string;
  url: string;
  thumbnail: string;
};

const CHANNEL_ID = "UC6L8N24TotnLDVdxGKl7RZA";
/** A channel's uploads playlist id is its channel id with the "UC" prefix swapped for "UU". */
const UPLOADS_PLAYLIST_ID = `UU${CHANNEL_ID.slice(2)}`;
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const MAX_API_PAGES = 40; // 40 x 50 = 2000 videos
const SKIPPED_TITLES = new Set(["Private video", "Deleted video"]);

function toVideo(id: string, title: string): Video {
  return {
    id,
    title: decodeEntities(title).trim(),
    url: `https://www.youtube.com/watch?v=${id}`,
    thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  };
}

async function fetchFeedVideos(limit: number): Promise<Video[]> {
  const res = await fetch(FEED_URL, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`YouTube feed failed (${res.status})`);
  const xml = await res.text();
  const videos: Video[] = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = m[1].match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
    const title = m[1].match(/<title>([\s\S]*?)<\/title>/)?.[1];
    if (!id || !title) continue;
    videos.push(toVideo(id, title));
    if (videos.length >= limit) break;
  }
  return videos;
}

type DbVideoRow = { video_id?: string; title?: string | null };

/**
 * Videos saved in WordPress by the `fetch_youtube_videos_event` cron (table `wp_latest_youtube_videos`),
 * served by the custom `zasya/v1/videos` REST route in the theme's functions.php. Newest first.
 */
async function fetchDbVideos(limit: number): Promise<Video[]> {
  const res = await fetch(`${wpJsonRoot()}/zasya/v1/videos?limit=${limit}`, {
    signal: AbortSignal.timeout(15000),
  });
  // 404 = the REST route isn't installed in functions.php yet: not an error, just use the next source.
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`WordPress videos endpoint failed (${res.status})`);
  const rows = (await res.json()) as DbVideoRow[];
  const videos: Video[] = [];
  const seen = new Set<string>();
  for (const row of Array.isArray(rows) ? rows : []) {
    const id = row.video_id?.trim();
    const title = row.title?.trim();
    if (!id || !/^[\w-]{11}$/.test(id) || !title || SKIPPED_TITLES.has(title) || seen.has(id)) continue;
    seen.add(id);
    videos.push(toVideo(id, title));
  }
  return videos;
}

/** Runs `primary`; on error or an empty result, returns null so the caller can fall back (errors are logged as warnings). */
async function tryVideos(label: string, primary: () => Promise<Video[]>): Promise<Video[] | null> {
  try {
    const videos = await primary();
    return videos.length > 0 ? videos : null;
  } catch (e) {
    console.warn(`${label} failed, falling back:`, e instanceof Error ? e.message : "unknown error");
    return null;
  }
}

type PlaylistResponse = {
  nextPageToken?: string;
  items?: { snippet?: { title?: string; resourceId?: { videoId?: string } } }[];
};

async function fetchUploadsViaApi(key: string): Promise<Video[]> {
  const videos: Video[] = [];
  const seen = new Set<string>();
  let pageToken: string | undefined;
  for (let page = 0; page < MAX_API_PAGES; page++) {
    const params = new URLSearchParams({
      part: "snippet",
      maxResults: "50",
      playlistId: UPLOADS_PLAYLIST_ID,
      key,
    });
    if (pageToken) params.set("pageToken", pageToken);
    const res = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?${params}`, {
      signal: AbortSignal.timeout(15000),
    });
    // Never include the URL (it carries the key) in the error.
    if (!res.ok) throw new Error(`YouTube API failed (${res.status})`);
    const data = (await res.json()) as PlaylistResponse;
    for (const item of data.items ?? []) {
      const id = item.snippet?.resourceId?.videoId;
      const title = item.snippet?.title?.trim();
      if (!id || !title || SKIPPED_TITLES.has(title) || seen.has(id)) continue;
      seen.add(id);
      videos.push(toVideo(id, title));
    }
    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }
  return videos;
}

/**
 * Never throws out of a cached scope: an error thrown there fails the prerender of every page that reads it,
 * even when the caller catches it (safe() can't help), so one 503 from YouTube's RSS feed would stop the whole build.
 * Instead the failure is logged and cached as an empty list for a few minutes ('minutes': refreshed after about a
 * minute, never short-lived enough to break prerendering), so the next request tries again.
 */
function noVideos(label: string, error: unknown): Video[] {
  cacheLife("minutes");
  console.warn(`${label}: no videos for now:`, error instanceof Error ? error.message : "unknown error");
  return [];
}

/**
 * Latest uploads. Reads the videos WordPress has stored (see `fetchDbVideos`);
 * falls back to the channel's public RSS feed. Empty (briefly cached) when both fail.
 */
export async function getLatestVideos(limit = 8): Promise<Video[]> {
  "use cache: remote";
  cacheTag("youtube");
  let videos: Video[];
  try {
    videos = (await tryVideos("getLatestVideos: WordPress", () => fetchDbVideos(limit))) ?? (await fetchFeedVideos(limit));
  } catch (error) {
    return noVideos("getLatestVideos", error);
  }
  cacheLife({ stale: 600, revalidate: 3600, expire: THIRTY_DAYS });
  return videos;
}

/**
 * Every video to list on /videos, newest first. Sources, in order:
 * 1. Videos WordPress has stored in its database (see `fetchDbVideos`).
 * 2. YouTube Data API v3 uploads playlist, if `YOUTUBE_API_KEY` (server-only) is set.
 * 3. The public RSS feed (latest 15 only).
 * Null (briefly cached) when all of them fail, so /videos can show its error state rather than "no videos".
 */
export async function getAllVideos(): Promise<Video[] | null> {
  "use cache: remote";
  cacheTag("youtube");
  let videos: Video[];
  try {
    videos = await allVideosFromSources();
  } catch (error) {
    noVideos("getAllVideos", error);
    return null;
  }
  cacheLife({ stale: 600, revalidate: 3600, expire: THIRTY_DAYS });
  return videos;
}

async function allVideosFromSources(): Promise<Video[]> {
  const fromDb = await tryVideos("getAllVideos: WordPress", () => fetchDbVideos(2000));
  if (fromDb) return fromDb;
  const key = process.env.YOUTUBE_API_KEY;
  if (key) {
    const fromApi = await tryVideos("getAllVideos: YouTube API", () => fetchUploadsViaApi(key));
    if (fromApi) return fromApi;
  }
  return fetchFeedVideos(15);
}
