"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import type { Lang } from "@/lib/english-path";
import { emailTypoFix, isValidEmail } from "@/lib/newsletter";
import { FORM_GUARD_COPY, NEWSLETTER_COPY } from "@/lib/state-copy";
import { TURNSTILE_ACTIONS } from "@/lib/turnstile";
import { HoneypotField } from "./HoneypotField";
import { subscribeNewsletter, type NewsletterState } from "./newsletter-action";
import { TurnstileWidget } from "./TurnstileWidget";

const INITIAL: NewsletterState = { status: "idle" };

/** A thrown server action (network drop, deploy skew) must read as "error", not leave the form stuck or crash the page. */
async function submit(prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
  const raw = formData.get("email");
  const email = (typeof raw === "string" ? raw.trim() : "").slice(0, 254);
  // Cheap precheck so an obviously bad address never costs a round trip; the server stays the authority.
  if (!isValidEmail(email)) return { status: "invalid", email };
  const suggestion = emailTypoFix(email);
  if (suggestion) return { status: "invalid", email, suggestion };
  try {
    return await subscribeNewsletter(prev, formData);
  } catch {
    return { status: "error", email };
  }
}

/**
 * `previewState` / `previewPending` exist only for the QA states page (/states-preview/): they start the form in a
 * given state without a server action. Normal pages pass neither, so nothing changes for them.
 */
export function NewsletterForm({ lang, previewState, previewPending = false }: { lang: Lang; previewState?: NewsletterState; previewPending?: boolean }) {
  const COPY = NEWSLETTER_COPY[lang];
  const [state, formAction, livePending] = useActionState(submit, previewState ?? INITIAL);
  const pending = livePending || previewPending;
  const uid = useId();
  const inputId = `${uid}-email`;
  const msgId = `${uid}-msg`;
  const errId = `${uid}-err`;
  const statusRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (previewState) return; // a static preview must not steal focus or scroll the page
    if (state.status === "sent") statusRef.current?.focus();
    if (state.status === "invalid") inputRef.current?.focus();
  }, [state, previewState]);

  if (state.status === "sent") {
    return (
      <div
        ref={statusRef}
        tabIndex={-1}
        role="status"
        className="min-w-0 max-w-[460px] flex-[1_1_320px] rounded-[4px] border border-[#C9B691] bg-white px-4 py-3.5 text-base leading-[1.5] text-hz-ink outline-none"
      >
        <span className="font-bold">{COPY.sentTitle}</span> {state.confirm ? COPY.sentConfirm : COPY.sentWeekly}
      </div>
    );
  }

  const invalid = state.status === "invalid";

  return (
    <form
      action={formAction}
      noValidate
      aria-label={COPY.formLabel}
      aria-busy={pending}
      className="flex min-w-0 max-w-[460px] flex-[1_1_320px] flex-col gap-1.5"
    >
      <div className="flex flex-wrap gap-2">
        <label htmlFor={inputId} className="sr-only">
          {COPY.label}
        </label>
        <input
          ref={inputRef}
          id={inputId}
          name="email"
          type="email"
          autoComplete="email"
          placeholder={COPY.placeholder}
          defaultValue={state.email}
          disabled={pending}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? msgId : state.status === "error" ? errId : undefined}
          className={`h-12 min-w-0 flex-[1_1_200px] rounded-[4px] border bg-white px-4 text-base text-hz-ink placeholder:text-hz-caption focus-visible:border-bz-brown disabled:bg-[#F3EBDB] disabled:text-hz-body ${
            invalid ? "border-[#A32A12]" : "border-[#C9B691]"
          }`}
        />
        <button
          type="submit"
          disabled={pending}
          className="h-12 shrink-0 rounded-[4px] bg-bz-saffron px-6 text-base font-bold text-hz-ink hover:bg-[#E09600] active:scale-[0.97] disabled:bg-[#E7D6B8] disabled:text-hz-body disabled:active:scale-100 motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out-strong"
        >
          {pending ? COPY.sending : COPY.submit}
        </button>
      </div>
      {invalid && (
        <p id={msgId} className="m-0 text-[15px] font-semibold text-[#A32A12]">
          {state.suggestion ? COPY.typo(state.suggestion) : state.unknownDomain ? COPY.unknownDomain : COPY.invalid}
        </p>
      )}
      {state.status === "error" && (
        <p id={errId} role="alert" className="m-0 text-[15px] font-semibold text-[#A32A12]">
          {state.refusal ? FORM_GUARD_COPY[lang][state.refusal] : COPY.error}
        </p>
      )}
      {/* The QA states page (previewState) must never load Cloudflare's script. */}
      {!previewState && <TurnstileWidget action={TURNSTILE_ACTIONS.newsletter} resetKey={state} lang={lang} />}
      <HoneypotField lang={lang} />
    </form>
  );
}
