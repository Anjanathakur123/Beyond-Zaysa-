"use client";

import { useCallback, useEffect, useRef, useState } from "react";

function Arrow({ dir }: { dir: "prev" | "next" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={16}
      height={16}
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={dir === "prev" ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} />
    </svg>
  );
}

/**
 * Horizontally scrolling rail with round prev/next buttons overlapping its edges.
 * Children are the <li> items. Scrolls one card per click; smooth scrolling
 * comes from the `motion-safe:scroll-smooth` class so reduced-motion users jump instead.
 */
export function RailCarousel({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  const rail = useRef<HTMLUListElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update]);

  /** Moves by one card: the distance between the first two items (card width + gap). */
  function step(dir: 1 | -1) {
    const el = rail.current;
    if (!el) return;
    const [a, b] = el.children as HTMLCollectionOf<HTMLElement>;
    const size = a && b ? b.offsetLeft - a.offsetLeft : a?.offsetWidth ?? el.clientWidth;
    el.scrollBy({ left: dir * size });
  }

  const btn =
    "absolute top-1/2 z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center text-bz-brown " +
    "active:scale-[0.97] motion-safe:transition-opacity motion-safe:duration-150 disabled:pointer-events-none disabled:opacity-0";
  const disc =
    "flex size-[34px] items-center justify-center rounded-full bg-white shadow-[0_1px_6px_rgba(0,0,0,0.3)]";

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} className="relative">
      <ul
        ref={rail}
        onScroll={update}
        className={`bz-hide-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth ${className}`}
      >
        {children}
      </ul>
      <button
        type="button"
        aria-label={`${label}: previous`}
        onClick={() => step(-1)}
        disabled={!canPrev}
        className={`${btn} left-1.5`}
      >
        <span className={disc}>
          <Arrow dir="prev" />
        </span>
      </button>
      <button
        type="button"
        aria-label={`${label}: next`}
        onClick={() => step(1)}
        disabled={!canNext}
        className={`${btn} right-1.5`}
      >
        <span className={disc}>
          <Arrow dir="next" />
        </span>
      </button>
    </div>
  );
}
