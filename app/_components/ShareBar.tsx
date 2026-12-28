"use client";

import { useEffect, useRef, useState } from "react";
import { ARTICLE_COPY } from "@/lib/article-copy";

const pill =
  "inline-flex h-11 items-center justify-center rounded-full border border-[#d9c9ae] bg-white text-[15px] font-semibold text-bz-brown no-underline hover:border-hz-link hover:text-hz-link active:scale-[0.97] motion-safe:transition-[scale,border-color,color] motion-safe:duration-150 motion-safe:ease-out-strong";

/** The copy-link button's words; Hindi unless the English article passes its ARTICLE_COPY. */
export type ShareCopy = { copyLink: string; linkCopied: string };

/** Copy-link, WhatsApp and Facebook share controls for the article meta row. */
export function ShareBar({
  url,
  title,
  textCopy = false,
  copy: words = ARTICLE_COPY.hi,
}: {
  url: string;
  title: string;
  textCopy?: boolean;
  copy?: ShareCopy;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  }

  const enc = encodeURIComponent;
  const status = (
    <span role="status" className="sr-only">
      {copied ? words.linkCopied : ""}
    </span>
  );
  const social = (
    <>
      <a
        href={`https://wa.me/?text=${enc(`${title} ${url}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`${pill} px-4`}
      >
        WhatsApp
      </a>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`${pill} px-4`}
      >
        Facebook
      </a>
    </>
  );
  if (textCopy) {
    return (
      <>
        {social}
        <button type="button" onClick={copy} className={`${pill} px-4`}>
          {copied ? words.linkCopied : words.copyLink}
        </button>
        {status}
      </>
    );
  }
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? words.linkCopied : words.copyLink}
        className={`${pill} w-11`}
      >
        {copied ? (
          <svg
            aria-hidden
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        ) : (
          <svg
            aria-hidden
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
            <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
          </svg>
        )}
      </button>
      {status}
      {social}
    </div>
  );
}
