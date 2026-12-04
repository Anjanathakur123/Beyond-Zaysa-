"use server";

import nodemailer from "nodemailer";
import { emailTypoError, emailTypoFix } from "@/lib/newsletter";
import {
  EMAIL_ERROR,
  EMAIL_RE,
  MAX_MESSAGE,
  MAX_NAME,
  TOPICS,
  type ContactField,
  type ContactState,
} from "./topics";

const SEND_ERROR = "संदेश अभी नहीं भेजा जा सका। कृपया बाद में कोशिश करें।";

function text(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

export async function sendContact(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  // Honeypot: bots fill hidden fields. Pretend success without sending anything.
  if (text(formData, "hz_trap")) {
    console.warn("Contact form: honeypot filled, message dropped");
    return { status: "sent" };
  }

  const values: Record<ContactField, string> = {
    name: text(formData, "name").slice(0, MAX_NAME),
    email: text(formData, "email").slice(0, 254),
    topic: text(formData, "topic"),
    message: text(formData, "message").slice(0, MAX_MESSAGE),
  };

  const fieldErrors: ContactState["fieldErrors"] = {};
  if (!values.name) fieldErrors.name = "अपना नाम लिखें";
  const typo = emailTypoFix(values.email);
  if (!EMAIL_RE.test(values.email)) fieldErrors.email = EMAIL_ERROR;
  else if (typo) fieldErrors.email = emailTypoError(typo);
  if (!(TOPICS as readonly string[]).includes(values.topic))
    fieldErrors.topic = "एक विषय चुनें";
  if (!values.message) fieldErrors.message = "अपना संदेश लिखें";
  if (Object.keys(fieldErrors).length > 0)
    return { status: "invalid", fieldErrors, values };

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
      subject: `संपर्क फ़ॉर्म: ${values.topic} — ${values.name}`,
      text: [
        `नाम: ${values.name}`,
        `ईमेल: ${values.email}`,
        `विषय: ${values.topic}`,
        "",
        values.message,
      ].join("\n"),
    });
  } catch (err) {
    console.error("Contact form: SMTP send failed", err);
    return { status: "error", message: SEND_ERROR, values };
  }
  return { status: "sent" };
}
