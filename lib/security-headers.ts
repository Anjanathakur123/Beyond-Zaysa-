/**
 * Security headers for every response (next.config.ts headers()).
 *
 * The CSP is static, not nonce-based: nonces need every page rendered per request, which would switch off
 * cacheComponents / partial prerendering (see node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md).
 * Inline scripts are therefore allowed ('unsafe-inline'); what stops injected script is the HTML sanitiser
 * (lib/sanitize.ts). The CSP adds a host allowlist, blocks plugins, framing, <base> hijacking and off-site form posts.
 */

type Directives = Record<string, string[]>;

/** Google Analytics 4 via gtag.js (loaded by CookieConsent after consent). */
const GA = {
  script: ["https://www.googletagmanager.com"],
  img: ["https://*.google-analytics.com", "https://*.googletagmanager.com"],
  connect: ["https://*.google-analytics.com", "https://*.analytics.google.com", "https://*.googletagmanager.com"],
};

/** Cloudflare Turnstile captcha (TurnstileWidget): its script, and an iframe for the challenge. */
const TURNSTILE = {
  script: ["https://challenges.cloudflare.com"],
  frame: ["https://challenges.cloudflare.com"],
};

/**
 * Google Translate widget (GoogleTranslateLoader, English mode). Kept in its own list so it is one line to remove
 * if the widget is dropped (pending Anil's decision, T-29846).
 */
const GOOGLE_TRANSLATE = {
  // translate-pa serves the language list as JSONP (a <script>), so it is needed here as well as in connect-src.
  script: [
    "https://translate.google.com",
    "https://translate.googleapis.com",
    "https://translate-pa.googleapis.com",
    "https://www.gstatic.com",
  ],
  style: ["https://translate.googleapis.com", "https://www.gstatic.com"],
  img: [
    "https://translate.google.com",
    "https://translate.googleapis.com",
    "https://www.gstatic.com",
    "https://fonts.gstatic.com",
    "https://www.google.com",
  ],
  connect: ["https://translate.googleapis.com", "https://translate-pa.googleapis.com"],
};

export function contentSecurityPolicy(isDev: boolean): string {
  const directives: Directives = {
    "default-src": ["'self'"],
    // 'unsafe-eval' only in dev: React's dev build needs it for stack traces.
    "script-src": ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : []), ...GA.script, ...TURNSTILE.script, ...GOOGLE_TRANSLATE.script],
    "style-src": ["'self'", "'unsafe-inline'", ...GOOGLE_TRANSLATE.style],
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      // WordPress media linked from post HTML, YouTube thumbnails, panchang images
      "https://beyondzasya.com",
      "https://www.beyondzasya.com",
      "https://i.ytimg.com",
      "https://static.drikp.com",
      // Images pasted from Google Docs into WordPress posts stay hosted at lh*.googleusercontent.com
      "https://*.googleusercontent.com",
      ...GA.img,
      ...GOOGLE_TRANSLATE.img,
    ],
    // next/font self-hosts the fonts
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", ...(isDev ? ["ws:", "wss:"] : []), ...GA.connect, ...GOOGLE_TRANSLATE.connect],
    // click-to-play YouTube (VideoPlayer, VideoFacades) and any YouTube iframe left in post HTML
    // 'self': Google Translate's widget adds a same-origin iframe.
    "frame-src": ["'self'", "https://www.youtube-nocookie.com", "https://www.youtube.com", ...TURNSTILE.frame],
    "media-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'self'"],
    ...(isDev ? {} : { "upgrade-insecure-requests": [] }),
  };
  return Object.entries(directives)
    .map(([k, v]) => [k, ...v].join(" "))
    .join("; ");
}

/** Headers for every path, including the WordPress pages this app proxies. */
export function baseSecurityHeaders(): { key: string; value: string }[] {
  return [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    {
      key: "Permissions-Policy",
      value: [
        "camera=()",
        "microphone=()",
        "geolocation=()",
        "payment=()",
        "usb=()",
        "serial=()",
        "bluetooth=()",
        "magnetometer=()",
        // accelerometer / gyroscope are left at their defaults: the YouTube player iframe asks for them
      ].join(", "),
    },
  ];
}
