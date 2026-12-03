"use client";

import { useEffect, useRef, useState } from "react";

const TONES = {
  band: "to-hz-band",
  page: "to-hz-page",
} as const;

/**
 * Wraps a horizontally scrolling row (the first descendant with `overflow-x-auto`) and paints a soft
 * fade over its right edge while more content is hidden, so a pill/tab row reads as scrollable on
 * touch screens. The fade disappears once the row is scrolled to the end. It is decorative
 * (aria-hidden, pointer-events-none), so touch scrolling and keyboard focus are untouched.
 * `tone` must match the background behind the row.
 */
export function ScrollFade({ children, tone = "band", className = "" }: { children: React.ReactNode; tone?: keyof typeof TONES; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    const scroller = box.current?.querySelector<HTMLElement>(".overflow-x-auto");
    if (!scroller) return;
    const update = () => setMore(scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 4);
    update();
    scroller.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(scroller);
    return () => {
      scroller.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={box} className={`relative ${className}`}>
      {children}
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-y-0 right-0 w-12 bg-linear-to-r from-transparent ${TONES[tone]} motion-safe:transition-opacity motion-safe:duration-200 ${more ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
