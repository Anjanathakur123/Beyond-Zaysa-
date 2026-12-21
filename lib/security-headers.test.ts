import assert from "node:assert/strict";
import { test } from "node:test";
import { baseSecurityHeaders, contentSecurityPolicy } from "./security-headers.ts";

test("base headers cover nosniff, referrer, framing and permissions", () => {
  const keys = baseSecurityHeaders().map((h) => h.key);
  for (const k of ["X-Content-Type-Options", "Referrer-Policy", "X-Frame-Options", "Permissions-Policy"]) {
    assert.ok(keys.includes(k), k);
  }
});

test("production CSP locks down framing, plugins, base and forms, and has no unsafe-eval", () => {
  const csp = contentSecurityPolicy(false);
  assert.match(csp, /frame-ancestors 'self'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /base-uri 'self'/);
  assert.match(csp, /form-action 'self'/);
  assert.match(csp, /upgrade-insecure-requests/);
  assert.doesNotMatch(csp, /unsafe-eval/);
});

test("CSP allows what the site loads: GA, YouTube, WordPress and YouTube images", () => {
  const csp = contentSecurityPolicy(false);
  const dir = (name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";
  assert.match(dir("script-src"), /https:\/\/www\.googletagmanager\.com/);
  assert.match(dir("connect-src"), /google-analytics\.com/);
  assert.match(dir("frame-src"), /https:\/\/www\.youtube-nocookie\.com/);
  assert.match(dir("img-src"), /https:\/\/beyondzasya\.com/);
  assert.match(dir("img-src"), /https:\/\/i\.ytimg\.com/);
  assert.match(dir("img-src"), /https:\/\/\*\.googleusercontent\.com/);
  assert.match(dir("font-src"), /'self'/);
  // Google Translate loads its language list as JSONP from translate-pa (found in a browser test).
  assert.match(dir("script-src"), /https:\/\/translate-pa\.googleapis\.com/);
});

test("CSP lets Cloudflare Turnstile load its script and challenge iframe", () => {
  const csp = contentSecurityPolicy(false);
  const dir = (name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";
  assert.match(dir("script-src"), /https:\/\/challenges\.cloudflare\.com/);
  assert.match(dir("frame-src"), /https:\/\/challenges\.cloudflare\.com/);
});
