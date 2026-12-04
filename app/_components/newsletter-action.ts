"use server";

import { EMAIL_RE, emailTypoFix } from "@/lib/newsletter";

export type NewsletterState = {
  status: "idle" | "invalid" | "error" | "sent";
  /** true when Brevo sent a confirmation email (double opt-in). */
  confirm?: boolean;
  email?: string;
  /** Corrected address when the domain looks mistyped (status "invalid"). */
  suggestion?: string;
};

/**
 * Adds the email to a Brevo contact list.
 * Env (server-only): BREVO_API_KEY, BREVO_LIST_ID.
 * Optional double opt-in: BREVO_DOI_TEMPLATE_ID + BREVO_DOI_REDIRECT_URL — Brevo then emails a
 * confirmation link and only adds the contact to the list after they click it.
 */
export async function subscribeNewsletter(
  _prev: NewsletterState,
  formData: FormData,
): Promise<NewsletterState> {
  const raw = formData.get("email");
  const email = (typeof raw === "string" ? raw.trim() : "").slice(0, 254);
  if (!EMAIL_RE.test(email)) return { status: "invalid", email };
  const suggestion = emailTypoFix(email);
  if (suggestion) return { status: "invalid", email, suggestion };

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
      console.error("Newsletter: Brevo responded", res.status, await res.text());
      return { status: "error", email };
    }
  } catch (err) {
    console.error("Newsletter: request to Brevo failed", err);
    return { status: "error", email };
  }
  return { status: "sent", confirm: doi };
}
