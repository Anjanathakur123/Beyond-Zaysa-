"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { fromEnglishPath, isEnglishPath, isSearchPath, toEnglishPath, type Lang } from "@/lib/english-path";
import { isTranslateProxyHost, languageSwitchUrl } from "@/lib/translate-proxy";

// The language only changes with a full page load, so there is nothing to subscribe to.
const subscribe = () => () => {};

const proxyLang = (): Lang => (isTranslateProxyHost(location.hostname) ? "en" : "hi");

/**
 * The page's language as the reader sees it: English on an /en/ page and on Google Translate's copy of a page
 * (translate.goog), else Hindi. The server snapshot is Hindi unless the path is /en/, so SSR HTML is stable (a Hindi
 * page's server pathname is /hi/<path>/, which isn't English either). For the switcher and error boundaries only:
 * other client components get `lang` from their server parent.
 */
export function usePageLang(): Lang {
  const lang = useSyncExternalStore(subscribe, proxyLang, () => "hi" as Lang);
  return isEnglishPath(usePathname()) ? "en" : lang;
}

/** True when this page declares a page in `lang` (<link rel="alternate" hreflang>): its English twin is ready to read. */
function hasAlternate(lang: Lang): boolean {
  return document.querySelector(`link[rel="alternate"][hreflang="${lang}"]`) !== null;
}

/**
 * Switches the page language. On an /en/ page हिंदी goes to the same path without /en/. On a Hindi page that declares
 * an English twin (hreflang) or is the search page (which declares none), English goes to /en/<path>/; any other page
 * opens Google Translate's copy of itself (translate.goog), and हिंदी leaves that copy for the original. The query is
 * kept. No Google script runs on our pages.
 */
export function switchLang(lang: Lang) {
  const { pathname, search } = location;
  if (isEnglishPath(pathname)) {
    // A full page load on purpose: the two languages have different root layouts (<html lang>), which a client navigation can't swap.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (lang === "hi") location.assign(`${fromEnglishPath(pathname)}${search}`);
    return;
  }
  if (lang === proxyLang()) return;
  const twin = lang === "en" && (hasAlternate("en") || isSearchPath(pathname)) ? `${toEnglishPath(pathname)}${search}` : null;
  location.assign(twin ?? languageSwitchUrl(location.href, lang));
}
