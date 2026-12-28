"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Lang } from "@/lib/english-path";
import { STATE_COPY } from "@/lib/state-copy";
import { MORE_BUTTON } from "./button-styles";

/**
 * Re-runs the server render of the current route (failed fetches are never cached, so this really refetches).
 * `onRetry` replaces that: an error boundary passes its own retry(), which re-renders the failed segment.
 */
export function RetryButton({ compact = false, onRetry, lang }: { compact?: boolean; onRetry?: () => void; lang: Lang }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-busy={pending}
      onClick={() => start(() => (onRetry ? onRetry() : router.refresh()))}
      className={
        compact
          ? "min-h-11 font-semibold text-hz-link underline hover:text-bz-brown active:scale-[0.97] disabled:no-underline disabled:opacity-60 motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
          : `${MORE_BUTTON} cursor-pointer disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent disabled:hover:text-bz-brown disabled:active:scale-100`
      }
    >
      {pending ? STATE_COPY[lang].retrying : STATE_COPY[lang].retry}
    </button>
  );
}
