"use client";

import { useSyncExternalStore } from "react";

export type Lang = "hi" | "en";

/**
 * Reads the Google Translate cookie: `/hi/en` means English, anything else Hindi. Google Translate also writes
 * this cookie for the domain, so there can be more than one; English wins if any of them says English.
 */
export function readLang(): Lang {
  const values = [...document.cookie.matchAll(/(?:^|;\s*)googtrans=([^;]*)/g)].map((m) => decodeURIComponent(m[1]));
  return values.includes("/hi/en") ? "en" : "hi";
}

// The cookie only changes right before a full reload, so there is nothing to subscribe to.
const subscribe = () => () => {};

/** Server snapshot is Hindi so SSR HTML is stable; the client value is read after hydration. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, readLang, () => "hi" as Lang);
}

/**
 * Removes every copy of the cookie (host-only and the domain ones Google Translate writes), then sets the new
 * one. A stale domain cookie such as `/hi/hi` would otherwise keep the page in Hindi.
 */
export function writeLangCookie(lang: Lang) {
  const host = location.hostname;
  const past = "; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  // "/" plus every parent path of this page ("/a", "/a/b"), where an old copy may also live.
  const parts = location.pathname.split("/").filter(Boolean);
  const paths = ["/", ...parts.map((_, i) => `/${parts.slice(0, i + 1).join("/")}`)];
  for (const path of paths) {
    for (const domain of ["", `; domain=${host}`, `; domain=.${host}`]) {
      document.cookie = `googtrans=${domain}; path=${path}${past}`;
    }
  }
  if (lang === "en") document.cookie = "googtrans=/hi/en; path=/; SameSite=Lax";
}

export function setLang(lang: Lang) {
  writeLangCookie(lang);
  location.reload();
}
