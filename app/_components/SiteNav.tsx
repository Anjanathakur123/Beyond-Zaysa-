"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EXPLORE_LINKS, LINKS, NAV_LINKS } from "./links";
import { LanguageChoice } from "./LanguageSwitcher";
import { CaretDown, CloseIcon, MenuIcon } from "./icons";

const navLink =
  "inline-flex min-h-11 items-center rounded-md px-4 text-base text-white hover:text-bz-gold motion-safe:transition-colors";

const panelAnim =
  "motion-safe:transition-[opacity,scale] motion-safe:duration-150 motion-safe:ease-out-strong";

export function SiteNav() {
  const [exploreOpen, setExploreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const exploreRef = useRef<HTMLDivElement>(null);
  const exploreBtn = useRef<HTMLButtonElement>(null);
  const mobileBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (exploreOpen) {
        setExploreOpen(false);
        exploreBtn.current?.focus();
      }
      if (mobileOpen) {
        setMobileOpen(false);
        mobileBtn.current?.focus();
      }
    }
    function onPointer(e: PointerEvent) {
      if (exploreOpen && exploreRef.current && !exploreRef.current.contains(e.target as Node)) {
        setExploreOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [exploreOpen, mobileOpen]);

  return (
    <>
      {/* Desktop */}
      <nav aria-label="Primary" className="-my-1 hidden items-center gap-0 md:flex">
        <div
          ref={exploreRef}
          className="relative"
          onMouseEnter={() => setExploreOpen(true)}
          onMouseLeave={() => setExploreOpen(false)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setExploreOpen(false);
          }}
        >
          <div className="flex items-center">
            <Link href={LINKS.explore} className={`${navLink} !pr-0`}>
              Explore
            </Link>
            <button
              ref={exploreBtn}
              type="button"
              aria-label="Explore menu"
              aria-expanded={exploreOpen}
              aria-controls="explore-menu"
              onClick={() => setExploreOpen((o) => !o)}
              className={`${navLink} !pl-2`}
            >
              <CaretDown className={`motion-safe:transition-transform motion-safe:duration-150 ${exploreOpen ? "rotate-180" : ""}`} />
            </button>
          </div>
          <div
            id="explore-menu"
            inert={!exploreOpen}
            className={`absolute left-0 top-full z-40 w-52 origin-top-left pt-2 ${panelAnim} ${
              exploreOpen ? "scale-100 opacity-100" : "pointer-events-none scale-[0.97] opacity-0"
            }`}
          >
            <ul className="overflow-hidden rounded-xl border border-bz-line bg-white p-1.5 shadow-lg shadow-bz-brown/10">
              {EXPLORE_LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    className="block rounded-lg px-3 py-2.5 text-[15px] text-bz-brown hover:bg-bz-gold/20"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {NAV_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={navLink}>
            {l.label}
          </Link>
        ))}
      </nav>

      {/* Mobile */}
      <button
        ref={mobileBtn}
        type="button"
        aria-expanded={mobileOpen}
        aria-controls="mobile-menu"
        aria-label={mobileOpen ? "Close menu" : "Open menu"}
        onClick={() => setMobileOpen((o) => !o)}
        className="-mr-2 inline-flex size-11 items-center justify-center rounded-lg text-white active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong md:hidden"
      >
        {mobileOpen ? <CloseIcon /> : <MenuIcon />}
      </button>
      <div
        id="mobile-menu"
        inert={!mobileOpen}
        className={`absolute inset-x-0 top-full origin-top-right md:hidden ${panelAnim} ${
          mobileOpen ? "scale-100 opacity-100" : "pointer-events-none scale-[0.97] opacity-0"
        }`}
      >
        <nav
          aria-label="Mobile"
          className="mx-4 mt-2 rounded-xl border border-bz-line bg-white p-3 shadow-lg shadow-bz-brown/10 sm:mx-6"
        >
          <Link href={LINKS.explore} className="block rounded-lg px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-bz-muted hover:text-bz-brown">
            Explore
          </Link>
          <ul>
            {EXPLORE_LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="block rounded-lg px-3 py-2.5 text-bz-brown hover:bg-bz-gold/20">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <hr className="my-2 border-bz-line" />
          <ul>
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2.5 text-bz-brown hover:bg-bz-gold/20">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <hr className="my-2 border-bz-line sm:hidden" />
          <div className="sm:hidden">
            <LanguageChoice />
          </div>
        </nav>
      </div>
    </>
  );
}
