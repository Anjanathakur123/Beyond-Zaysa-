"use client";

import type { TocItem } from "@/lib/article";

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
