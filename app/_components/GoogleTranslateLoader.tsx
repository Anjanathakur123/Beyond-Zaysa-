"use client";

import Script from "next/script";
import { useEffect } from "react";
import { readLang, useLang, writeLangCookie } from "./language";

declare global {
  interface Window {
    bzGoogleTranslateInit?: () => void;
    google?: {
      translate: {
        TranslateElement: new (
          opts: { pageLanguage: string; includedLanguages: string; autoDisplay: boolean },
          id: string,
        ) => unknown;
      };
    };
  }
}

/*
 * Google Translate wraps text nodes in <font> tags and moves them around. React then holds
 * references to nodes that are no longer where it expects, and throws
 * "Failed to execute 'removeChild'/'insertBefore' on 'Node'" on later updates (tabs, carousels,
 * Suspense streaming). Making those two calls tolerant is the widely used workaround.
 * Only installed when English is active, so Hindi visitors run unpatched DOM APIs.
 */
let patched = false;
function patchDomForTranslate() {
  if (patched || typeof Node === "undefined") return;
  patched = true;
  const origRemove = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) {
      console.warn("Skipped removeChild: node was moved by Google Translate", child);
      return child;
    }
    return origRemove.call(this, child) as T;
  };
  const origInsert = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, ref: Node | null): T {
    if (ref && ref.parentNode !== this) {
      console.warn("Skipped insertBefore: reference node was moved by Google Translate", ref);
      return node;
    }
    return origInsert.call(this, node, ref) as T;
  };
}

// Module scope: runs as soon as this client chunk loads, before hydration of later updates.
if (typeof document !== "undefined" && readLang() === "en") patchDomForTranslate();

export function GoogleTranslateLoader() {
  const lang = useLang();

  useEffect(() => {
    // Shareable link: ?bz_lang=en (or hi) sets the language cookie, drops the param and reloads.
    const params = new URLSearchParams(location.search);
    const q = params.get("bz_lang");
    if (q === "en" || q === "hi") {
      writeLangCookie(q);
      params.delete("bz_lang");
      const qs = params.toString();
      location.replace(location.pathname + (qs ? `?${qs}` : "") + location.hash);
    }
  }, []);

  if (lang !== "en") return null;
  patchDomForTranslate();

  return (
    <>
      <div id="bz-gt-element" className="bz-gt-element notranslate" translate="no" aria-hidden />
      <Script id="bz-gt-init" strategy="afterInteractive">
        {`window.bzGoogleTranslateInit = function () {
  new google.translate.TranslateElement({ pageLanguage: 'hi', includedLanguages: 'en,hi', autoDisplay: false }, 'bz-gt-element');
  // Pick English in the widget itself too, so a stale googtrans cookie cannot keep the page in Hindi.
  var tries = 0;
  (function pick() {
    var combo = document.querySelector('#bz-gt-element select.goog-te-combo');
    if (combo && combo.options.length > 1) {
      if (combo.value !== 'en') {
        combo.value = 'en';
        combo.dispatchEvent(new Event('change'));
      }
    } else if (tries++ < 40) {
      setTimeout(pick, 150);
    }
  })();
};`}
      </Script>
      <Script
        src="https://translate.google.com/translate_a/element.js?cb=bzGoogleTranslateInit"
        strategy="afterInteractive"
      />
    </>
  );
}
