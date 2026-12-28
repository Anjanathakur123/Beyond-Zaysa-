"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LINKS } from "../../_components/links";
import { localHref, type Lang } from "@/lib/english-path";
import { emailTypoFix } from "@/lib/newsletter";
import { CONTACT_COPY, CONTACT_TOPICS } from "@/lib/page-copy";
import { NEWSLETTER_COPY } from "@/lib/state-copy";
import { sendContact } from "./actions";
import {
  EMAIL_RE,
  type ContactErrorCode,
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

export function ContactForm({ lang }: { lang: Lang }) {
  const copy = CONTACT_COPY[lang];
  const [state, action, pending] = useActionState(sendContact, INITIAL);
  const [clientErrors, setClientErrors] = useState<
    Partial<Record<ContactField, ContactErrorCode>>
  >({});
  const [clientTypoFix, setClientTypoFix] = useState<string | undefined>();
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  const codes = { ...state.fieldErrors, ...clientErrors };
  const typoFix = clientTypoFix ?? state.typoFix;
  const v = state.values ?? {};

  /** The words for what is wrong with a field. */
  function errorText(field: ContactField): string | undefined {
    const code = codes[field];
    if (!code) return undefined;
    if (code === "typo") return NEWSLETTER_COPY[lang].typo(typoFix ?? "");
    if (code === "required") return field === "name" ? copy.errors.name : copy.errors.message;
    return code === "email" ? copy.errors.email : copy.errors.topic;
  }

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
    const next: Partial<Record<ContactField, ContactErrorCode>> = {};
    if (!get("name")) next.name = "required";
    const typo = emailTypoFix(get("email"));
    if (!EMAIL_RE.test(get("email"))) next.email = "email";
    else if (typo) next.email = "typo";
    if (!get("message")) next.message = "required";
    setClientErrors(next);
    setClientTypoFix(typo ?? undefined);
    const first = ORDER.find((k) => next[k]);
    if (first) {
      e.preventDefault();
      (e.currentTarget.elements.namedItem(first) as HTMLElement).focus();
    }
  }

  const bad = (k: ContactField) => Boolean(codes[k]);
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
        <legend className="sr-only">{copy.form}</legend>

        {state.status === "error" && (
          <p role="alert" className={`m-0 ${ERR}`}>
            {copy.sendFailed}
          </p>
        )}

        {/* Honeypot: hidden from people and assistive tech. */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          {/* Name and label are deliberately unlike any real field so browser autofill skips it. */}
          <label>
            {copy.trap}
            <input type="text" name="hz_trap" tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" defaultValue="" />
          </label>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ct-name" className={LABEL}>{copy.nameLabel}</label>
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
          {bad("name") && <span id="err-name" className={ERR}>{errorText("name")}</span>}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ct-email" className={LABEL}>{copy.emailLabel}</label>
          <input
            id="ct-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder={copy.emailPlaceholder}
            defaultValue={v.email}
            aria-invalid={bad("email") || undefined}
            aria-describedby={desc("email", "hint-email")}
            className={`${FIELD} h-[52px] px-4 placeholder:text-hz-caption ${bad("email") ? BORDER_BAD : BORDER_OK}`}
          />
          {bad("email") && <span id="err-email" className={ERR}>{errorText("email")}</span>}
          <span id="hint-email" className="text-sm text-hz-caption">{copy.emailHint}</span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ct-topic" className={LABEL}>{copy.topicLabel}</label>
          <select
            id="ct-topic"
            name="topic"
            defaultValue={v.topic ?? CONTACT_TOPICS[0]}
            aria-invalid={bad("topic") || undefined}
            aria-describedby={desc("topic")}
            className={`${FIELD} h-[52px] px-3 ${bad("topic") ? BORDER_BAD : BORDER_OK}`}
          >
            {CONTACT_TOPICS.map((t) => (
              <option key={t} value={t}>{copy.topics[t]}</option>
            ))}
          </select>
          {bad("topic") && <span id="err-topic" className={ERR}>{errorText("topic")}</span>}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ct-msg" className={LABEL}>{copy.messageLabel}</label>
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
          {bad("message") && <span id="err-message" className={ERR}>{errorText("message")}</span>}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <button
            type="submit"
            className="h-[52px] rounded-[12px] bg-bz-saffron px-8 text-[17px] font-bold text-hz-ink hover:bg-[#E09600] active:scale-[0.97] disabled:bg-[#E7D6B8] disabled:text-hz-body disabled:active:scale-100 motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out-strong"
          >
            {pending ? copy.sending : copy.send}
          </button>
          <span className="text-sm leading-normal text-hz-caption">
            {copy.consentBefore}{" "}
            <Link href={localHref(LINKS.privacyPolicy, lang)} className="font-semibold text-hz-link underline-offset-4 hover:underline">
              {copy.consentLink}
            </Link>
            {copy.consentAfter}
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
          <span className="font-bold">{copy.sentTitle}</span> {copy.sentBody}
        </div>
      )}
    </div>
  );
}
