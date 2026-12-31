import assert from "node:assert/strict";
import * as nodeModule from "node:module";
import { test } from "node:test";
import type { FullPost } from "./wordpress.ts";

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
delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
const { articleJsonLd, homeJsonLd, pageJsonLd } = await import("./json-ld.ts");
const { postCrumbs, vratCrumbs } = await import("./breadcrumbs.ts");
const { getVratRoute } = await import("./routes.ts");
const { defaultShareImage } = await import("./seo.ts");

const item = (over: Partial<FullPost> = {}): FullPost => ({
  id: 1, title: "A temple", excerpt: "About it.", link: "https://beyondzasya.com/temples/a-temple/", date: "2025-08-01T10:00:00",
  modified: "2025-08-02T10:00:00", category: { slug: "temples", name: "Temples" } as FullPost["category"], image: null, slug: "a-temple",
  parent: 0, content: "", hero: "https://beyondzasya.com/wp-content/uploads/hero.jpg", author: { name: "Anil Sharma", slug: "anil" }, ...over,
});

type Node = Record<string, unknown> & { "@type": string; itemListElement?: { position: number; name: string; item: string }[] };
/** The nodes as they are served (JSON drops undefined fields). */
const nodes = (data: object) => (JSON.parse(JSON.stringify(data)) as { "@context": string; "@graph": Node[] })["@graph"];
const URL_EN = "https://beyondzasya.com/en/temples/a-temple/";
const post = (over?: Partial<FullPost>) => {
  const p = item(over);
  return nodes(articleJsonLd({ post: p, kind: "post", crumbs: postCrumbs(p, "en") }));
};

test("a post: BlogPosting in English with its /en/ URL, its real author and the site as publisher", () => {
  const [article] = post();
  assert.equal(article["@type"], "BlogPosting");
  assert.equal(article.headline, "A temple");
  assert.equal(article.description, "About it.");
  assert.equal(article.inLanguage, "en");
  assert.equal(article.url, URL_EN);
  assert.equal(article.mainEntityOfPage, URL_EN);
  assert.equal(article.image, "https://beyondzasya.com/wp-content/uploads/hero.jpg");
  assert.deepEqual(article.author, { "@type": "Person", name: "Anil Sharma", url: "https://beyondzasya.com/en/author/anil/" });
  assert.equal((article.publisher as { name: string }).name, "Beyond Zasya");
});

test("a katha without an author names the Organization, never an invented person", () => {
  const p = item({ author: null });
  const [article] = nodes(articleJsonLd({ post: p, kind: "vrat", crumbs: vratCrumbs({}, "en") }));
  assert.equal(article["@type"], "Article");
  assert.equal((article.author as Node)["@type"], "Organization");
  assert.equal((article.author as Node).name, "Beyond Zasya");
});

test("dates get +00:00 only when they have no timezone, and are left out when empty", () => {
  const [article] = post({ date: "2025-08-01T10:00:00", modified: "2025-08-02T10:00:00+05:30" });
  assert.equal(article.datePublished, "2025-08-01T10:00:00+00:00");
  assert.equal(article.dateModified, "2025-08-02T10:00:00+05:30");
  const [zulu] = post({ date: "2025-08-01T10:00:00Z", modified: "" });
  assert.equal(zulu.datePublished, "2025-08-01T10:00:00Z");
  assert.ok(!("dateModified" in zulu));
});

test("the breadcrumb is the visible trail and then the page, all under /en/, numbered from 1", () => {
  const list = post()[1].itemListElement!;
  assert.deepEqual(list.map((s) => s.position), [1, 2, 3, 4]);
  assert.deepEqual(list.map((s) => s.name), [...postCrumbs(item(), "en").map((c) => c.label), "A temple"]);
  assert.deepEqual(list.map((s) => s.item), [
    "https://beyondzasya.com/en/",
    "https://beyondzasya.com/en/hindu-mythology/",
    "https://beyondzasya.com/en/hindu-mythology/temples/",
    URL_EN,
  ]);
});

test("a post with no category still has Home and itself", () => {
  assert.equal(post({ category: null })[1].itemListElement!.length, 2);
});

test("a child katha's trail is Home, the hub, its parent, then itself; a parent katha's names its category", () => {
  const route = getVratRoute("weekly-vrat-katha");
  const parent = { label: "Ekadashi", href: "/en/vrat-katha/ekadashi-vrat-katha/" };
  assert.deepEqual(vratCrumbs({ route, parent }, "en").map((c) => c.href), ["/en/", "/en/vrat-katha/", parent.href]);
  assert.ok(route);
  assert.deepEqual(vratCrumbs({ route }, "en").map((c) => c.href), ["/en/", "/en/vrat-katha/", `/en/${route.path}/`]);
});

test("an item without an image gets the default share image", () => {
  assert.equal(post({ hero: null })[0].image, defaultShareImage().url);
});

test("an image URL is percent-encoded once, a relative one is made absolute, and a broken one falls back", () => {
  const encoded = "https://beyondzasya.com/wp-content/uploads/%E0%A4%A8.jpg";
  assert.equal(post({ hero: "https://beyondzasya.com/wp-content/uploads/न.jpg" })[0].image, encoded);
  assert.equal(post({ hero: encoded })[0].image, encoded);
  assert.equal(post({ hero: "/wp-content/uploads/न.jpg" })[0].image, encoded);
  assert.equal(post({ hero: "http://[broken" })[0].image, defaultShareImage().url);
});

test("each page type has its own node and a breadcrumb ending at the page", () => {
  for (const type of ["WebPage", "CollectionPage", "AboutPage", "ContactPage", "ProfilePage"] as const) {
    const [page, crumbs] = nodes(pageJsonLd({ type, path: "/about/", name: "About", description: "" }));
    assert.equal(page["@type"], type);
    assert.equal(page.url, "https://beyondzasya.com/en/about/");
    assert.ok(!("description" in page));
    assert.deepEqual(crumbs.itemListElement!.map((s) => s.item), ["https://beyondzasya.com/en/", "https://beyondzasya.com/en/about/"]);
  }
  const [profile] = nodes(pageJsonLd({ type: "ProfilePage", path: "/author/anil/", name: "A", extra: { mainEntity: { "@type": "Person" } } }));
  assert.deepEqual(profile.mainEntity, { "@type": "Person" });
});

test("the home page: the English WebSite and the Organization", () => {
  const [site, org] = nodes(homeJsonLd());
  assert.equal(site["@type"], "WebSite");
  assert.equal(site.url, "https://beyondzasya.com/en/");
  assert.equal(org["@type"], "Organization");
  assert.equal(org.url, "https://beyondzasya.com/");
});
