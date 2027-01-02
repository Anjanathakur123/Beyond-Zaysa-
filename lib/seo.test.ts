import assert from "node:assert/strict";
import * as nodeModule from "node:module";
import { test } from "node:test";

type Next = (specifier: string, context: unknown) => unknown;
type Hooks = { resolve(specifier: string, context: unknown, next: Next): unknown };

const nextCacheStub = "data:text/javascript,export const cacheTag = () => {}; export const cacheLife = () => {};";

// Plain Node can't run next/cache, nor resolve "@/..." and extensionless imports (as in publish-refresh.test.ts).
(nodeModule as unknown as { registerHooks(h: Hooks): void }).registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/cache") return { url: nextCacheStub, shortCircuit: true };
    if (specifier.startsWith("@/")) return next(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
    return next(/^\.\/[\w/-]+$/.test(specifier) ? `${specifier}.ts` : specifier, context);
  },
});
process.env.WORDPRESS_API_URL = "https://wp.example/wp-json/wp/v2";
const { defaultShareImage, englishMetadata, englishUrl, fixOrganization, languageAlternates, withLanguages } = await import("./seo.ts");

test("languageAlternates gives Hindi, the /en/ twin, and Hindi as the default, for a path or a link", () => {
  const expected = { hi: "https://beyondzasya.com/heritage/a/", en: "https://beyondzasya.com/en/heritage/a/", "x-default": "https://beyondzasya.com/heritage/a/" };
  assert.deepEqual(languageAlternates("/heritage/a/"), expected);
  assert.deepEqual(languageAlternates("heritage/a"), expected);
  assert.deepEqual(languageAlternates("https://wp.example/heritage/a/"), expected);
  assert.equal(languageAlternates("/").en, "https://beyondzasya.com/en/");
});

test("englishUrl is the absolute /en/ URL with a trailing slash", () => {
  assert.equal(englishUrl("/about"), "https://beyondzasya.com/en/about/");
  assert.equal(englishUrl("/"), "https://beyondzasya.com/en/");
});

test("withLanguages adds hreflang only when the page has an English twin, and keeps the canonical", () => {
  const meta = { title: "T", alternates: { canonical: "https://beyondzasya.com/a/" } };
  assert.deepEqual(withLanguages(meta, "/a/", false), meta);
  const out = withLanguages(meta, "/a/", true);
  assert.equal(out.alternates?.canonical, "https://beyondzasya.com/a/");
  assert.deepEqual(out.alternates?.languages, languageAlternates("/a/"));
});

test("englishMetadata has a self canonical, hreflang to both languages, en_US Open Graph and no robots", () => {
  const meta = englishMetadata({ path: "/heritage/a/", title: { absolute: "A page" }, description: "About it", image: "https://beyondzasya.com/i.webp", type: "article" });
  assert.equal(meta.alternates?.canonical, "https://beyondzasya.com/en/heritage/a/");
  assert.deepEqual(meta.alternates?.languages, languageAlternates("/heritage/a/"));
  assert.equal(meta.robots, undefined);
  assert.deepEqual(meta.openGraph, {
    type: "article",
    locale: "en_US",
    url: "https://beyondzasya.com/en/heritage/a/",
    title: "A page",
    description: "About it",
    images: [{ url: "https://beyondzasya.com/i.webp" }],
  });
});

test("englishMetadata leaves out an empty description, and gives a page without an image the default one", () => {
  const meta = englishMetadata({ path: "/about/", title: "About", description: "" });
  assert.equal(meta.description, undefined);
  assert.deepEqual(meta.openGraph, {
    type: "website",
    locale: "en_US",
    url: "https://beyondzasya.com/en/about/",
    title: "About",
    description: undefined,
    images: [defaultShareImage()],
  });
});

test("fixOrganization replaces the staging URL (plain or JSON-escaped) and the legal name admin, and nothing else", () => {
  assert.equal(
    fixOrganization('{"name":"admin","url":"https://staging.beyondzasya.com","legalName":"admin"}'),
    '{"name":"admin","url":"https://beyondzasya.com","legalName":"Zasya Solutions"}',
  );
  assert.equal(fixOrganization('"https:\\/\\/staging.beyondzasya.com\\/a"'), '"https:\\/\\/beyondzasya.com\\/a"');
});
