import type { Lang } from "./english-path";

const PROXY_SUFFIX = ".translate.goog";

/** True for hosts served by Google Translate's page proxy (`<host>.translate.goog`). */
export function isTranslateProxyHost(hostname: string): boolean {
  return hostname.endsWith(PROXY_SUFFIX);
}

/** Google's host encoding: `-` becomes `--`, then `.` becomes `-`. */
function encodeHost(host: string): string {
  return host.replaceAll("-", "--").replaceAll(".", "-");
}

/** Reverse of encodeHost. A placeholder keeps `--` from being read as two separators. */
function decodeHost(encoded: string): string {
  const marker = "\u0000";
  return encoded.replaceAll("--", marker).replaceAll("-", ".").replaceAll(marker, "-");
}

/** The same page on Google Translate's proxy, translated Hindi to English. Always https, port dropped. */
export function toTranslateProxyUrl(pageUrl: string): string {
  const url = new URL(pageUrl);
  url.protocol = "https:";
  url.port = "";
  url.hostname = encodeHost(url.hostname) + PROXY_SUFFIX;
  url.searchParams.set("_x_tr_sl", "hi");
  url.searchParams.set("_x_tr_tl", "en");
  url.searchParams.set("_x_tr_hl", "en");
  return url.toString();
}

/** The original page behind a Google Translate proxy URL: host decoded, `_x_tr_*` params removed. */
export function fromTranslateProxyUrl(proxyUrl: string): string {
  const url = new URL(proxyUrl);
  url.hostname = decodeHost(url.hostname.slice(0, -PROXY_SUFFIX.length));
  for (const key of [...url.searchParams.keys()]) {
    if (key.startsWith("_x_tr_")) url.searchParams.delete(key);
  }
  return url.toString();
}

/** Where the language switch should go, or `currentUrl` itself when already in the target language. */
export function languageSwitchUrl(currentUrl: string, target: Lang): string {
  const onProxy = isTranslateProxyHost(new URL(currentUrl).hostname);
  if (target === "en" && !onProxy) return toTranslateProxyUrl(currentUrl);
  if (target === "hi" && onProxy) return fromTranslateProxyUrl(currentUrl);
  return currentUrl;
}
