import assert from "node:assert/strict";
import { test } from "node:test";
import { EN_ITEM_SITEMAP_FILE, EN_SITE_SITEMAP_FILE, addEnglishSitemaps, dropRedirected, englishLocs, englishSiteSitemap, sitemapLocs, toEnglishSitemap } from "./sitemap-en.ts";

const INDEX = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<sitemap>
<loc>https://beyondzasya.com/post-sitemap.xml</loc>
<lastmod>2026-07-01T10:00:00+00:00</lastmod>
</sitemap>
<sitemap>
<loc>https://beyondzasya.com/post-sitemap2.xml</loc>
<lastmod>2026-07-02T10:00:00+00:00</lastmod>
</sitemap>
<sitemap>
<loc>https://beyondzasya.com/page-sitemap.xml</loc>
<lastmod>2026-06-01T10:00:00+00:00</lastmod>
</sitemap>
<sitemap>
<loc>https://beyondzasya.com/vrat-katha-sitemap.xml</loc>
<lastmod>2026-06-02T10:00:00+00:00</lastmod>
</sitemap>
<sitemap>
<loc>https://beyondzasya.com/web-story-sitemap.xml</loc>
<lastmod>2026-03-21T08:32:42+00:00</lastmod>
</sitemap>
</sitemapindex>`;

const locsOf = (xml: string) => [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);

test("addEnglishSitemaps lists an English twin right after each post, page and vrat katha sitemap, then the site sitemap", () => {
  const out = addEnglishSitemaps(INDEX, true);
  assert.deepEqual(locsOf(out), [
    "https://beyondzasya.com/post-sitemap.xml",
    "https://beyondzasya.com/en-post-sitemap.xml",
    "https://beyondzasya.com/post-sitemap2.xml",
    "https://beyondzasya.com/en-post-sitemap2.xml",
    "https://beyondzasya.com/page-sitemap.xml",
    "https://beyondzasya.com/en-page-sitemap.xml",
    "https://beyondzasya.com/vrat-katha-sitemap.xml",
    "https://beyondzasya.com/en-vrat-katha-sitemap.xml",
    "https://beyondzasya.com/web-story-sitemap.xml",
    "https://beyondzasya.com/en-site-sitemap.xml",
  ]);
  const lastmods = [...out.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].map((m) => m[1]);
  assert.deepEqual(lastmods.slice(0, 4), [
    "2026-07-01T10:00:00+00:00",
    "2026-07-01T10:00:00+00:00",
    "2026-07-02T10:00:00+00:00",
    "2026-07-02T10:00:00+00:00",
  ]);
});

test("addEnglishSitemaps adds only the site sitemap to an index without item sitemaps", () => {
  const index = "<sitemapindex><sitemap><loc>https://beyondzasya.com/author-sitemap.xml</loc></sitemap></sitemapindex>";
  assert.deepEqual(locsOf(addEnglishSitemaps(index, true)), ["https://beyondzasya.com/author-sitemap.xml", "https://beyondzasya.com/en-site-sitemap.xml"]);
});

const POSTS = `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
<url>
<loc>https://beyondzasya.com/heritage/with-english/</loc>
<lastmod>2026-07-01T10:00:00+00:00</lastmod>
<image:image><image:loc>https://beyondzasya.com/wp-content/uploads/2026/07/a.webp</image:loc></image:image>
</url>
<url><loc>https://beyondzasya.com/heritage/no-english/</loc></url>
<url><loc>https://beyondzasya.com/one-segment-post/</loc></url>
<url><loc>https://other.example/keep/</loc></url>
</urlset>`;

test("sitemapLocs lists the page locs of this site, not images or other origins", () => {
  assert.deepEqual(sitemapLocs(POSTS), [
    "https://beyondzasya.com/heritage/with-english/",
    "https://beyondzasya.com/heritage/no-english/",
    "https://beyondzasya.com/one-segment-post/",
  ]);
});

test("toEnglishSitemap keeps only the items with English, at their /en/ URLs, with images and dates as they were", () => {
  const out = toEnglishSitemap(POSTS, new Set(["https://beyondzasya.com/heritage/with-english/", "https://beyondzasya.com/one-segment-post/"]));
  assert.deepEqual(locsOf(out).filter((loc) => !loc.includes("/wp-content/")), [
    "https://beyondzasya.com/en/heritage/with-english/",
    "https://beyondzasya.com/en/one-segment-post/",
  ]);
  assert.ok(out.includes("<image:loc>https://beyondzasya.com/wp-content/uploads/2026/07/a.webp</image:loc>"));
  assert.ok(out.includes("<lastmod>2026-07-01T10:00:00+00:00</lastmod>"));
  assert.ok(!out.includes("no-english"));
  assert.ok(!out.includes("other.example"));
});

test("toEnglishSitemap with no English lists nothing", () => {
  assert.deepEqual(locsOf(toEnglishSitemap(POSTS, new Set())), []);
});

test("englishLocs keeps the locs that have English and counts the ones it could not tell", async () => {
  const answers: Record<string, boolean | null> = { a: true, b: false, c: null, d: true };
  const { withEnglish, unknown } = await englishLocs(Object.keys(answers), async (loc) => answers[loc]);
  assert.deepEqual([...withEnglish].sort(), ["a", "d"]);
  assert.equal(unknown, 1);
});

test("englishLocs looks up at most 8 locs at a time", async () => {
  let running = 0;
  let peak = 0;
  const locs = Array.from({ length: 30 }, (_, i) => `loc${i}`);
  const { withEnglish } = await englishLocs(locs, async () => {
    running += 1;
    peak = Math.max(peak, running);
    await new Promise((resolve) => setTimeout(resolve, 2));
    running -= 1;
    return true;
  });
  assert.equal(withEnglish.size, 30);
  assert.ok(peak > 1 && peak <= 8, `peak was ${peak}`);
});

test("englishSiteSitemap lists the app's own pages under /en/, and no search", () => {
  const locs = locsOf(englishSiteSitemap());
  for (const path of ["/en/", "/en/explore/", "/en/videos/", "/en/web-stories/", "/en/about/", "/en/contact/", "/en/privacy-policy/", "/en/vrat-katha/", "/en/news/", "/en/hindu-mythology/", "/en/hindu-mythology/temples/", "/en/weekly-vrat-katha/"]) {
    assert.ok(locs.includes(`https://beyondzasya.com${path}`), path);
  }
  assert.ok(locs.every((loc) => loc.startsWith("https://beyondzasya.com/en/")));
  assert.ok(!locs.some((loc) => loc.includes("search")));
  assert.equal(new Set(locs).size, locs.length);
});

