"use client";

import { setLang, useLang, type Lang } from "./language";

const OPTIONS: { value: Lang; native: string }[] = [
  { value: "hi", native: "हिंदी" },
  { value: "en", native: "English" },
];

/**
 * हिंदी | English segmented switch (Header and MobileMenu boards). The active language is filled brown.
 * Never translated by Google (translate="no"). `size="lg"` is the 44px mobile-menu version.
 */
export function LanguageToggle({ size = "sm" }: { size?: "sm" | "lg" }) {
  const lang = useLang();
  const h = size === "lg" ? "h-11 px-3.5 text-[15px]" : "h-9 px-3 text-sm";
  return (
    <div
      role="group"
      aria-label="भाषा"
      translate="no"
      className="notranslate flex shrink-0 items-center overflow-hidden rounded border border-[#c9b691]"
    >
      {OPTIONS.map((o) => {
        const active = lang === o.value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => !active && setLang(o.value)}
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

/** Compact switch for the mobile header bar: shows the language it switches to ("EN" / "हिं"). */
export function LanguageShortToggle() {
  const lang = useLang();
  const next: Lang = lang === "en" ? "hi" : "en";
  return (
    <button
      type="button"
      translate="no"
      aria-label={next === "en" ? "भाषा बदलें: English" : "भाषा बदलें: हिंदी"}
      onClick={() => setLang(next)}
      className="notranslate h-11 min-w-11 rounded border-0 bg-transparent px-2 font-hz-text text-sm font-bold text-hz-page"
    >
      {next === "en" ? "EN" : "हिं"}
    </button>
  );
}
