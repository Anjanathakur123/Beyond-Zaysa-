/** Resolve a data promise, falling back (and logging) so one failing source never takes down the page. */
export async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch (error) {
    console.error("[beyond-zasya] data fetch failed:", error instanceof Error ? error.message : error);
    return fallback;
  }
}
