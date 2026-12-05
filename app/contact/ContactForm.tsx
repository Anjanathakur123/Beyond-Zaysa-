"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LINKS } from "../_components/links";
import { emailTypoError, emailTypoFix } from "@/lib/newsletter";
import { sendContact } from "./actions";
import {
  EMAIL_ERROR,
  EMAIL_RE,
  TOPICS,
  type ContactField,
  type ContactState,
} from "./topics";

const INITIAL: ContactState = { status: "idle" };

const FIELD =
  "box-border w-full rounded-[12px] border bg-white text-[17px] text-hz-ink disabled:bg-[#F3EBDB] disabled:text-hz-body motion-safe:transition-colors motion-safe:duration-150";
const BORDER_OK = "border-[#C9B691] focus-visible:border-bz-brown";
const BORDER_BAD = "border-[#A32A12]";
const LABEL = "text-base font-bold";
const ERR = "text-[15px] font-semibold text-[#A32A12]";
const ORDER: ContactField[] = ["name", "email", "topic", "message"];

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContact, INITIAL);
  const [clientErrors, setClientErrors] = useState<
    Partial<Record<ContactField, string>>
  >({});
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  const errors = { ...state.fieldErrors, ...clientErrors };
  const v = state.values ?? {};

  useEffect(() => {
    if (state.status === "sent") doneRef.current?.focus();
    if (state.status === "invalid") {
      const first = ORDER.find((k) => state.fieldErrors?.[k]);
      const el = first ? formRef.current?.elements.namedItem(first) : null;
      if (el instanceof HTMLElement) el.focus();
    }
  }, [state]);

  function validate(e: React.FormEvent<HTMLFormElement>) {
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "").trim();
    const next: Partial<Record<ContactField, string>> = {};
    if (!get("name")) next.name = "अपना नाम लिखें";
    const typo = emailTypoFix(get("email"));
    if (!EMAIL_RE.test(get("email"))) next.email = EMAIL_ERROR;
    else if (typo) next.email = emailTypoError(typo);
    if (!get("message")) next.message = "अपना संदेश लिखें";
    setClientErrors(next);
    const first = ORDER.find((k) => next[k]);
    if (first) {
      e.preventDefault();
      (e.currentTarget.elements.namedItem(first) as HTMLElement).focus();
    }
  }

  const bad = (k: ContactField) => Boolean(errors[k]);
  const desc = (k: ContactField, extra?: string) =>
    [bad(k) ? `err-${k}` : null, extra].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <form
        ref={formRef}
        action={action}
        noValidate
        onSubmit={validate}
        className="flex min-w-0 flex-col gap-5"
      >
      <fieldset disabled={pending} className="m-0 flex min-w-0 flex-col gap-5 border-0 p-0">
        <legend className="sr-only">संपर्क फ़ॉर्म</legend>

        {state.status === "error" && (
          <p role="alert" className={`m-0 ${ERR}`}>
            {state.message}
          </p>
        )}

        {/* Honeypot: hidden from people and assistive tech. */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          {/* Name and label are deliberately unlike any real field so browser autofill skips it. */}
          <label>
            इसे खाली छोड़ें
            <input type="text" name="hz_trap" tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" defaultValue="" />
          </label>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ct-name" className={LABEL}>नाम</label>
          <input
            id="ct-name"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={100}
            defaultValue={v.name}
            aria-invalid={bad("name") || undefined}
            aria-describedby={desc("name")}
            className={`${FIELD} h-[52px] px-4 ${bad("name") ? BORDER_BAD : BORDER_OK}`}
          />
          {errors.name && <span id="err-name" className={ERR}>{errors.name}</span>}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ct-email" className={LABEL}>ईमेल</label>
          <input
            id="ct-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="naam@example.com"
            defaultValue={v.email}
            aria-invalid={bad("email") || undefined}
            aria-describedby={desc("email", "hint-email")}
            className={`${FIELD} h-[52px] px-4 placeholder:text-hz-caption ${bad("email") ? BORDER_BAD : BORDER_OK}`}
          />
          {errors.email && <span id="err-email" className={ERR}>{errors.email}</span>}
          <span id="hint-email" className="text-sm text-hz-caption">जवाब इसी पते पर आएगा।</span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ct-topic" className={LABEL}>विषय</label>
          <select
            id="ct-topic"
            name="topic"
            defaultValue={v.topic ?? TOPICS[0]}
            aria-invalid={bad("topic") || undefined}
            aria-describedby={desc("topic")}
            className={`${FIELD} h-[52px] px-3 ${bad("topic") ? BORDER_BAD : BORDER_OK}`}
          >
            {TOPICS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          {errors.topic && <span id="err-topic" className={ERR}>{errors.topic}</span>}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ct-msg" className={LABEL}>संदेश</label>
          <textarea
            id="ct-msg"
            name="message"
            rows={6}
            maxLength={5000}
            defaultValue={v.message}
            aria-invalid={bad("message") || undefined}
            aria-describedby={desc("message")}
            className={`${FIELD} resize-y px-4 py-3 leading-[1.6] ${bad("message") ? BORDER_BAD : BORDER_OK}`}
          />
          {errors.message && <span id="err-message" className={ERR}>{errors.message}</span>}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <button
            type="submit"
            className="h-[52px] rounded-[12px] bg-bz-saffron px-8 text-[17px] font-bold text-hz-ink hover:bg-[#E09600] active:scale-[0.97] disabled:bg-[#E7D6B8] disabled:text-hz-body disabled:active:scale-100 motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out-strong"
          >
            {pending ? "भेजा जा रहा है" : "संदेश भेजें"}
          </button>
          <span className="text-sm leading-normal text-hz-caption">
            भेजने पर आप हमारी{" "}
            <Link href={LINKS.privacyPolicy} className="font-semibold text-hz-link underline-offset-4 hover:underline">
              Privacy Policy
            </Link>{" "}
            से सहमत होते हैं।
          </span>
        </div>
      </fieldset>
      </form>

      {/* Sent: the form stays (React resets it after a successful action); the confirmation shows below it. */}
      {state.status === "sent" && !pending && (
        <div
          ref={doneRef}
          tabIndex={-1}
          role="status"
          className="rounded-[12px] border border-[#C9B691] bg-white px-4 py-3.5 text-base leading-[1.5] outline-none motion-safe:animate-[contact-in_200ms_var(--ease-out-strong)]"
        >
          <span className="font-bold">संदेश भेज दिया गया।</span> हम जल्द ही आपके
          ईमेल पर जवाब देंगे।
        </div>
      )}
    </div>
  );
}
