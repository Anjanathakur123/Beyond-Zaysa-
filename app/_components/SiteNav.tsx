"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { localHref, stripLangPrefix, type Lang } from "@/lib/english-path";
import { SITE_COPY } from "@/lib/site-copy";
import { HUBS, LINKS, MENU_LINKS, NAV_LINKS, STRIP_LINKS } from "./links";
import { LanguageShortToggle, LanguageToggle } from "./LanguageSwitcher";

/**
 * The current section: exact match, or a page inside it (/hindu-mythology/temples is in Mythology). Compared without
 * the language segment: a Hindi page's pathname is /hi/<path>/ on the server but /<path>/ in the browser.
 */
function isCurrent(pathname: string, href: string): boolean {
  // Links and paths end in "/" (trailingSlash), so compare without it.
  const strip = (p: string) => stripLangPrefix(p).replace(/\/+$/, "") || "/";
  const path = strip(pathname);
  const base = strip(href);
  if (base === "/") return path === "/";
  return path === base || path.startsWith(`${base}/`);
}

const current = (on: boolean) => (on ? ({ "aria-current": "page" } as const) : {});

/** Desktop main menu (Header board): eight top-level links, no dropdowns. */
export function DesktopNav({ lang }: { lang: Lang }) {
  const pathname = usePathname();
  const copy = SITE_COPY[lang];
  return (
    <nav aria-label={copy.header.mainMenu} className="flex items-center gap-1">
      {NAV_LINKS.map((l) => (
        <Link
          key={l.href}
          href={localHref(l.href, lang)}
          {...current(isCurrent(pathname, l.href))}
          className="whitespace-nowrap rounded p-3 text-base font-semibold text-hz-page decoration-bz-saffron decoration-2 underline-offset-[6px] hover:underline aria-[current=page]:underline"
        >
          {copy.nav[l.label]}
        </Link>
      ))}
    </nav>
  );
}

