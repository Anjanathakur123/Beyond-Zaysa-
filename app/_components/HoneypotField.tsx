import type { Lang } from "@/lib/english-path";
import { HONEYPOT_FIELD } from "@/lib/form-guard";
import { FORM_GUARD_COPY } from "@/lib/state-copy";

/** Honeypot for the contact and newsletter forms: hidden from people and assistive tech, filled in by bots. */
export function HoneypotField({ lang }: { lang: Lang }) {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      {/* Name and label are deliberately unlike any real field so browser autofill skips it. */}
      <label>
        {FORM_GUARD_COPY[lang].honeypotLabel}
        <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" defaultValue="" />
      </label>
    </div>
  );
}
