import type { FormRefusal } from "@/lib/submission-guard";

export type ContactField = "name" | "email" | "topic" | "message";

/**
 * What is wrong with a field. The server and the browser both answer with a code, and the form turns it into words in
 * the page's language (CONTACT_COPY), so no Hindi string travels from the server action.
 */
export type ContactErrorCode = "required" | "email" | "typo" | "topic";

export type ContactState = {
  /** `error`: the message could not be sent. */
  status: "idle" | "invalid" | "error" | "sent";
  /** Why the submission was refused before sending (rate limit or captcha); without it, an `error` means sending failed. */
  refusal?: FormRefusal;
  fieldErrors?: Partial<Record<ContactField, ContactErrorCode>>;
  /** The corrected address to suggest when the email has a code of `typo`. */
  typoFix?: string;
  values?: Partial<Record<ContactField, string>>;
};

export const MAX_NAME = 100;
export const MAX_MESSAGE = 5000;
