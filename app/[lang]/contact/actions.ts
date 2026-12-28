"use server";

import { headers } from "next/headers";
import nodemailer from "nodemailer";
import { cleanHeaderText, clientIp, formText, isHoneypotFilled } from "@/lib/form-guard";
import { emailTypoFix, isValidEmail } from "@/lib/newsletter";
import { CONTACT_COPY, CONTACT_TOPICS } from "@/lib/page-copy";
import { createSubmissionLimiter, guardSubmission } from "@/lib/submission-guard";
import { TURNSTILE_ACTIONS } from "@/lib/turnstile";
import {
  MAX_MESSAGE,
  MAX_NAME,
  type ContactField,
  type ContactState,
} from "./topics";

const limiter = createSubmissionLimiter(TURNSTILE_ACTIONS.contact);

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
    // The name goes into the email subject: no CR/LF (header injection). The topic is checked against a fixed list.
    name: cleanHeaderText(formText(formData, "name")).slice(0, MAX_NAME),
    email: formText(formData, "email").slice(0, 254),
    topic: formText(formData, "topic"),
    message: formText(formData, "message").slice(0, MAX_MESSAGE),
  };

  const fieldErrors: ContactState["fieldErrors"] = {};
  if (!values.name) fieldErrors.name = "required";
  const typoFix = emailTypoFix(values.email);
  if (!isValidEmail(values.email)) fieldErrors.email = "email";
  else if (typoFix) fieldErrors.email = "typo";
  const topic = CONTACT_TOPICS.find((t) => t === values.topic);
  if (!topic) fieldErrors.topic = "topic";
  if (!values.message) fieldErrors.message = "required";
  if (!topic || Object.keys(fieldErrors).length > 0)
    return { status: "invalid", fieldErrors, typoFix: typoFix ?? undefined, values };

  // Rate limit, then the Turnstile captcha (skipped when TURNSTILE_SECRET_KEY is not set).
  const refusal = await guardSubmission(limiter, clientIp(await headers()), formData, TURNSTILE_ACTIONS.contact);
  if (refusal) return { status: "error", refusal, values };

  // Delivered by email over SMTP (Nodemailer). The inbox is CONTACT_TO_EMAIL,
  // so changing the recipient is an env change, not a code change.
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, CONTACT_TO_EMAIL } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !CONTACT_TO_EMAIL) {
    console.error("Contact form: SMTP_HOST, SMTP_USER, SMTP_PASS or CONTACT_TO_EMAIL is not set");
    return { status: "error", values };
  }

  const port = Number(SMTP_PORT) || 465;
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000,
  });

  // The mail goes to the Hindi-speaking team, so it is written in Hindi whatever language the form was in.
  const topicLabel = CONTACT_COPY.hi.topics[topic];
  try {
    await transporter.sendMail({
      from: process.env.CONTACT_FROM_EMAIL || `BeyondZasya <${SMTP_USER}>`,
      to: CONTACT_TO_EMAIL,
      replyTo: values.email,
      subject: cleanHeaderText(`संपर्क फ़ॉर्म: ${topicLabel} — ${values.name}`),
      text: [
        `नाम: ${values.name}`,
        `ईमेल: ${values.email}`,
        `विषय: ${topicLabel}`,
        "",
        values.message,
      ].join("\n"),
    });
  } catch (err) {
    // Only the error code: the full error can carry addresses and the SMTP conversation.
    const code = err && typeof err === "object" && "code" in err ? String(err.code) : "unknown";
    console.error("Contact form: SMTP send failed", code);
    return { status: "error", values };
  }
  return { status: "sent" };
}
