"use client";

import { useEffect } from "react";
import { PAGE_ERROR_COPY, STATE_COPY } from "@/lib/state-copy";
import "./globals.css";
import { MORE_BUTTON } from "./_components/button-styles";

/** Hindi, the site's original language: with the shell gone there is no safe way to tell the page's language. */
const PAGE_ERROR = PAGE_ERROR_COPY.hi;
const STATE = STATE_COPY.hi;

/**
 * Last resort when the root layout itself fails: it replaces the layout, so it brings its own <html>, <body> and
 * styles and has no Header or Footer. Plain anchor and button (no router) because the app shell may not be mounted.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = (error as { digest?: string } | null)?.digest;
    console.error("[beyond-zasya] global error:", error, digest ? `(digest ${digest})` : "");
  }, [error]);

  return (
    <html lang="hi">
      <body className="bg-bz-cream">
        <meta name="robots" content="noindex" />
        <title>{`${PAGE_ERROR.title} - BeyondZasya`}</title>
        <main id="main" className="mx-auto flex min-h-screen w-full max-w-[1332px] flex-col items-center justify-center gap-4 px-4 py-20 text-center">
          <h1 className="m-0 font-hz-display text-2xl font-normal text-bz-brown">{PAGE_ERROR.title}</h1>
          <p className="m-0 text-[17px] leading-[1.6] text-hz-body">{STATE.errorHint}</p>
          <button type="button" onClick={() => retry()} className={`${MORE_BUTTON} cursor-pointer`}>
            {STATE.retry}
          </button>
          <a href={PAGE_ERROR.home.href} className={MORE_BUTTON}>
            {PAGE_ERROR.home.label}
          </a>
        </main>
      </body>
    </html>
  );
}
