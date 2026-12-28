import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as nodeModule from "node:module";
import { afterEach, beforeEach, test } from "node:test";
import type { TestContext } from "node:test";

type Next = (specifier: string, context: unknown) => unknown;
type Hooks = { resolve(specifier: string, context: unknown, next: Next): unknown };
type Life = { stale: number; revalidate: number; expire: number };

/** What the code under test told next/cache. */
const calls = { tags: [] as string[], lives: [] as Life[], revalidated: [] as [string, unknown][], after: [] as (() => unknown)[] };
Object.assign(globalThis, { __nextCacheCalls: calls });
const nextCacheStub =
  "data:text/javascript," +
  encodeURIComponent(`const c = globalThis.__nextCacheCalls;
    export const cacheTag = (...t) => void c.tags.push(...t);
    export const cacheLife = (l) => void c.lives.push(l);
    export const revalidateTag = (t, p) => void c.revalidated.push([t, p]);`);
const nextServerStub =
  "data:text/javascript," +
  encodeURIComponent(`const c = globalThis.__nextCacheCalls;
    export const after = (task) => void c.after.push(task);`);
const vercelBlobStub = 'data:text/javascript,export const put = async () => { throw new Error("no Blob in tests"); };';
const nextConstantsStub = 'data:text/javascript,export const PHASE_PRODUCTION_BUILD = "phase-production-build";';

// Plain Node can't run next/cache or next/server outside a Next server, nor import next/constants by name, nor resolve
// "@/..." and extensionless imports; @vercel/blob is stubbed so no test can write to a store.
(nodeModule as unknown as { registerHooks(h: Hooks): void }).registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/cache") return { url: nextCacheStub, shortCircuit: true };
    if (specifier.startsWith("@/")) return next(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
    if (specifier === "@vercel/blob") return { url: vercelBlobStub, shortCircuit: true };
    if (specifier === "next/server") return { url: nextServerStub, shortCircuit: true };
    if (specifier === "next/constants") return { url: nextConstantsStub, shortCircuit: true };
    // next has no "exports" map, so the bare name lib/safe.ts imports needs its file name.
    if (specifier === "next/navigation") return next("next/navigation.js", context);
    // Only this app's own .ts files leave out the extension; next's CommonJS files require theirs as they are.
    const fromTs = (context as { parentURL?: string }).parentURL?.endsWith(".ts") ?? false;
    return next(fromTs && /^\.\/[\w/-]+$/.test(specifier) ? `${specifier}.ts` : specifier, context);
  },
});
process.env.WORDPRESS_API_URL = "https://wp.example/wp-json/wp/v2";
const { getSeoHead, seoMetadata } = await import("./seo.ts");
const { getAllLinks, getAuthorBySlug } = await import("./wordpress.ts");
const { POST } = await import("../app/api/revalidate/route.ts");
const { default: nextConfig } = await import("../next.config.ts");

/** The contract: a head is re-read about every 6 hours, a failed read after 5 minutes, and nothing lives past 30 days. */
const THIRTY_DAYS = 30 * 24 * 3600;
const LONG_LIFE = { stale: 3600, revalidate: 21600, expire: THIRTY_DAYS };
const RETRY_LIFE = { stale: 300, revalidate: 300, expire: THIRTY_DAYS };

const originalSecret = process.env.REVALIDATE_SECRET;

beforeEach(() => {
  calls.tags = [];
  calls.lives = [];
  calls.revalidated = [];
  calls.after = [];
});

afterEach(() => {
  if (originalSecret === undefined) delete process.env.REVALIDATE_SECRET;
  else process.env.REVALIDATE_SECRET = originalSecret;
});

function stubFetch(t: TestContext, handler: (url: URL) => Response | Promise<Response>) {
  t.mock.method(globalThis, "fetch", async (input: unknown) => handler(new URL(String(input))));
}

function quiet(t: TestContext) {
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "error", () => {});
}

/** Rank Math's answer: the head HTML wrapped the way the headless endpoint returns it. */
function rankMath(head: string): Response {
  return Response.json({ success: true, head });
}

const REAL_HEAD =
  '<title>Maa Kali | Beyond Zasya</title><meta name="description" content="About Maa Kali." />' +
  '<link rel="canonical" href="https://wp.example/gods/maa-kali/" />';