function SearchGlyph({ size, stroke }: { size: number; stroke: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

function Chevron({ up }: { up: boolean }) {
  return (
    <svg
      aria-hidden
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#4A301B"
      strokeWidth="2"
      strokeLinecap="round"
      className={`shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out-strong ${up ? "rotate-180" : ""}`}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

const iconBtn = "flex size-11 items-center justify-center rounded border-0 bg-transparent p-0";
const row = "flex min-h-[46px] items-center border-t border-hz-rule text-lg font-semibold text-hz-ink no-underline";

/**
 * Mobile header (M-Header board) and the full-screen menu (MobileMenu board). The menu is a modal <dialog>, so
 * focus stays inside it and Escape closes it. The search button opens the menu with the search field focused.
 */
export function MobileNav({ logo, lang }: { logo: React.ReactNode; lang: Lang }) {
  const pathname = usePathname();
  const copy = SITE_COPY[lang];
  const href = (path: string) => localHref(path, lang);
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  // The hub whose sub-sections are shown; opens on the hub of the current page.
  const [expanded, setExpanded] = useState<string | null>(null);

  const open = (from: HTMLButtonElement, focusSearch: boolean) => {
    opener.current = from;
    setExpanded(HUBS.find((h) => isCurrent(pathname, h.href))?.key ?? null);
    dialog.current?.showModal();
    document.documentElement.style.overflow = "hidden";
    (focusSearch ? search.current : closeBtn.current)?.focus();
  };
  const close = () => dialog.current?.close();
  const onClosed = () => {
    document.documentElement.style.overflow = "";
    opener.current?.focus();
  };

  return (
    <>
      <div className="bz-on-dark flex h-[60px] items-center justify-between gap-3 bg-bz-brown pl-4 pr-2">
        {logo}
        <div className="flex items-center">
          <LanguageShortToggle />
          <button type="button" aria-label={copy.header.search} onClick={(e) => open(e.currentTarget, true)} className={iconBtn}>
            <SearchGlyph size={22} stroke="#FFFDF8" />
          </button>
          <button
            type="button"
            aria-label={copy.header.openMenu}
            aria-haspopup="dialog"
            onClick={(e) => open(e.currentTarget, false)}
            className={iconBtn}
          >
            <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFDF8" strokeWidth="2" strokeLinecap="round">
              <path d="M4 7h16" />
              <path d="M4 12h16" />
              <path d="M4 17h16" />
            </svg>
          </button>
        </div>
      </div>

      <nav
        aria-label={copy.header.sections}
        className="bz-strip flex gap-1 overflow-x-auto whitespace-nowrap border-b-[3px] border-bz-saffron bg-hz-band px-2"
      >
        {STRIP_LINKS.map((l) => (
          <Link
            key={l.href}
            href={href(l.href)}
            {...current(isCurrent(pathname, l.href))}
            className="shrink-0 rounded px-2.5 py-3 text-[15px] font-semibold text-hz-ink decoration-bz-saffron decoration-2 underline-offset-[6px] aria-[current=page]:text-hz-link aria-[current=page]:underline"
          >
            {copy.nav[l.label]}
          </Link>
        ))}
      </nav>

      <dialog
        ref={dialog}
        aria-label={copy.header.menu}
        onClose={onClosed}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-hz-page p-0 font-hz-text text-hz-ink backdrop:bg-transparent open:flex open:flex-col motion-safe:open:animate-[bz-fade_180ms_cubic-bezier(0.23,1,0.32,1)]"
      >
        <div className="bz-on-dark flex h-[60px] shrink-0 items-center justify-between gap-3 bg-bz-brown pl-4 pr-2">
          {logo}
          <button ref={closeBtn} type="button" aria-label={copy.header.closeMenu} onClick={close} className={iconBtn}>
            <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFDF8" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12" />
              <path d="M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="flex min-h-0 flex-auto flex-col gap-3 overflow-y-auto px-4 py-3">
          <form
            role="search"
            action={href(LINKS.search)}
            method="get"
            className="flex h-12 shrink-0 items-center gap-2 rounded border border-[#c9b691] bg-white px-3.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-bz-brown"
          >
            <SearchGlyph size={18} stroke="#6B5645" />
            <label htmlFor="mm-search" className="sr-only">
              {copy.header.search}
            </label>
            <input
              ref={search}
              id="mm-search"
              type="search"
              name="q"
              autoComplete="off"
              placeholder={copy.header.searchPlaceholder}
              className="w-full min-w-0 border-0 bg-transparent text-base text-hz-ink outline-none placeholder:text-hz-caption"
            />
          </form>

          <nav aria-label={copy.header.mainMenu} className="flex flex-col">
            <Link href={href(LINKS.explore)} onClick={close} className={row}>
              {copy.nav.explore}
            </Link>
            {HUBS.map((hub) => {
              const isOpen = expanded === hub.key;
              const id = `mm-${hub.href.slice(1)}`;
              return (
                <div key={hub.href} className="flex flex-col">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={id}
                    onClick={() => setExpanded(isOpen ? null : hub.key)}
                    className={`${row} justify-between bg-transparent p-0 text-left font-[inherit] ${isOpen ? "font-bold text-bz-brown" : ""}`}
                  >
                    {copy.nav[hub.key]}
                    <Chevron up={isOpen} />
                  </button>
                  <div id={id} hidden={!isOpen} className="mb-1.5 flex-col border-l-[3px] border-bz-saffron pl-4 [&:not([hidden])]:flex">
                    <Link href={href(hub.href)} onClick={close} className="flex min-h-11 items-center text-base font-semibold text-hz-link">
                      {copy.hubAll[hub.key]}
                    </Link>
                    {hub.children.map((c) => (
                      <Link
                        key={c.href}
                        href={href(c.href)}
                        onClick={close}
                        {...current(isCurrent(pathname, c.href))}
                        className="flex min-h-11 items-center text-base text-hz-ink aria-[current=page]:font-semibold aria-[current=page]:text-hz-link"
                      >
                        {copy.subsections[c.key]}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
            {MENU_LINKS.map((l, i, all) => (
              <Link
                key={l.href}
                href={href(l.href)}
                onClick={close}
                {...current(isCurrent(pathname, l.href))}
                className={`${row} aria-[current=page]:text-hz-link ${i === all.length - 1 ? "border-b" : ""}`}
              >
                {copy.nav[l.label]}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center justify-between gap-3">
            <LanguageToggle size="lg" />
            <div className="flex gap-4 text-[15px]">
              <a href={LINKS.instagram} className="inline-flex min-h-11 items-center font-semibold text-hz-link">
                Instagram
              </a>
              <a href={LINKS.youtube} className="inline-flex min-h-11 items-center font-semibold text-hz-link">
                YouTube
              </a>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