test("only the English item sitemap names match the file pattern, and give the Rank Math file", () => {
  assert.equal(EN_ITEM_SITEMAP_FILE.exec("en-post-sitemap.xml")?.[1], "post-sitemap.xml");
  assert.equal(EN_ITEM_SITEMAP_FILE.exec("en-post-sitemap12.xml")?.[1], "post-sitemap12.xml");
  assert.equal(EN_ITEM_SITEMAP_FILE.exec("en-page-sitemap.xml")?.[1], "page-sitemap.xml");
  assert.equal(EN_ITEM_SITEMAP_FILE.exec("en-vrat-katha-sitemap2.xml")?.[1], "vrat-katha-sitemap2.xml");
  assert.equal(EN_ITEM_SITEMAP_FILE.test("post-sitemap.xml"), false);
  assert.equal(EN_ITEM_SITEMAP_FILE.test("en-author-sitemap.xml"), false);
  assert.equal(EN_ITEM_SITEMAP_FILE.test(EN_SITE_SITEMAP_FILE), false);
  assert.equal(EN_ITEM_SITEMAP_FILE.test("en-post-sitemap.xsl"), false);
});

test("addEnglishSitemaps lists only the site sitemap when no English item is reviewed", () => {
  const added = locsOf(addEnglishSitemaps(INDEX, false)).filter((loc) => /\/en-/.test(loc));
  assert.deepEqual(added, [`https://beyondzasya.com/${EN_SITE_SITEMAP_FILE}`]);
});

test("dropRedirected removes only the URLs that redirect", () => {
  const url = (loc: string) => `<url><loc>${loc}</loc></url>`;
  const xml = ["https://beyondzasya.com/legends/", "https://beyondzasya.com/", "https://beyondzasya.com/legends/a/", "https://other.example/legends/"].map(url).join("");
  assert.deepEqual(locsOf(dropRedirected(xml, { legends: "heritage/legends" })), [
    "https://beyondzasya.com/",
    "https://beyondzasya.com/legends/a/",
    "https://other.example/legends/",
  ]);
});
