const pulse = "motion-safe:animate-pulse rounded-lg bg-bz-surface-2";

/** `as="span"` (rendered as a block) for placeholders inside text elements like <p>, where a <div> is invalid HTML. */
export function Skeleton({ className = "", as = "div" }: { className?: string; as?: "div" | "span" }) {
  if (as === "span") return <span aria-hidden className={`block ${pulse} ${className}`} />;
  return <div aria-hidden className={`${pulse} ${className}`} />;
}

