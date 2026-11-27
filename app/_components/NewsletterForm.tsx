"use client";

import { useActionState, useEffect, useRef } from "react";
import { subscribeNewsletter, type NewsletterState } from "./newsletter-action";

const INITIAL: NewsletterState = { status: "idle" };

export function NewsletterForm() {
  const [state, formAction, pending] = useActionState(subscribeNewsletter, INITIAL);
  const statusRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.status === "sent") statusRef.current?.focus();
    if (state.status === "invalid") inputRef.current?.focus();
  }, [state]);

  if (state.status === "sent") {
    return (
      <div
        ref={statusRef}
        tabIndex={-1}
        role="status"
        className="min-w-0 max-w-[460px] flex-[1_1_320px] rounded-[4px] border border-[#C9B691] bg-white px-4 py-3.5 text-base leading-[1.5] text-hz-ink outline-none"
      >
        <span className="font-bold">सब्सक्राइब हो गया।</span>{" "}
        {state.confirm ? "पुष्टि के लिए अपना इनबॉक्स देखें।" : "हर हफ्ते नई कथाएँ आपके इनबॉक्स में आएँगी।"}
      </div>
    );
  }

  const invalid = state.status === "invalid";

  return (
    <form
      action={formAction}
      noValidate
      aria-label="न्यूज़लेटर"
      className="flex min-w-0 max-w-[460px] flex-[1_1_320px] flex-col gap-1.5"
    >
      <div className="flex flex-wrap gap-2">
        <label htmlFor="newsletter-email" className="sr-only">
          ईमेल
        </label>
        <input
          ref={inputRef}
          id="newsletter-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="अपना ईमेल लिखें"
          defaultValue={state.email}
          disabled={pending}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? "newsletter-msg" : state.status === "error" ? "newsletter-err" : undefined}
          className={`h-12 min-w-0 flex-[1_1_200px] rounded-[4px] border bg-white px-4 text-base text-hz-ink placeholder:text-hz-caption focus-visible:border-bz-brown disabled:bg-[#F3EBDB] disabled:text-hz-body ${
            invalid ? "border-[#A32A12]" : "border-[#C9B691]"
          }`}
        />
        <button
          type="submit"
          disabled={pending}
          className="h-12 shrink-0 rounded-[4px] bg-bz-saffron px-6 text-base font-bold text-hz-ink hover:bg-[#E09600] active:scale-[0.97] disabled:bg-[#E7D6B8] disabled:text-hz-body disabled:active:scale-100 motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out-strong"
        >
          {pending ? "भेजा जा रहा है" : "सब्सक्राइब करें"}
        </button>
      </div>
      {invalid && (
        <p id="newsletter-msg" className="m-0 text-[15px] font-semibold text-[#A32A12]">
          पूरा ईमेल पता लिखें, जैसे naam@example.com
        </p>
      )}
      {state.status === "error" && (
        <p id="newsletter-err" role="alert" className="m-0 text-[15px] font-semibold text-[#A32A12]">
          अभी सब्सक्राइब नहीं हो पाया। कृपया थोड़ी देर बाद कोशिश करें।
        </p>
      )}
    </form>
  );
}
