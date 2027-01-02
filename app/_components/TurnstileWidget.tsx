"use client";

import { useEffect, useRef } from "react";
import type { Lang } from "@/lib/english-path";
import type { TurnstileAction } from "@/lib/turnstile";

/** The part of Cloudflare's `window.turnstile` this widget uses. */
type TurnstileApi = {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      language: string;
      appearance: "interaction-only";
      size: "flexible";
    },
  ): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/** Inlined at `next build`. Blank means no captcha: the widget renders nothing and the server skips the check. */
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** How near the screen a form must come before Cloudflare's script (over 1 MB) loads: early enough to have a token by the time it is sent. */
const LOAD_MARGIN = "300px";

let turnstileLoad: Promise<TurnstileApi> | null = null;

/**
 * Loads Cloudflare's script once per page and hands the API to every widget that asks (Contact has two forms).
 * Not next/script: a second <Script> with the same src never gets onReady while the first is still loading.
 * A failed load is forgotten so a later mount can try again.
 */
function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  turnstileLoad ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile API missing")));
    script.onerror = () => reject(new Error("Turnstile script failed to load"));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    turnstileLoad = null;
    throw error;
  });
  return turnstileLoad;
}

function renderWidget(turnstile: TurnstileApi, container: HTMLElement, siteKey: string, action: TurnstileAction, lang: Lang) {
  return turnstile.render(container, {
    sitekey: siteKey,
    action,
    language: lang,
    appearance: "interaction-only",
    size: "flexible",
  });
}

/**
 * Cloudflare Turnstile for a form (captcha on Contact and Newsletter). It adds a hidden `cf-turnstile-response` input
 * to the surrounding form, which the server action checks (lib/turnstile.ts). Visible only when Cloudflare needs the
 * visitor to do something. A token works once, so `resetKey` (the form's action state) asks for a fresh one after
 * every submit. Nothing loads until the form is near the screen: the newsletter is at the foot of most pages.
 */
export function TurnstileWidget({ action, resetKey, lang }: { action: TurnstileAction; resetKey: unknown; lang: Lang }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const lastResetKeyRef = useRef(resetKey);

  // `cancelled` stops a load that finishes after unmount (React StrictMode's double mount) from rendering twice.
  // If the script fails to load the widget stays empty and the server answers captchaFailed.
  useEffect(() => {
    const container = containerRef.current;
    if (!SITE_KEY || !container) return;
    let cancelled = false;
    const load = () =>
      loadTurnstile().then(
        (turnstile) => {
          if (!cancelled) widgetIdRef.current = renderWidget(turnstile, container, SITE_KEY, action, lang);
        },
        () => undefined,
      );
    // The empty container has no height, so the form around it is what is watched.
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        void load();
      },
      { rootMargin: LOAD_MARGIN },
    );
    observer.observe(container.closest("form") ?? container);
    return () => {
      cancelled = true;
      observer.disconnect();
      if (widgetIdRef.current === null) return;
      window.turnstile?.remove(widgetIdRef.current);
      widgetIdRef.current = null;
    };
  }, [action, lang]);

  useEffect(() => {
    if (lastResetKeyRef.current === resetKey) return;
    lastResetKeyRef.current = resetKey;
    if (widgetIdRef.current !== null) window.turnstile?.reset(widgetIdRef.current);
  }, [resetKey]);

  if (!SITE_KEY) return null;

  return <div ref={containerRef} />;
}
