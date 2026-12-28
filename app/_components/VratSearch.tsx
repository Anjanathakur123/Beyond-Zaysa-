"use client";

import { useId, useMemo, useState } from "react";
import { foldForSearch, matchesAll } from "@/lib/search";
import type { Lang } from "@/lib/english-path";
import { EMPTY_COPY, STATE_COPY } from "@/lib/state-copy";
import { VRAT_PAGE_COPY } from "@/lib/vrat-copy";
import { hindiLang } from "@/lib/text-lang";
import { RetryButton } from "./RetryButton";

/** `slug`, `deity` and `excerpt` are optional extra text that may match; only `title` is shown. */
export type VratSearchItem = { title: string; href: string; slug?: string; deity?: string; excerpt?: string };

const MAX_RESULTS = 8;

/**
 * Client-side search over every vrat katha passed in from the server (there is no site search page).
 * Ranked: title, then English slug ("ekadashi", "somvar"), then deity of the day ("हनुमान" → मंगलवार), then excerpt.
 */
export function VratSearch({
  items,
  failed = false,
  lang,
}: {
  items: VratSearchItem[];
  /** The entries could not be fetched: the input is disabled and a retry is offered. */
  failed?: boolean;
  lang: Lang;
}) {
  const uid = useId();
  const copy = VRAT_PAGE_COPY[lang].hub;
  const listId = `${uid}-list`;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const index = useMemo(
    () =>
      items.map((i) => [foldForSearch(i.title), foldForSearch(i.slug ?? ""), foldForSearch(i.deity ?? ""), foldForSearch(i.excerpt ?? "")]),
    [items],
  );

  const q = foldForSearch(query);
  const results = useMemo(() => {
    if (!q) return [];
    const ranked: { item: VratSearchItem; rank: number; pos: number }[] = [];
    index.forEach((fields, n) => {
      const rank = fields.findIndex((f) => matchesAll(f, q));
      if (rank >= 0) ranked.push({ item: items[n], rank, pos: rank === 0 ? fields[0].indexOf(q.split(" ")[0]) : 0 });
    });
    // Within title matches, ones that start with the query come first.
    ranked.sort((a, b) => a.rank - b.rank || a.pos - b.pos);
    return ranked.slice(0, MAX_RESULTS).map((r) => r.item);
  }, [q, index, items]);
  const expanded = open && q.length > 0;

  const go = (href: string) => window.location.assign(href);

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    } else if (e.key === "ArrowDown" && results.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % results.length);
    } else if (e.key === "ArrowUp" && results.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a <= 0 ? results.length - 1 : a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      // Enter with nothing highlighted opens the best match.
      const hit = results[active] ?? results[0];
      if (hit) go(hit.href);
    }
  }

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (results[0]) go((results[active] ?? results[0]).href);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      className="relative min-w-0 max-w-[420px] flex-[1_1_300px]"
    >
      <div className="flex h-[52px] items-center gap-2 rounded-xl border border-hz-rule-strong bg-white px-4 text-hz-ink focus-within:ring-2 focus-within:ring-bz-saffron">
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6B5645" strokeWidth="2" strokeLinecap="round" className="shrink-0">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <label htmlFor={`${uid}-input`} className="sr-only">
          {copy.searchLabel}
        </label>
        <input
          id={`${uid}-input`}
          type="text"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={expanded && active >= 0 ? `${uid}-opt-${active}` : undefined}
          autoComplete="off"
          disabled={failed}
          placeholder={copy.searchPlaceholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 border-0 bg-transparent font-hz-text text-base text-hz-ink outline-none placeholder:text-hz-caption disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>
      {failed && (
        <p role="alert" className="m-0 flex flex-wrap items-center gap-x-3 pt-1 text-[15px] text-[#A32A12]">
          {STATE_COPY[lang].errorTitle}
          <RetryButton lang={lang} compact />
        </p>
      )}
      {expanded && (
        <ul
          id={listId}
          role="listbox"
          aria-label={copy.searchResults}
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-full z-20 mt-2 origin-top overflow-hidden rounded-xl border border-hz-rule bg-white shadow-lg starting:scale-[0.97] starting:opacity-0 motion-safe:transition-[opacity,scale] motion-safe:duration-150 motion-safe:ease-out-strong"
        >
          {results.length === 0 ? (
            <li role="option" aria-selected="false" aria-disabled="true" className="flex min-h-11 items-center px-4 text-[15px] text-hz-caption">
              {EMPTY_COPY[lang].searchNoMatch}
            </li>
          ) : (
            results.map((r, i) => (
              <li key={r.href} role="option" id={`${uid}-opt-${i}`} aria-selected={i === active}>
                <a
                  href={r.href}
                  tabIndex={-1}
                  onMouseEnter={() => setActive(i)}
                  className={`flex min-h-11 items-center px-4 py-2 text-[16px] leading-snug text-hz-ink hover:bg-hz-band ${i === active ? "bg-hz-band" : ""}`}
                >
                  <span lang={hindiLang(r.title, lang)}>{r.title}</span>
                </a>
              </li>
            ))
          )}
        </ul>
      )}
    </form>
  );
}
