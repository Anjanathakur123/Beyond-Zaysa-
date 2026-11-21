"use client";

import { useSyncExternalStore } from "react";

export type Lang = "hi" | "en";

/** Reads the Google Translate cookie: `/hi/en` means English, anything else Hindi. */
export function readLang(): Lang {
  const m = document.cookie.match(/(?:^|;\s*)googtrans=([^;]*)/);
  return m && decodeURIComponent(m[1]) === "/hi/en" ? "en" : "hi";
}

// The cookie only changes right before a full reload, so there is nothing to subscribe to.
const subscribe = () => () => {};

/** Server snapshot is Hindi so SSR HTML is stable; the client value is read after hydration. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, readLang, () => "hi" as Lang);
}

export function setLang(lang: Lang) {
  const attrs = "; path=/; SameSite=Lax";
  if (lang === "en") {
    document.cookie = `googtrans=/hi/en${attrs}`;
  } else {
    const host = location.hostname;
    const past = "; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax";
    document.cookie = `googtrans=${past}`;
    document.cookie = `googtrans=; domain=${host}${past}`;
    document.cookie = `googtrans=; domain=.${host}${past}`;
  }
  location.reload();
}
