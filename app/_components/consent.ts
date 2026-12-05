"use client";

import { useSyncExternalStore } from "react";

/**
 * Cookie consent (Cookie board): essential is always on; analytics (Google Analytics) and video (YouTube)
 * are opt-in. Stored in localStorage for 6 months, then the bar asks again.
 */
export type Consent = { analytics: boolean; video: boolean; at: number };

const KEY = "bz-consent";
const MAX_AGE = 183 * 24 * 60 * 60 * 1000; // ~6 months
const CHANGE = "bz:consent";
/** Fired by the footer "Cookies Settings" link to open the settings panel. */
export const OPEN_SETTINGS = "bz:cookie-settings";

let cached: { raw: string | null; value: Consent | null } = { raw: null, value: null };
/** Used when localStorage is blocked, so the bar still closes for this page view. */
let memory: Consent | null = null;

function read(): Consent | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return memory;
  }
  if (raw === null && memory) return memory;
  if (raw === cached.raw) return cached.value;
  let value: Consent | null = null;
  try {
    const v = raw ? (JSON.parse(raw) as Partial<Consent>) : null;
    if (v && typeof v.at === "number" && Date.now() - v.at < MAX_AGE) {
      value = { analytics: v.analytics === true, video: v.video === true, at: v.at };
    }
  } catch {
    /* bad value: ask again */
  }
  cached = { raw, value };
  return value;
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The visitor's choice, or null when they have not chosen (or it expired). Null on the server. */
export function useConsent(): Consent | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

/** True once mounted in the browser (the bar must not flash in server HTML). */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function saveConsent(choice: { analytics: boolean; video: boolean }) {
  memory = { ...choice, at: Date.now() };
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    /* storage blocked: the choice lasts for this page only (see `memory`) */
  }
  window.dispatchEvent(new Event(CHANGE));
}

/** Non-hook read for click handlers (video players). */
export function videoAllowed(): boolean {
  return read()?.video === true;
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_SETTINGS));
}
