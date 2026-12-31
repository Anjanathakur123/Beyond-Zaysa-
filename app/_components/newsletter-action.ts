"use server";

import { headers } from "next/headers";
import { domainAcceptsMail } from "@/lib/email-domain";
import { clientIp, formText, isHoneypotFilled } from "@/lib/form-guard";
import { emailTypoFix, isValidEmail } from "@/lib/newsletter";
import { createSubmissionLimiter, guardSubmission, type FormRefusal } from "@/lib/submission-guard";
import { TURNSTILE_ACTIONS } from "@/lib/turnstile";

export type NewsletterState = {
  status: "idle" | "invalid" | "error" | "sent";
  /** true when Brevo sent a confirmation email (double opt-in). */
  confirm?: boolean;
  email?: string;
  /** Corrected address when the domain looks mistyped (status "invalid"). */
  suggestion?: string;
  /** true when the address is well formed but its domain takes no mail (status "invalid"). */
  unknownDomain?: boolean;
  /** Why a sign-up was refused before it was sent (rate limit or captcha); the form shows its generic error without it. */
  refusal?: FormRefusal;
};

const limiter = createSubmissionLimiter(TURNSTILE_ACTIONS.newsletter);

/**
 * Adds the email to a Brevo contact list.
 * Env (server-only): BREVO_API_KEY, BREVO_LIST_ID.
 * Optional double opt-in: BREVO_DOI_TEMPLATE_ID + BREVO_DOI_REDIRECT_URL — Brevo then emails a
 * confirmation link and only adds the contact to the list after they click it.
 * Logs never include the address or Brevo's response body, only the status code.
 */
export async function subscribeNewsletter(
  _prev: NewsletterState,
  formData: FormData,
): Promise<NewsletterState> {
  // Honeypot: bots fill hidden fields. Pretend success without subscribing anyone.
  if (isHoneypotFilled(formData)) {
    console.warn("Newsletter: honeypot filled, sign-up dropped");
    return { status: "sent" };
  }

  const email = formText(formData, "email").slice(0, 254);
  if (!isValidEmail(email)) return { status: "invalid", email };
  const suggestion = emailTypoFix(email);
  if (suggestion) return { status: "invalid", email, suggestion };

  // Rate limit, then the Turnstile captcha (skipped when TURNSTILE_SECRET_KEY is not set).
  const refusal = await guardSubmission(limiter, clientIp(await headers()), formData, TURNSTILE_ACTIONS.newsletter);
  if (refusal) return { status: "error", email, refusal };

  // Brevo accepts any well-formed address, so a made-up domain is refused here. After the guard, so bots can't use it
  // to make the server do DNS lookups.
  if (!(await domainAcceptsMail(email))) return { status: "invalid", email, unknownDomain: true };

  const { BREVO_API_KEY, BREVO_LIST_ID, BREVO_DOI_TEMPLATE_ID, BREVO_DOI_REDIRECT_URL } = process.env;
  const listId = Number(BREVO_LIST_ID);
  if (!BREVO_API_KEY || !listId) {
    console.error("Newsletter: BREVO_API_KEY or BREVO_LIST_ID is not set");
    return { status: "error", email };
  }

  const doi = Boolean(BREVO_DOI_TEMPLATE_ID && BREVO_DOI_REDIRECT_URL);
  const url = doi
    ? "https://api.brevo.com/v3/contacts/doubleOptinConfirmation"
    : "https://api.brevo.com/v3/contacts";
  const body = doi
    ? {
        email,
        includeListIds: [listId],
        templateId: Number(BREVO_DOI_TEMPLATE_ID),
        redirectionUrl: BREVO_DOI_REDIRECT_URL,
      }
    : { email, listIds: [listId], updateEnabled: true };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "api-key": BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      await res.body?.cancel(); // release the connection without reading the body
      console.error("Newsletter: Brevo responded", res.status);
      return { status: "error", email };
    }
  } catch (err) {
    // The error name only (e.g. TimeoutError): a message could carry the request.
    console.error("Newsletter: request to Brevo failed", err instanceof Error ? err.name : "unknown error");
    return { status: "error", email };
  }
  return { status: "sent", confirm: doi };
}
