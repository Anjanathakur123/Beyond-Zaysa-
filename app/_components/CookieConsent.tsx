"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { localHref, type Lang } from "@/lib/english-path";
import { SITE_COPY } from "@/lib/site-copy";
import { LINKS } from "./links";
import { OPEN_SETTINGS, openCookieSettings, saveConsent, useConsent } from "./consent";

const btn =
  "inline-flex h-12 items-center justify-center rounded px-6 text-base font-bold active:scale-[0.97] motion-safe:transition-[scale,background-color,color] motion-safe:duration-150 motion-safe:ease-out-strong";

/** On/off switch: state shows by knob position and fill, not colour alone. */
function Switch({ id, checked, onChange }: { id: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex h-11 w-14 shrink-0 items-center rounded-full"
    >
      <span
        className={`flex h-8 w-14 items-center rounded-full p-[3px] motion-safe:transition-colors motion-safe:duration-150 ${
          checked ? "bg-bz-brown" : "border-2 border-hz-caption bg-white p-px"
        }`}
      >
        <span
          className={`size-[26px] rounded-full motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out-strong ${
            checked ? "translate-x-6 bg-bz-saffron" : "bg-hz-caption"
          }`}
        />
      </span>
    </button>
  );
}

function Row({ title, text, children, htmlFor }: { title: string; text: string; children: React.ReactNode; htmlFor?: string }) {
  const Label = htmlFor ? "label" : "div";
  return (
    <div className="flex items-start justify-between gap-5 border-t border-hz-rule py-4">
      <Label htmlFor={htmlFor} className="flex min-w-0 flex-col gap-0.5">
        <span className="text-lg font-bold text-hz-ink">{title}</span>
        <span className="text-[15px] leading-[1.55] text-hz-body">{text}</span>
      </Label>
      {children}
    </div>
  );
}

/**
 * Cookie bar on the first visit (fixed to the bottom, not modal: the page stays usable) and the settings
 * panel, which the bar and the footer "Cookies Settings" link open. Google Analytics loads only once allowed.
 * `gaId` is the GA4 measurement id, read from GA_ID by the root layout on the server and passed in, because a
 * client component only sees NEXT_PUBLIC_ variables.
 */
