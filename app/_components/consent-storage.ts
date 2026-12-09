// Plain module (no "use client"): the root layout (server) inlines CONSENT_EARLY_SCRIPT, consent.ts reads the rest.

/** localStorage key of the visitor's cookie choice. */
export const CONSENT_KEY = "bz-consent";

/** A choice is kept ~6 months, then the bar asks again. */
export const CONSENT_MAX_AGE = 183 * 24 * 60 * 60 * 1000;

/** Class set on <html> before first paint when a valid choice is stored: the server-rendered bar stays hidden. */
export const CONSENTED_CLASS = "bz-consented";

/**
 * Runs in <head> before the body is painted. The cookie bar is in the server HTML (so a first visit shows it at once,
 * without waiting for JavaScript); a returning visitor's stored choice hides it here, so it never flashes.
 */
export const CONSENT_EARLY_SCRIPT = `try{var v=JSON.parse(localStorage.getItem(${JSON.stringify(CONSENT_KEY)}));if(v&&typeof v.at==="number"&&Date.now()-v.at<${CONSENT_MAX_AGE})document.documentElement.classList.add(${JSON.stringify(CONSENTED_CLASS)})}catch(e){}`;
