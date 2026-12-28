/**
 * The checks the contact and newsletter server actions run, in order, after their own validation and before they
 * send anything: the per-IP rate limit, then the Turnstile captcha. Kept apart from lib/turnstile.ts so that stays pure.
 */
import { createRateLimiter, formText, type RateLimiter } from "./form-guard.ts";
import { TURNSTILE_FIELD, verifyTurnstile, type TurnstileAction, type TurnstileOptions } from "./turnstile.ts";

/** Why a submission is refused. A code, not a message: the form words it in the page's language (FORM_GUARD_COPY). */
export type FormRefusal = "rateLimited" | "captchaFailed" | "captchaUnavailable";

/** Per IP: 5 submissions per 10 minutes. Each form makes its own, so the two do not share a count. */
export function createSubmissionLimiter(): RateLimiter {
  return createRateLimiter(5, 10 * 60 * 1000);
}

/**
 * The reason when the submission must be refused (rate limited, or the captcha failed), null when it may go on. `verifyOptions` is for tests; the captcha secret comes from TURNSTILE_SECRET_KEY by default.
 */
export async function guardSubmission(
  limiter: RateLimiter,
  ip: string,
  formData: FormData,
  action: TurnstileAction,
  verifyOptions: Pick<TurnstileOptions, "secret" | "fetchImpl"> = { secret: process.env.TURNSTILE_SECRET_KEY },
): Promise<FormRefusal | null> {
  if (!limiter.take(ip)) {
    console.warn(`${action} form: rate limit reached for a client, submission refused`);
    return "rateLimited";
  }
  const captcha = await verifyTurnstile(formText(formData, TURNSTILE_FIELD), {
    ...verifyOptions,
    remoteIp: ip,
    expectedAction: action,
  });
  if (captcha.ok) return null;
  return captcha.reason === "unavailable" ? "captchaUnavailable" : "captchaFailed";
}
