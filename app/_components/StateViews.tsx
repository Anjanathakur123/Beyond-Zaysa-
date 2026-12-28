import Link from "next/link";
import { localHref, type Lang } from "@/lib/english-path";
import { STATE_COPY } from "@/lib/state-copy";
import { MORE_BUTTON } from "./button-styles";
import { RetryButton } from "./RetryButton";

/** Nothing to show: a short message and one way onward. `compact` is for small sections (no title, text link). */
export function StateEmpty({
  message,
  hub,
  compact = false,
  className = "",
  lang,
}: {
  message: string;
  hub: { href: string; label: string };
  compact?: boolean;
  className?: string;
  lang: Lang;
}) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? "gap-1 py-4" : "gap-3 py-10"} ${className}`}>
      {!compact && <p className="m-0 font-hz-display text-2xl font-normal text-bz-brown">{STATE_COPY[lang].emptyTitle}</p>}
      <p className="m-0 text-[17px] leading-[1.6] text-hz-body">{message}</p>
      {compact ? (
        <Link href={localHref(hub.href, lang)} className="inline-flex min-h-11 items-center font-semibold text-hz-link underline hover:text-bz-brown">
          {hub.label}
        </Link>
      ) : (
        <Link href={localHref(hub.href, lang)} className={`${MORE_BUTTON} mt-1`}>
          {hub.label}
        </Link>
      )}
    </div>
  );
}

/**
 * A fetch failed: say so honestly and offer a retry that re-renders the route (or runs `onRetry`, for an error
 * boundary). `title` replaces the default heading.
 */
export function StateError({
  compact = false,
  className = "",
  title,
  onRetry,
  lang,
}: {
  compact?: boolean;
  className?: string;
  title?: string;
  onRetry?: () => void;
  lang: Lang;
}) {
  const copy = STATE_COPY[lang];
  const heading = title ?? copy.errorTitle;
  return (
    <div role="alert" className={`flex flex-col items-center text-center ${compact ? "gap-1 py-4" : "gap-3 py-10"} ${className}`}>
      {!compact && <p className="m-0 font-hz-display text-2xl font-normal text-bz-brown">{heading}</p>}
      <p className="m-0 text-[17px] leading-[1.6] text-hz-body">{compact ? heading : copy.errorHint}</p>
      <RetryButton compact={compact} onRetry={onRetry} lang={lang} />
    </div>
  );
}