export function CookieConsent({ gaId, lang }: { gaId?: string; lang: Lang }) {
  const copy = SITE_COPY[lang].cookies;
  const consent = useConsent();
  const dialog = useRef<HTMLDialogElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [analytics, setAnalytics] = useState(false);
  const [video, setVideo] = useState(false);

  // Rendered in the server HTML too (consent is null there), so a first visit sees the bar at once. A returning
  // visitor's stored choice hides it before first paint (CONSENT_EARLY_SCRIPT in app/[lang]/layout.tsx), then this re-renders
  // without it.
  const showBar = consent === null;
  // The settings panel opens on the current choice (read from a ref so the listener is set up once).
  const consentRef = useRef(consent);
  useEffect(() => {
    consentRef.current = consent;
  }, [consent]);

  useEffect(() => {
    const open = () => {
      const c = consentRef.current;
      setAnalytics(c?.analytics ?? false);
      setVideo(c?.video ?? false);
      dialog.current?.showModal();
    };
    window.addEventListener(OPEN_SETTINGS, open);
    return () => window.removeEventListener(OPEN_SETTINGS, open);
  }, []);

  // First load: move focus to the bar so keyboard and screen-reader users meet the choice first.
  useEffect(() => {
    if (showBar) bar.current?.focus({ preventScroll: true });
  }, [showBar]);

  // While the bar is up, publish its height as --bz-cookie-bar-h so other bottom-fixed UI (the docked Listen bar)
  // sits above it instead of being hidden underneath.
  useEffect(() => {
    const el = bar.current;
    if (!showBar || !el) return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => root.style.setProperty("--bz-cookie-bar-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--bz-cookie-bar-h");
    };
  }, [showBar]);

  const choose = (c: { analytics: boolean; video: boolean }) => {
    saveConsent(c);
    dialog.current?.close();
  };

  return (
    <>
      {showBar && (
        <div
          ref={bar}
          data-cookie-bar
          role="region"
          aria-label={copy.region}
          tabIndex={-1}
          className="bz-on-dark fixed inset-x-0 bottom-0 z-40 bg-[#3a2414] pb-[env(safe-area-inset-bottom)] font-hz-text text-hz-cream-text shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.4)] outline-none motion-safe:animate-[bz-rise_240ms_cubic-bezier(0.23,1,0.32,1)]"
        >
          <div className="mx-auto flex max-w-[1332px] flex-col gap-3.5 px-4 py-5 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-x-8 md:gap-y-4">
            <p className="m-0 min-w-0 text-base leading-[1.6] md:flex-[1_1_420px]">
              {copy.notice}
              <span className="hidden md:inline"> {copy.noticeChoice}</span>{" "}
              <a href={localHref(LINKS.privacyPolicy, lang)} className="font-semibold text-bz-saffron underline underline-offset-2">
                {copy.privacyPolicy}
              </a>
            </p>
            <div className="flex flex-col gap-2 md:flex-row md:flex-wrap">
              <button
                type="button"
                onClick={() => choose({ analytics: true, video: true })}
                className={`${btn} border-2 border-bz-saffron bg-bz-saffron text-hz-ink hover:bg-[#d98f00] md:order-3`}
              >
                {copy.acceptAll}
              </button>
              <button
                type="button"
                onClick={() => choose({ analytics: false, video: false })}
                className={`${btn} border-2 border-hz-cream-text bg-transparent text-white md:order-2`}
              >
                {copy.essentialOnly}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAnalytics(false);
                  setVideo(false);
                  dialog.current?.showModal();
                }}
                className="inline-flex h-11 items-center justify-center px-5 text-base font-semibold text-hz-cream-text underline underline-offset-4 md:order-1 md:h-12"
              >
                {copy.settings}
              </button>
            </div>
          </div>
        </div>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="ck-title"
        className="m-0 h-dvh max-h-none w-full max-w-none bg-white p-0 font-hz-text text-hz-ink backdrop:bg-[rgba(43,26,14,0.45)] md:m-auto md:h-fit md:max-h-[calc(100dvh-2rem)] md:max-w-[560px] md:rounded-lg md:border md:border-[#c9b691]"
      >
        <div className="flex min-h-full flex-col gap-1 p-5 md:p-7">
          <div className="flex items-center justify-between gap-4 pb-2">
            <h2 id="ck-title" className="m-0 font-hz-display text-[28px] font-normal text-bz-brown">
              {copy.title}
            </h2>
            <button
              type="button"
              aria-label={copy.close}
              onClick={() => dialog.current?.close()}
              className="-mr-2 flex size-11 items-center justify-center rounded"
            >
              <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4A301B" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12" />
                <path d="M18 6L6 18" />
              </svg>
            </button>
          </div>

          <Row title={copy.essentialTitle} text={copy.essentialText}>
            <span className="shrink-0 pt-1 text-sm font-bold text-hz-body">{copy.alwaysOn}</span>
          </Row>
          <Row htmlFor="ck-analytics" title={copy.analyticsTitle} text={copy.analyticsText}>
            <Switch id="ck-analytics" checked={analytics} onChange={setAnalytics} />
          </Row>
          <div className="border-b border-hz-rule">
            <Row htmlFor="ck-video" title={copy.videoTitle} text={copy.videoText}>
              <Switch id="ck-video" checked={video} onChange={setVideo} />
            </Row>
          </div>

          <div className="mt-auto flex flex-col-reverse gap-2 pt-5 md:mt-0 md:flex-row md:flex-wrap md:justify-end">
            <button
              type="button"
              onClick={() => choose({ analytics: false, video: false })}
              className={`${btn} border-2 border-bz-brown bg-transparent text-bz-brown`}
            >
              {copy.essentialOnly}
            </button>
            <button
              type="button"
              onClick={() => choose({ analytics, video })}
              className={`${btn} border-2 border-bz-brown bg-bz-brown text-hz-page`}
            >
              {copy.save}
            </button>
          </div>
        </div>
      </dialog>

      {gaId && consent?.analytics && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
          <Script id="bz-ga" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(gaId)});`}
          </Script>
        </>
      )}
    </>
  );
}

/** Footer "Cookies Settings": reopens the settings panel. */
export function CookieSettingsLink({ lang, className }: { lang: Lang; className?: string }) {
  return (
    <button type="button" onClick={openCookieSettings} className={className}>
      {SITE_COPY[lang].footer.cookieSettings}
    </button>
  );
}
