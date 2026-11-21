"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CaretDown } from "./icons";
import { setLang, useLang, type Lang } from "./language";

const OPTIONS: { value: Lang; label: string; native: string }[] = [
  { value: "hi", label: "Hindi", native: "हिन्दी" },
  { value: "en", label: "English", native: "English" },
];

function Check() {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m5 12 5 5 9-10" />
    </svg>
  );
}

/** Desktop utility-bar dropdown. Never translated by Google (translate="no"). */
export function LanguageSwitcher() {
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointer(e: PointerEvent) {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  useEffect(() => {
    if (open) items.current[active]?.focus();
  }, [open, active]);

  function close(refocus: boolean) {
    setOpen(false);
    if (refocus) btn.current?.focus();
  }

  function choose(v: Lang) {
    setOpen(false);
    if (v === lang) {
      btn.current?.focus();
      return;
    }
    setLang(v);
  }

  function onListKey(e: React.KeyboardEvent) {
    const n = OPTIONS.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % n);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + n) % n);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(n - 1);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close(true);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div
      ref={root}
      translate="no"
      className="notranslate relative hidden sm:block"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) close(true);
      }}
    >
      <button
        ref={btn}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`Language: ${lang === "en" ? "English" : "Hindi"}`}
        onClick={() => {
          setActive(lang === "en" ? 1 : 0);
          setOpen((o) => !o);
        }}
        className="inline-flex min-h-11 items-center gap-2 rounded px-1 hover:text-bz-brown active:scale-[0.97] motion-safe:transition-[scale,color] motion-safe:duration-150 motion-safe:ease-out-strong"
      >
        {lang === "en" ? "English" : "Hindi"}
        <CaretDown className={`motion-safe:transition-transform motion-safe:duration-150 ${open ? "rotate-180" : ""}`} />
      </button>
      <div
        inert={!open}
        className={`absolute right-0 top-full z-40 w-40 origin-top-right pt-1 motion-safe:transition-[opacity,scale] motion-safe:ease-out-strong ${
          open
            ? "scale-100 opacity-100 motion-safe:duration-150"
            : "pointer-events-none scale-[0.97] opacity-0 motion-safe:duration-100"
        }`}
      >
        <div
          id={listId}
          role="listbox"
          aria-label="Language"
          onKeyDown={onListKey}
          className="rounded-xl border border-bz-line bg-white p-1.5 shadow-lg shadow-bz-brown/10"
        >
          {OPTIONS.map((o, i) => (
            <button
              key={o.value}
              ref={(el) => {
                items.current[i] = el;
              }}
              type="button"
              role="option"
              aria-selected={lang === o.value}
              tabIndex={i === active ? 0 : -1}
              onClick={() => choose(o.value)}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-[15px] text-bz-brown hover:bg-bz-gold/20 focus-visible:bg-bz-gold/20 active:scale-[0.97] motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out-strong"
            >
              {o.native}
              {lang === o.value && <Check />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Compact two-button choice for the mobile menu. */
export function LanguageChoice() {
  const lang = useLang();
  return (
    <div translate="no" className="notranslate">
      <p className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-bz-muted">Language</p>
      <div role="group" aria-label="Language" className="flex gap-2 px-1 pb-1">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={lang === o.value}
            onClick={() => lang !== o.value && setLang(o.value)}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 text-[15px] active:scale-[0.97] motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out-strong ${
              lang === o.value
                ? "border-bz-saffron bg-bz-gold/20 text-bz-brown"
                : "border-bz-line text-bz-brown hover:bg-bz-gold/10"
            }`}
          >
            {o.native}
            {lang === o.value && <Check />}
          </button>
        ))}
      </div>
    </div>
  );
}
