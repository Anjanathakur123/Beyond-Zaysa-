import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as nodeModule from "node:module";
import { afterEach, test } from "node:test";
import type { Metadata } from "next";

type Next = (specifier: string, context: unknown) => unknown;
type Hooks = { resolve(specifier: string, context: unknown, next: Next): unknown };

const nextCacheStub = "data:text/javascript,export const cacheTag = () => {}; export const cacheLife = () => {};";

// Plain Node can't run next/cache, nor resolve extensionless imports (as in seo.test.ts).
(nodeModule as unknown as { registerHooks(h: Hooks): void }).registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/cache") return { url: nextCacheStub, shortCircuit: true };
    return next(/^\.\/[\w/-]+$/.test(specifier) ? `${specifier}.ts` : specifier, context);
  },
});
process.env.WORDPRESS_API_URL = "https://wp.example/wp-json/wp/v2";
const { defaultShareImage, englishMetadata, pageMetadata, seoMetadata } = await import("./seo.ts");

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});
/** Rank Math answers with this head; null: WordPress can't be read. */
const rankMath = (head: string | null) => {
  globalThis.fetch = (async () => (head === null ? new Response("", { status: 503 }) : Response.json({ success: true, head }))) as typeof fetch;
};

/** The first og:image URL of the metadata, or undefined. */
function shareImage(metadata: Metadata): string | undefined {
  const images = (metadata.openGraph as { images?: unknown } | null | undefined)?.images;
  const first = (Array.isArray(images) ? images[0] : images) as string | URL | { url: string | URL } | undefined;
  if (!first) return undefined;
  return String(typeof first === "object" && "url" in first ? first.url : first);
}

const HEAD_WITHOUT_IMAGE =
  '<title>About - BeyondZasya</title><link rel="canonical" href="https://beyondzasya.com/about/" /><meta property="og:type" content="article" /><meta property="og:title" content="About" />';
const OWN = "https://beyondzasya.com/wp-content/uploads/own.jpg";
const copy = { hi: { title: "H", description: "d" }, en: { title: "E", description: "d" } };

test("an English page without its own image gets the default share image", () => {
  assert.ok(shareImage(englishMetadata({ path: "/about/", title: "About", description: "d" })));
});

test("a Hindi page whose Rank Math head has no og:image gets the default share image", async () => {
  rankMath(HEAD_WITHOUT_IMAGE);
  assert.ok(shareImage(await pageMetadata("hi", "/about/", copy)), "site page (pageMetadata)");
  assert.ok(shareImage(await seoMetadata("/bhauma-pradosh-vrat-katha/", {})), "vrat katha / archive (seoMetadata)");
});

test("a Hindi page without a Rank Math head (e.g. /contact/, or a WordPress outage) gets the default share image", async () => {
  rankMath(null);
  assert.ok(shareImage(await pageMetadata("hi", "/contact/", copy)));
});

test("a page's own image is kept, in both languages", async () => {
  assert.equal(shareImage(englishMetadata({ path: "/a/", title: "A", image: OWN })), OWN);
  rankMath(`${HEAD_WITHOUT_IMAGE}<meta property="og:image" content="${OWN}" />`);
  assert.equal(shareImage(await pageMetadata("hi", "/about/", copy)), OWN);
});

/** The default image's URL with VERCEL_PROJECT_PRODUCTION_URL set to `host` (undefined: unset); the variable is put back. */
function defaultUrlOn(host: string | undefined): string {
  const before = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const set = (value: string | undefined) => {
    if (value === undefined) delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    else process.env.VERCEL_PROJECT_PRODUCTION_URL = value;
  };
  set(host);
  try {
    return defaultShareImage().url;
  } finally {
    set(before);
  }
}

test("on Vercel the default share image is served from the project's production domain", () => {
  assert.equal(defaultUrlOn("beyond-zasya-nextjs.vercel.app"), "https://beyond-zasya-nextjs.vercel.app/images/site/share-default.jpg");
});

test("without VERCEL_PROJECT_PRODUCTION_URL the default share image is on beyondzasya.com", () => {
  assert.equal(defaultUrlOn(undefined), "https://beyondzasya.com/images/site/share-default.jpg");
});

test("the default share image is in public/ and is a JPEG", () => {
  const file = readFileSync(new URL(`../public${new URL(defaultUrlOn(undefined)).pathname}`, import.meta.url));
  assert.deepEqual([...file.subarray(0, 3)], [0xff, 0xd8, 0xff]);
});
