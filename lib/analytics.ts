import { createSign } from "node:crypto";
import { cacheLife, cacheTag } from "next/cache";
import { THIRTY_DAYS } from "./wordpress";

/**
 * Google Analytics 4 Data API, read through a service account that has Viewer access on the property.
 * Env (server-only):
 *   GA_PROPERTY_ID   numeric property id (Admin > Property details), not the "G-..." measurement id
 *   GA_CLIENT_EMAIL  service account email ("client_email" in its JSON key)
 *   GA_PRIVATE_KEY   service account private key ("private_key" in its JSON key)
 * No extra dependency: the OAuth token is a self-signed JWT (RS256) exchanged at Google's token endpoint.
 */

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/analytics.readonly";

type GaConfig = { propertyId: string; clientEmail: string; privateKey: string };

function gaConfig(propertyId = process.env.GA_PROPERTY_ID?.trim()): GaConfig | null {
  const clientEmail = process.env.GA_CLIENT_EMAIL?.trim();
  // .env files often keep the key on one line with literal "\n"; turn those back into newlines.
  const privateKey = process.env.GA_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  if (!propertyId || !clientEmail || !privateKey) return null;
  return { propertyId, clientEmail, privateKey };
}

const base64url = (input: string | Buffer) => Buffer.from(input).toString("base64url");

async function getAccessToken({ clientEmail, privateKey }: GaConfig): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(JSON.stringify({ iss: clientEmail, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 }));
  const signature = createSign("RSA-SHA256").update(`${header}.${claims}`).sign(privateKey);
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claims}.${base64url(signature)}`,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Google token request failed (${res.status})`);
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) throw new Error("Google token response had no access_token");
  return data.access_token;
}

type RunReportResponse = {
  rows?: { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] }[];
};

export type PageViews = { path: string; views: number };

/**
 * Most viewed page paths over the last `days` days, most viewed first. Returns [] when GA is not configured
 * (checked on every call, so adding the env vars takes effect without waiting out a cached empty result);
 * throws on API errors (callers fall back).
 */
export async function getTopPages(days: number, limit = 100): Promise<PageViews[]> {
  const propertyId = gaConfig()?.propertyId;
  return propertyId ? fetchTopPages(propertyId, days, limit) : [];
}

/** The GA report itself, cached for a few hours: the ranking barely moves within a day. Credentials are read
 * inside (never passed in), so they don't become part of the cache key. */
async function fetchTopPages(propertyId: string, days: number, limit: number): Promise<PageViews[]> {
  "use cache: remote";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: THIRTY_DAYS });
  cacheTag("analytics");
  const config = gaConfig(propertyId);
  if (!config) return [];
  const token = await getAccessToken(config);
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(config.propertyId)}:runReport`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
      dimensions: [{ name: "pagePath" }],
      metrics: [{ name: "screenPageViews" }],
      orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
      limit,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`GA runReport failed (${res.status})`);
  const data = (await res.json()) as RunReportResponse;
  return (data.rows ?? []).flatMap((row) => {
    const path = row.dimensionValues?.[0]?.value;
    const views = Number(row.metricValues?.[0]?.value);
    return path && Number.isFinite(views) ? [{ path, views }] : [];
  });
}