// Rank Math leaves the canonical out of a noindexed page's head; og:url is still the page's URL.
const NOINDEX_HEAD =
  '<title>Ekadashi | Beyond Zasya</title><meta name="description" content="About Ekadashi." />' +
  '<meta name="robots" content="nofollow, noindex"/><meta property="og:type" content="article" />' +
  '<meta property="og:url" content="https://wp.example/vrat-katha/ekadashi/" />' +
  '<script type="application/ld+json" class="rank-math-schema">{"@id":"https:\\/\\/wp.example\\/vrat-katha\\/ekadashi\\/"}</script>';
// Rank Math's answer for a URL WordPress doesn't have: a title and og tags, but neither a canonical nor og:url.
const NO_HEAD =
  '<title>Page not found - Beyond Zasya</title><meta name="robots" content="follow, noindex"/>' +
  '<meta property="og:type" content="article" /><meta property="og:title" content="Page not found - Beyond Zasya" />';

function save(body: string, authorization?: string) {
  return POST(new Request("https://site.example/api/revalidate/", { method: "POST", body, headers: authorization ? { authorization } : {} }));
}

/** Tags the webhook expired at once (the immediate ones) for this save. */
function expiredNow(): string[] {
  return calls.revalidated.filter(([, profile]) => typeof profile === "object").map(([tag]) => tag);
}

/* ------------------------------------------------------------------ */
/* A save reaches the tag the head read really set                     */
/* ------------------------------------------------------------------ */

const HINDI = encodeURIComponent("करवा-चौथ");
for (const path of ["/gods/maa-kali/", `/gods/${HINDI}/`, "/"]) {
  test(`a save expires the tag getSeoHead put on ${path}`, async (t) => {
    quiet(t);
    process.env.REVALIDATE_SECRET = "s3cret";
    stubFetch(t, () => rankMath(REAL_HEAD));
    await getSeoHead(`https://wp.example${path}`);
    // The mu-plugin sends the permalink as WordPress writes it; its percent-escapes can differ in case.
    const link = `https://beyondzasya.com${path.replace(/%[0-9A-F]{2}/g, (m) => m.toLowerCase())}`;
    const res = await save(JSON.stringify({ type: "post", slug: "x", link }), "Bearer s3cret");
    assert.equal(res.status, 200);
    const expired = expiredNow();
    assert.ok(calls.tags.includes("wordpress-head"), "keeps the broad tag");
    assert.ok(
      calls.tags.some((tag) => tag !== "wordpress-head" && expired.includes(tag)),
      `head tags ${JSON.stringify(calls.tags)} vs expired ${JSON.stringify(expired)}`,
    );
  });
}

/* ------------------------------------------------------------------ */
/* A failed read is not cached like an answer                          */
/* ------------------------------------------------------------------ */

const failedReads: [string, (t: TestContext) => void][] = [
  ["network error", (t) => stubFetch(t, () => { throw new Error("down"); })],
  ["HTTP 500", (t) => stubFetch(t, () => new Response("boom", { status: 500 }))],
  ["invalid JSON", (t) => stubFetch(t, () => new Response("<html>maintenance</html>", { status: 200 }))],
  ["an unexpected shape", (t) => stubFetch(t, () => Response.json({ success: true }))],
];
for (const [name, arrange] of failedReads) {
  test(`a failed head read (${name}) returns null with the short lifetime`, async (t) => {
    arrange(t);
    assert.equal(await getSeoHead("https://wp.example/a/"), null);
    assert.deepEqual(calls.lives, [RETRY_LIFE]);
  });
}

test("a head Rank Math returns is cached for the long lifetime", async (t) => {
  stubFetch(t, () => rankMath(REAL_HEAD));
  const head = await getSeoHead("https://wp.example/gods/maa-kali/");
  assert.equal(head?.metadata.alternates?.canonical, "https://beyondzasya.com/gods/maa-kali/");
  assert.deepEqual(calls.lives, [LONG_LIFE]);
});

test("a noindexed page keeps its own head, with public URLs and no made-up canonical", async (t) => {
  stubFetch(t, () => rankMath(NOINDEX_HEAD));
  const wpUrl = "https://wp.example/vrat-katha/ekadashi/";
  const head = await getSeoHead(wpUrl);
  assert.deepEqual(calls.lives, [LONG_LIFE]);
  assert.equal(head?.description, "About Ekadashi.");
  assert.deepEqual(head?.jsonLd, ['{"@id":"https:\\/\\/beyondzasya.com\\/vrat-katha\\/ekadashi\\/"}']);
  const metadata = await seoMetadata("/vrat-katha/ekadashi/", { title: "fallback" }, wpUrl);
  assert.equal(metadata.robots, "nofollow, noindex");
  assert.deepEqual(metadata.title, { absolute: "Ekadashi | Beyond Zasya" });
  assert.equal(metadata.description, "About Ekadashi.");
  assert.equal(metadata.openGraph?.url, "https://beyondzasya.com/vrat-katha/ekadashi/");
  assert.equal(metadata.alternates, undefined);
});

