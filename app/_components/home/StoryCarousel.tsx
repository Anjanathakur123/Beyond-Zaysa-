"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/english-path";
import { HOME_COPY } from "@/lib/home-copy";

/**
 * Horizontal snap rail with page dots underneath. A "page" is one rail-width of scroll; the dot for
 * the current page is a wider brown pill. Dots are real buttons (44px tall hit area) and jump to
 * their page; swiping or scrolling the rail updates them. Smooth scrolling only under motion-safe.
 */
export function StoryCarousel({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const { label, page: pageLabel } = HOME_COPY[lang].stories;
  const rail = useRef<HTMLUListElement>(null);
  const [pages, setPages] = useState(1);
  const [active, setActive] = useState(0);

  const measure = useCallback(() => {
    const el = rail.current;
    if (!el || el.clientWidth === 0) return;
    const count = Math.max(1, Math.ceil((el.scrollWidth - 4) / el.clientWidth));
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setPages(count);
    setActive(atEnd ? count - 1 : Math.round(el.scrollLeft / el.clientWidth));
  }, []);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  function goTo(page: number) {
    const el = rail.current;
    if (!el) return;
    el.scrollTo({ left: page * el.clientWidth });
  }

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} className="flex flex-col gap-2">
      <ul
        ref={rail}
        onScroll={measure}
        className="bz-hide-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth"
      >
        {children}
      </ul>
      {pages > 1 && (
        <div className="flex flex-wrap items-center justify-center">
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={pageLabel(i + 1, pages)}
              aria-current={i === active ? "true" : undefined}
              onClick={() => goTo(i)}
              className="group flex h-11 items-center justify-center px-[3px]"
            >
              <span
                className={`block h-2 rounded-full motion-safe:transition-[width,background-color] motion-safe:duration-200 motion-safe:ease-out-strong ${
                  i === active ? "w-5 bg-bz-brown" : "w-2 bg-[#E2D2B4] group-hover:bg-[#C9B691]"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
