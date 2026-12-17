/**
 * Gate for the QA states page (/states-preview/): visible on local and Vercel preview hosts, or anywhere
 * STATES_PREVIEW=1 is set. The production domain never shows it. Used by proxy.ts (real 404) and the page itself.
 */
export function statesPreviewAllowed(host: string | null | undefined, flag: string | undefined = process.env.STATES_PREVIEW): boolean {
  if (flag === "1") return true;
  const name = (host ?? "").toLowerCase().replace(/:\d+$/, "");
  return name === "localhost" || name === "127.0.0.1" || name.endsWith(".vercel.app");
}
