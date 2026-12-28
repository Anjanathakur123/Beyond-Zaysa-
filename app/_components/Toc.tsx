"use client";

import { useEffect, useState } from "react";
import { ARTICLE_COPY } from "@/lib/article-copy";
import type { Lang } from "@/lib/english-path";

type Item = { id: string; title: string };

const LINK =
  "block px-4 py-[11px] text-[15px] leading-[1.45] text-hz-body no-underline hover:text-hz-ink";
const ACTIVE = "-ml-[2px] border-l-2 border-bz-saffron font-bold text-hz-ink";

/** Desktop table of contents with scroll-spy (the caller makes it sticky). */
export function TocDesktop({ items }: { items: Item[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    const visible = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        // First visible section in document order wins.
        const first = items.find((i) => visible.has(i.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-10% 0px -70% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);

  return (
    <ul className="m-0 flex list-none flex-col border-l-2 border-hz-rule p-0">
      {items.map((i) => (
        <li key={i.id}>
          <a
            href={`#${i.id}`}
            aria-current={active === i.id ? "location" : undefined}
            onClick={() => setActive(i.id)}
            className={`${LINK} motion-safe:transition-[color,border-color] motion-safe:duration-150 ${
              active === i.id ? ACTIVE : "border-l-2 border-transparent -ml-[2px]"
            }`}
          >
            {i.title}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Mobile collapsible TOC; closes after picking a section. */
export function TocMobile({
  items,
  label,
  lang = "hi",
}: {
  items: Item[];
  label: string;
  lang?: Lang;
}) {
  return (
    <details className="group rounded-2xl border border-hz-rule bg-white lg:hidden">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-[16px] font-bold text-bz-brown [&::-webkit-details-marker]:hidden">
        {label} ({ARTICLE_COPY[lang].tocParts(items.length)})
        <span
          aria-hidden
          className="text-hz-link group-open:rotate-180 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out-strong"
        >
          ▾
        </span>
      </summary>
      <ul className="m-0 flex list-none flex-col border-t border-hz-rule p-0 py-1">
        {items.map((i) => (
          <li key={i.id}>
            <a
              href={`#${i.id}`}
              onClick={(e) => e.currentTarget.closest("details")?.removeAttribute("open")}
              className="block px-4 py-[11px] text-[15px] leading-[1.45] text-hz-body no-underline"
            >
              {i.title}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
