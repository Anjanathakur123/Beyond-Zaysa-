import assert from "node:assert/strict";
import { test } from "node:test";
import {
  fromTranslateProxyUrl,
  isTranslateProxyHost,
  languageSwitchUrl,
  toTranslateProxyUrl,
} from "./translate-proxy.ts";

const PARAMS = "_x_tr_sl=hi&_x_tr_tl=en&_x_tr_hl=en";

test("a plain host maps to its translate.goog host", () => {
  assert.equal(
    toTranslateProxyUrl("https://beyondzasya.com/heritage/x/"),
    `https://beyondzasya-com.translate.goog/heritage/x/?${PARAMS}`,
  );
});

test("hyphens in the host are doubled", () => {
  assert.equal(
    toTranslateProxyUrl("https://beyond-zasya.vercel.app/"),
    `https://beyond--zasya-vercel-app.translate.goog/?${PARAMS}`,
  );
});

test("an existing query and hash are kept", () => {
  assert.equal(
    toTranslateProxyUrl("https://beyondzasya.com/a/?page=2#top"),
    `https://beyondzasya-com.translate.goog/a/?page=2&${PARAMS}#top`,
  );
});

test("http and a port become plain https", () => {
  assert.equal(
    toTranslateProxyUrl("http://localhost:3000/about/"),
    `https://localhost.translate.goog/about/?${PARAMS}`,
  );
});

test("fromTranslateProxyUrl undoes toTranslateProxyUrl", () => {
  for (const page of [
    "https://beyondzasya.com/heritage/x/",
    "https://beyond-zasya.vercel.app/a/?page=2#top",
    "https://beyondzasya.com/",
  ]) {
    assert.equal(fromTranslateProxyUrl(toTranslateProxyUrl(page)), page);
  }
});

test("isTranslateProxyHost only accepts hosts ending in .translate.goog", () => {
  assert.equal(isTranslateProxyHost("beyondzasya.com"), false);
  assert.equal(isTranslateProxyHost("translate.goog.evil.com"), false);
  assert.equal(isTranslateProxyHost("beyondzasya-com.translate.goog"), true);
});

test("languageSwitchUrl goes both ways and leaves the current language alone", () => {
  const page = "https://beyondzasya.com/about/";
  const proxy = toTranslateProxyUrl(page);
  assert.equal(languageSwitchUrl(page, "en"), proxy);
  assert.equal(languageSwitchUrl(proxy, "hi"), page);
  assert.equal(languageSwitchUrl(page, "hi"), page);
  assert.equal(languageSwitchUrl(proxy, "en"), proxy);
});