test("WordPress answering with no head for the URL is a real answer: null with the long lifetime", async (t) => {
  stubFetch(t, () => rankMath(NO_HEAD));
  assert.equal(await getSeoHead("https://wp.example/nope/"), null);
  assert.deepEqual(calls.lives, [LONG_LIFE]);
});

/* ------------------------------------------------------------------ */
/* The webhook                                                         */
/* ------------------------------------------------------------------ */

test("a missing, wrong or blank secret gives 401 and revalidates nothing", async (t) => {
  quiet(t);
  const body = JSON.stringify({ type: "post", slug: "x" });
  process.env.REVALIDATE_SECRET = "s3cret";
  assert.equal((await save(body)).status, 401);
  assert.equal((await save(body, "Bearer nope")).status, 401);
  process.env.REVALIDATE_SECRET = "";
  assert.equal((await save(body, "Bearer s3cret")).status, 401);
  assert.equal((await save(body, "Bearer ")).status, 401);
  assert.deepEqual(calls.revalidated, []);
});

test("invalid JSON and an invalid event give 400 and revalidate nothing", async (t) => {
  quiet(t);
  process.env.REVALIDATE_SECRET = "s3cret";
  assert.equal((await save("{not json", "Bearer s3cret")).status, 400);
  assert.equal((await save(JSON.stringify({ type: "attachment", slug: "x" }), "Bearer s3cret")).status, 400);
  assert.equal((await save(JSON.stringify({ type: "post", slug: "" }), "Bearer s3cret")).status, 400);
  assert.deepEqual(calls.revalidated, []);
});

const NOW = { expire: 0 };
const saveCases: [string, object, [string, unknown][]][] = [
  [
    "post",
    { type: "post", slug: "maa-kali", link: "https://beyondzasya.com/gods/maa-kali/" },
    [
      ["wp-posts:maa-kali", NOW],
      ["wp-head:/gods/maa-kali", NOW],
      ["wordpress-posts", NOW],
      ["wordpress-permalinks", NOW],
      ["wordpress-sitemaps", "max"],
    ],
  ],
  [
    "vrat-katha",
    { type: "vrat-katha", slug: "ganesh-vrat", link: "https://beyondzasya.com/vrat-katha/ganesh-vrat/" },
    [
      ["wp-vrat-katha:ganesh-vrat", NOW],
      ["wp-head:/vrat-katha/ganesh-vrat", NOW],
      ["wordpress-vrat-katha", NOW],
      ["wordpress-permalinks", NOW],
      ["wordpress-sitemaps", "max"],
    ],
  ],
  [
    "page",
    { type: "page", slug: "about-us", link: "https://beyondzasya.com/about-us/" },
    [
      ["wp-pages:about-us", NOW],
      ["wp-head:/about-us", NOW],
      ["wordpress-permalinks", NOW],
      ["wordpress-sitemaps", "max"],
    ],
  ],
];
for (const [name, event, expected] of saveCases) {
  test(`a ${name} save revalidates exactly its tags with the right profiles`, async (t) => {
    quiet(t);
    process.env.REVALIDATE_SECRET = "s3cret";
    const res = await save(JSON.stringify(event), "Bearer s3cret");
    assert.equal(res.status, 200);
    assert.deepEqual(calls.revalidated, expected);
    assert.deepEqual(await res.json(), { ok: true, revalidated: expected.map(([tag]) => tag) });
  });
}

test("a valid save schedules the English translation after the answer, once; refused and invalid saves schedule none", async (t) => {
  quiet(t);
  process.env.REVALIDATE_SECRET = "s3cret";
  await save(JSON.stringify({ type: "post", slug: "x" }), "Bearer nope");
  await save("{not json", "Bearer s3cret");
  await save(JSON.stringify({ type: "attachment", slug: "x" }), "Bearer s3cret");
  assert.equal(calls.after.length, 0);
  assert.equal((await save(JSON.stringify({ type: "post", slug: "x" }), "Bearer s3cret")).status, 200);
  assert.equal(calls.after.length, 1);
});

