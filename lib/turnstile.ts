/**
 * Server-side check of a Cloudflare Turnstile token (the captcha on the contact and newsletter forms).
 * Pure apart from `fetch` and console: no secret means the check is skipped, so the forms still work without a captcha.
 */
import { FORM_GUARD_COPY } from "./state-copy.ts";

/** Name of the hidden input the Turnstile widget adds to the form. */
export const TURNSTILE_FIELD = "cf-turnstile-response";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
/** Cloudflare's documented maximum token length. */
const MAX_TOKEN_LENGTH = 2048;
const DEFAULT_TIMEOUT_MS = 5000;

type TurnstileFailure = "missing" | "rejected" | "unavailable";

type TurnstileResult = { ok: true; skipped: boolean } | { ok: false; reason: TurnstileFailure };

/** The `action` each form's widget is rendered with: Cloudflare puts it in the token, and the server checks it. */
export const TURNSTILE_ACTIONS = { contact: "contact", newsletter: "newsletter" } as const;

export type TurnstileAction = (typeof TURNSTILE_ACTIONS)[keyof typeof TURNSTILE_ACTIONS];

export type TurnstileOptions = {
  secret?: string;
  remoteIp?: string;
  /** A token minted for another action is refused. */
  expectedAction?: TurnstileAction;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
};

type SiteverifyResponse = { success?: boolean; action?: string; "error-codes"?: string[] };

let warnedNoSecret = false;

/**
 * Checks `token` with Cloudflare. Logs only status codes, error names and Cloudflare's error codes, never the
 * token or the secret.
 */
export async function verifyTurnstile(token: string, opts: TurnstileOptions): Promise<TurnstileResult> {
  const { secret, remoteIp, expectedAction, timeoutMs = DEFAULT_TIMEOUT_MS, fetchImpl = fetch } = opts;
  if (!secret) {
    if (!warnedNoSecret) {
      warnedNoSecret = true;
      console.warn("[beyond-zasya] Turnstile: TURNSTILE_SECRET_KEY not set, check skipped");
    }
    return { ok: true, skipped: true };
  }
  if (!token || token.length > MAX_TOKEN_LENGTH) return { ok: false, reason: "missing" };

  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp && remoteIp !== "unknown") body.set("remoteip", remoteIp);

  let data: SiteverifyResponse;
  try {
    const res = await fetchImpl(VERIFY_URL, { method: "POST", body, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) {
      console.error("Turnstile: siteverify responded", res.status);
      return { ok: false, reason: "unavailable" };
    }
    data = (await res.json()) as SiteverifyResponse;
  } catch (err) {
    console.error("Turnstile: siteverify request failed", err instanceof Error ? err.name : "unknown error");
    return { ok: false, reason: "unavailable" };
  }

  if (data.success !== true) {
    console.warn("Turnstile: token rejected", data["error-codes"]?.join(",") ?? "no error codes");
    return { ok: false, reason: "rejected" };
  }
  // Cloudflare's test keys answer without an action; a real token always carries one.
  if (expectedAction && data.action && data.action !== expectedAction) {
    console.warn("Turnstile: token was issued for another action");
    return { ok: false, reason: "rejected" };
  }
  return { ok: true, skipped: false };
}

/** The Hindi message for a failed check. */
export function turnstileMessage(reason: TurnstileFailure): string {
  return reason === "unavailable" ? FORM_GUARD_COPY.captchaUnavailable : FORM_GUARD_COPY.captchaFailed;
}
