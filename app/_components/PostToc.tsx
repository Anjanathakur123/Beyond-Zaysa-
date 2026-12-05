"use client";

import { useEffect, useState } from "react";
import type { TocItem } from "@/lib/article";

/** Highlights the heading the reader is currently in (the last one scrolled past the top quarter). */
function useActiveId(ids: string[]) {
  const [active, setActive] = useState(ids[0] ?? "");
  useEffect(() => {
    if (ids.length === 0) return;
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    const onScroll = () => {
      const line = window.innerHeight * 0.25;
      let current = els[0]?.id ?? "";
      for (const el of els) {
        if (el.getBoundingClientRect().top <= line) current = el.id;
        else break;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [ids]);
  return active;
}

/** Desktop: sticky side list with a saffron marker on the current section. */
export function PostTocDesktop({ items }: { items: TocItem[] }) {
  const active = useActiveId(items.map((i) => i.id));
  if (items.length === 0) return null;
  return (
    <nav aria-label="इस लेख में" className="sticky top-6 flex flex-col border-l-2 border-hz-rule">
      <span className="pb-2 pl-4 text-[13px] font-bold tracking-[0.06em] text-hz-link">इस लेख में</span>
      {items.map((item) => {
        const on = item.id === active;
        return (
          <a
            key={item.id}
            href={`#${item.id}`}
            aria-current={on ? "location" : undefined}
            className={`-ml-0.5 border-l-2 py-[11px] pl-4 pr-2 text-[15px] leading-[1.45] no-underline motion-safe:transition-[border-color,color] motion-safe:duration-200 ${
              on ? "border-bz-saffron font-bold text-hz-ink" : "border-transparent text-hz-body hover:text-hz-link"
            }`}
          >
            {item.text}
          </a>
        );
      })}
    </nav>
  );
}

/** Mobile: collapsed "इस लेख में (N भाग)" panel at the top of the article. */
export function PostTocMobile({ items }: { items: TocItem[] }) {
  if (items.length === 0) return null;
  return (
    <details className="group rounded-2xl border border-hz-rule bg-white lg:hidden">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-base font-bold text-bz-brown [&::-webkit-details-marker]:hidden">
        इस लेख में ({items.length} भाग)
        <svg
          aria-hidden
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className="shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out-strong group-open:rotate-180"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <ol className="flex flex-col border-t border-hz-rule px-4 py-2">
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`} className="block py-2.5 text-[15px] leading-[1.45] text-hz-body no-underline hover:text-hz-link">
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </details>
  );
}