test("the scheduled translation does nothing, and reaches no server, when Cloudflare or Blob is not configured", async (t) => {
  quiet(t);
  const names = ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_AI_TOKEN", "BLOB_READ_WRITE_TOKEN", "ENGLISH_BLOB_BASE_URL"];
  const saved = names.map((name) => process.env[name]);
  names.forEach((name) => delete process.env[name]);
  try {
    process.env.REVALIDATE_SECRET = "s3cret";
    const fetchCalls: unknown[] = [];
    t.mock.method(globalThis, "fetch", async (input: unknown) => void fetchCalls.push(input));
    await save(JSON.stringify({ type: "post", slug: "x" }), "Bearer s3cret");
    assert.deepEqual(await calls.after[0](), {
      status: "skipped",
      missing: ["BLOB_READ_WRITE_TOKEN", "ENGLISH_BLOB_BASE_URL", "CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_AI_TOKEN"],
    });
    assert.equal(fetchCalls.length, 0);
  } finally {
    names.forEach((name, i) => {
      if (saved[i] === undefined) delete process.env[name];
      else process.env[name] = saved[i];
    });
  }
});

/* ------------------------------------------------------------------ */
/* Link and author readers                                             */
/* ------------------------------------------------------------------ */

const REST_TYPE = (url: URL) => url.pathname.split("/").pop();

test("getAllLinks follows X-WP-TotalPages over 3 pages of posts", async (t) => {
  stubFetch(t, (url) => {
    const type = REST_TYPE(url);
    return Response.json([{ link: `${type}-${url.searchParams.get("page")}` }], {
      headers: { "x-wp-totalpages": type === "posts" ? "3" : "1" },
    });
  });
  assert.deepEqual(
    (await getAllLinks()).map((l) => l.link),
    ["posts-1", "posts-2", "posts-3", "vrat-katha-1", "pages-1"],
  );
});

test("getAllLinks keeps the other types when one fails", async (t) => {
  quiet(t);
  stubFetch(t, (url) =>
    REST_TYPE(url) === "vrat-katha" ? new Response("no", { status: 403 }) : Response.json([{ link: REST_TYPE(url) }]),
  );
  assert.deepEqual(await getAllLinks(), [
    { type: "posts", link: "posts" },
    { type: "pages", link: "pages" },
  ]);
});

test("getAllLinks rejects when every type fails", async (t) => {
  quiet(t);
  stubFetch(t, () => new Response("no", { status: 403 }));
  await assert.rejects(getAllLinks(), /links unavailable/);
});

test("getAuthorBySlug throws on a non-array answer instead of reading it as no author", async (t) => {
  stubFetch(t, () => Response.json({ code: "rest_no_route", message: "No route was found" }));
  await assert.rejects(getAuthorBySlug("anjana"), /Unexpected answer/);
});

test("getAuthorBySlug returns null for an empty list and the author for a match", async (t) => {
  stubFetch(t, (url) =>
    url.searchParams.get("slug") === "anjana"
      ? Response.json([{ id: 7, name: "Anjana", slug: "anjana", description: "<p>Writer</p>" }])
      : Response.json([]),
  );
  assert.equal(await getAuthorBySlug("nobody"), null);
  assert.deepEqual(await getAuthorBySlug("anjana"), { id: 7, name: "Anjana", slug: "anjana", bio: "Writer" });
});

/* ------------------------------------------------------------------ */
/* Where cached answers are stored                                     */
/* ------------------------------------------------------------------ */

test("only the build-time and free-text readers stay out of the shared cache", () => {
  const plain = ["wordpress", "seo", "smriti", "youtube", "analytics"].flatMap((file) => {
    const source = readFileSync(new URL(`./${file}.ts`, import.meta.url), "utf8");
    return source.split(/^(?:export )?async function /m).filter((fn) => /^ {2}"use cache";/m.test(fn)).map((fn) => fn.match(/^\w+/)?.[0]);
  });
  assert.deepEqual(plain, ["getAllLinks", "searchContent"]);
});

/* ------------------------------------------------------------------ */
/* Redirects                                                           */
/* ------------------------------------------------------------------ */

test("WordPress's most-popular page redirects to the popular sort", async () => {
  const redirects = await (await nextConfig("phase-production-server")).redirects?.();
  assert.deepEqual(
    redirects?.find((r) => r.source === "/explore/most-popular/"),
    { source: "/explore/most-popular/", destination: "/explore/?sort=popular", statusCode: 301 },
  );
});
