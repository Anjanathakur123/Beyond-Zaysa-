/**
 * The forms' rate limit counted in one place for the whole deployment. The host can run several server instances, and
 * lib/form-guard.ts counts in the memory of one, so the count is kept in Redis (Upstash, over its REST API).
 */
import { createHmac, randomUUID } from "node:crypto";
import { createRateLimiter, type RateLimiter } from "./form-guard.ts";

export type SharedStore = { url: string; token: string };

type SharedLimiterOptions = {
  /** Keeps the counts of each form, and of preview and production, apart. */
  name: string;
  limit: number;
  windowMs: number;
  store: SharedStore | null;
  now?: () => number;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

/**
 * Same rule as createRateLimiter: a sliding window, and a refused hit is not counted. One script, so two instances
 * asking at the same moment can't both take the last place.
 */
const TAKE_SCRIPT = `
redis.call("ZREMRANGEBYSCORE", KEYS[1], "-inf", ARGV[1] - ARGV[2])
if redis.call("ZCARD", KEYS[1]) >= tonumber(ARGV[3]) then return 0 end
redis.call("ZADD", KEYS[1], ARGV[1], ARGV[4])
redis.call("PEXPIRE", KEYS[1], ARGV[2])
return 1`;

/** The store from the variables Vercel's Upstash integration sets, or null when they are missing. */
export function sharedStoreFromEnv(env: Record<string, string | undefined> = process.env): SharedStore | null {
  const { KV_REST_API_URL: url, KV_REST_API_TOKEN: token } = env;
  return url && token ? { url, token } : null;
}

/**
 * At most `limit` hits per `windowMs` per key, across all instances. Without a store, or when it can't be reached,
 * this instance's own count decides, so the forms keep working and are never without a limit.
 */
export function createSharedRateLimiter(options: SharedLimiterOptions): RateLimiter {
  const { name, limit, windowMs, store, now = Date.now, fetchImpl = fetch, timeoutMs = 2000 } = options;
  const local = createRateLimiter(limit, windowMs, now);
  if (!store) return local;

  return {
    async take(key) {
      // The IP itself is never stored, only a keyed hash that expires with the window.
      const id = createHmac("sha256", store.token).update(key).digest("hex").slice(0, 32);
      const command = ["EVAL", TAKE_SCRIPT, 1, `rate:${name}:${id}`, now(), windowMs, limit, randomUUID()];
      try {
        const res = await fetchImpl(store.url, {
          method: "POST",
          headers: { Authorization: `Bearer ${store.token}`, "Content-Type": "application/json" },
          body: JSON.stringify(command),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!res.ok) throw new Error(`status ${res.status}`);
        const { result } = (await res.json()) as { result?: unknown };
        if (result !== 0 && result !== 1) throw new Error("unexpected answer");
        return result === 1;
      } catch (error) {
        console.error("Rate limit: shared store failed, counting in this instance:", error instanceof Error ? error.message : "unknown error");
        return local.take(key);
      }
    },
  };
}
