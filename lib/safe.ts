import { unstable_rethrow } from "next/navigation";

/** A fetch outcome that keeps "failed" apart from "succeeded but empty" (a bare fallback value conflates the two). */
export type Result<T> = { ok: true; data: T } | { ok: false };

/**
 * Resolve a data promise without letting a failure take down the page. Logs and returns `{ ok: false }`, so callers can
 * show an error state (with retry) instead of a misleading empty one. Next's own control-flow errors (notFound,
 * redirect, prerender bail-outs) are rethrown, never swallowed.
 */
export async function safeResult<T>(promise: Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await promise };
  } catch (error) {
    unstable_rethrow(error);
    console.error("[beyond-zasya] data fetch failed:", error instanceof Error ? error.message : error);
    return { ok: false };
  }
}

/** Resolve a data promise, falling back (and logging) so one failing source never takes down the page. */
export async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  const result = await safeResult(promise);
  return result.ok ? result.data : fallback;
}
