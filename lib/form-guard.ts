/**
 * Abuse protection shared by the contact and newsletter server actions: header-safe text, the honeypot check, a
 * per-IP rate limit and the client's IP.
 */

/** A text field of a submitted form, trimmed; "" when it is missing or a file. */
export function formText(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

/** Name of the hidden honeypot input (app/_components/HoneypotField.tsx). */
export const HONEYPOT_FIELD = "hz_trap";

/** True when the hidden honeypot field has a value: only a bot fills it. */
export function isHoneypotFilled(fd: FormData): boolean {
  return formText(fd, HONEYPOT_FIELD) !== "";
}

/**
 * For values that end up in an email header (name, subject): CR / LF and other control characters become a space,
 * so a value cannot add headers ("x\r\nBcc: victim@example.com"). Runs of whitespace collapse to one space.
 */
export function cleanHeaderText(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]+/g, " ").replace(/\s{2,}/g, " ").trim();
}

type Bucket = { hits: number[] };

/** `take` records a hit for a key; false when the key is over the limit (the hit is then not counted). */
export type RateLimiter = { take(key: string): boolean | Promise<boolean> };

/** Most keys an in-memory limiter keeps; past this, expired keys are dropped first, then the oldest. */
const MAX_KEYS = 10_000;

/**
 * Sliding-window rate limiter: at most `limit` hits per `windowMs` per key. In memory, so it counts per server
 * process: the count for all instances together is in lib/shared-rate-limit.ts, which falls back to this one.
 */
export function createRateLimiter(limit: number, windowMs: number, now: () => number = Date.now) {
  const buckets = new Map<string, Bucket>();

  function prune(t: number) {
    for (const [key, b] of buckets) if (b.hits[b.hits.length - 1] <= t - windowMs) buckets.delete(key);
    // Map keeps insertion order: drop the oldest keys if pruning was not enough.
    for (const key of buckets.keys()) {
      if (buckets.size < MAX_KEYS) break;
      buckets.delete(key);
    }
  }

  return {
    /** Records a hit for `key`; false when the key is over the limit (the hit is then not counted). */
    take(key: string): boolean {
      const t = now();
      let b = buckets.get(key);
      if (!b) {
        if (buckets.size >= MAX_KEYS) prune(t);
        b = { hits: [] };
        buckets.set(key, b);
      }
      b.hits = b.hits.filter((h) => h > t - windowMs);
      if (b.hits.length >= limit) return false;
      b.hits.push(t);
      return true;
    },
  };
}

/**
 * The visitor's IP from the headers the host sets: X-Real-IP, then the first X-Forwarded-For entry. Vercel overwrites
 * both, so a visitor can't fake them. CF-Connecting-IP is not read: without Cloudflare's proxy in front, Vercel passes
 * on whatever the visitor sends, and a new made-up value each time would get past the rate limit. If that proxy is
 * ever put in front, these headers carry Cloudflare's IP and this needs another look. "unknown" when neither is
 * present (all such requests then share one bucket).
 */
export function clientIp(h: { get(name: string): string | null }): string {
  const ip =
    h.get("x-real-ip")?.trim() ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "";
  return ip.slice(0, 64) || "unknown";
}
