"use server";

import { headers } from "next/headers";
import nodemailer from "nodemailer";
import { cleanHeaderText, clientIp, formText, isHoneypotFilled } from "@/lib/form-guard";
import { emailTypoError, emailTypoFix, isValidEmail } from "@/lib/newsletter";
import { createSubmissionLimiter, guardSubmission } from "@/lib/submission-guard";
import { TURNSTILE_ACTIONS } from "@/lib/turnstile";
import {
  EMAIL_ERROR,
  MAX_MESSAGE,
  MAX_NAME,
  TOPICS,
  type ContactField,
  type ContactState,
} from "./topics";

const SEND_ERROR = "संदेश अभी नहीं भेजा जा सका। कृपया बाद में कोशिश करें।";

const limiter = createSubmissionLimiter();

export async function sendContact(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  // Honeypot: bots fill hidden fields. Pretend success without sending anything.
  if (isHoneypotFilled(formData)) {
    console.warn("Contact form: honeypot filled, message dropped");
    return { status: "sent" };
  }

  const values: Record<ContactField, string> = {
    // name and topic go into the email subject: no CR/LF (header injection)
    name: cleanHeaderText(formText(formData, "name")).slice(0, MAX_NAME),
    email: formText(formData, "email").slice(0, 254),
    topic: cleanHeaderText(formText(formData, "topic")),
    message: formText(formData, "message").slice(0, MAX_MESSAGE),
  };

  const fieldErrors: ContactState["fieldErrors"] = {};
  if (!values.name) fieldErrors.name = "अपना नाम लिखें";
  const typo = emailTypoFix(values.email);
  if (!isValidEmail(values.email)) fieldErrors.email = EMAIL_ERROR;
  else if (typo) fieldErrors.email = emailTypoError(typo);
  if (!(TOPICS as readonly string[]).includes(values.topic))
    fieldErrors.topic = "एक विषय चुनें";
  if (!values.message) fieldErrors.message = "अपना संदेश लिखें";
  if (Object.keys(fieldErrors).length > 0)
    return { status: "invalid", fieldErrors, values };

  // Rate limit, then the Turnstile captcha (skipped when TURNSTILE_SECRET_KEY is not set).
  const refusal = await guardSubmission(limiter, clientIp(await headers()), formData, TURNSTILE_ACTIONS.contact);
  if (refusal) return { status: "error", message: refusal, values };

  // Delivered by email over SMTP (Nodemailer). The inbox is CONTACT_TO_EMAIL,
  // so changing the recipient is an env change, not a code change.
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, CONTACT_TO_EMAIL } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !CONTACT_TO_EMAIL) {
    console.error("Contact form: SMTP_HOST, SMTP_USER, SMTP_PASS or CONTACT_TO_EMAIL is not set");
    return { status: "error", message: SEND_ERROR, values };
  }

  const port = Number(SMTP_PORT) || 465;
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000,
  });

  try {
    await transporter.sendMail({
      from: process.env.CONTACT_FROM_EMAIL || `BeyondZasya <${SMTP_USER}>`,
      to: CONTACT_TO_EMAIL,
      replyTo: values.email,
      subject: cleanHeaderText(`संपर्क फ़ॉर्म: ${values.topic} — ${values.name}`),
      text: [
        `नाम: ${values.name}`,
        `ईमेल: ${values.email}`,
        `विषय: ${values.topic}`,
        "",
        values.message,
      ].join("\n"),
    });
  } catch (err) {
    // Only the error code: the full error can carry addresses and the SMTP conversation.
    const code = err && typeof err === "object" && "code" in err ? String(err.code) : "unknown";
    console.error("Contact form: SMTP send failed", code);
    return { status: "error", message: SEND_ERROR, values };
  }
  return { status: "sent" };
}
