"use client";

import type { Lang } from "@/lib/english-path";
import { SITE_COPY } from "@/lib/site-copy";
import { switchLang, usePageLang } from "./language";

const OPTIONS: { value: Lang; native: string }[] = [
  { value: "hi", native: "हिंदी" },
  { value: "en", native: "English" },
];

/**
 * हिंदी | English segmented switch (Header and MobileMenu boards). The active language is filled brown.
 * English opens the page's own /en/ twin when it declares one, or Google Translate's copy (translate.goog) otherwise.
 * Never translated by Google (translate="no"); each name carries its own lang. `size="lg"` is the 44px mobile-menu version.
 */
export function LanguageToggle({ size = "sm" }: { size?: "sm" | "lg" }) {
  const lang = usePageLang();
  const h = size === "lg" ? "h-11 px-3.5 text-[15px]" : "h-9 px-3 text-sm";
  return (
    <div
      role="group"
      aria-label={SITE_COPY[lang].language.group}
      translate="no"
      className="notranslate flex shrink-0 items-center overflow-hidden rounded border border-[#c9b691]"
    >
      {OPTIONS.map((o) => {
        const active = lang === o.value;
        return (
          <button
            key={o.value}
            type="button"
            lang={o.value}
            aria-pressed={active}
            onClick={() => !active && switchLang(o.value)}
            className={`${h} border-0 font-hz-text motion-safe:transition-colors motion-safe:duration-150 ${
              active ? "bg-bz-brown font-bold text-hz-page" : "bg-white font-semibold text-bz-brown hover:bg-hz-band"
            }`}
          >
            {o.native}
          </button>
        );
      })}
    </div>
  );
}

/** Compact switch for the mobile header bar: shows the language it switches to ("EN" / "हिं"). Its aria-label starts with that text, so voice control finds it. */
export function LanguageShortToggle() {
  const lang = usePageLang();
  const next: Lang = lang === "en" ? "hi" : "en";
  return (
    <button
      type="button"
      translate="no"
      aria-label={next === "en" ? SITE_COPY[lang].language.switchToEnglish : SITE_COPY[lang].language.switchToHindi}
      onClick={() => switchLang(next)}
      className="notranslate h-11 min-w-11 rounded border-0 bg-transparent px-2 font-hz-text text-sm font-bold text-hz-page"
    >
      <span lang={next}>{next === "en" ? "EN" : "हिं"}</span>
    </button>
  );
}
