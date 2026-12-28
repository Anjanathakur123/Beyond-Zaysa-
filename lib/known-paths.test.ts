import assert from "node:assert/strict";
import { test } from "node:test";
import { createKnownPaths, parseSnapshot, pathKey, probePath, serializeIndex, type Index } from "./known-paths.ts";

const idx = (keys: string[], lastPage: [string, number][] = []): Index => ({
  keys: new Set(keys),
  lastPage: new Map(lastPage),
});

const snapshot = idx(["/books/gurukul-vs-modern-education", "/about-us"], [["/news", 4]]);

/** A load that counts its calls and fails or succeeds on demand; `now` is a clock the test moves. */
function setup(opts: { snapshot?: Index | null; live?: Index; disk?: Index; probe?: (key: string) => Promise<boolean> } = {}) {
  const clock = { t: 1_000_000 };
  const state = { calls: 0, live: opts.live ?? (null as Index | null), written: [] as string[] };
  const persist = {
    read: () => (opts.disk ? serializeIndex(opts.disk) : undefined),
    write: (raw: string) => void state.written.push(raw),
  };
  const load = async () => {
    state.calls++;
    if (!state.live) throw new Error("WordPress is down");
    return state.live;
  };
  const kp = createKnownPaths({
    load,
    probe: opts.probe,
    snapshot: opts.snapshot === undefined ? snapshot : opts.snapshot,
    persist,
    now: () => clock.t,
  });
  return { kp, clock, state };
}

/** Lets background work (a refresh started without being awaited) finish. */
const settle = () => new Promise((r) => setImmediate(r));

const quiet = () => {
  const orig = console.error;
  console.error = () => {};
  return () => {
    console.error = orig;
  };
};

test("load fails with a snapshot: its posts exist and unknown paths are 404", async () => {
  const restore = quiet();
  try {
    const { kp } = setup();
    assert.equal(await kp.pathExists("/books/gurukul-vs-modern-education/"), true);
    assert.equal(await kp.pathExists("/no-such-post-qa/"), false);
    assert.equal(await kp.pathExists("/books/no-such-post-qa/"), false);
  } finally {
    restore();
  }
});

test("load fails with a snapshot: pagination follows its lastPage", async () => {
  const restore = quiet();
  try {
    const { kp } = setup();
    assert.equal(await kp.pathExists("/news/page/4/"), true);
    assert.equal(await kp.pathExists("/news/page/5/"), false);
    assert.equal(await kp.pathExists("/news/page/9999/"), false);
  } finally {
    restore();
  }
});

test("load fails with no snapshot: undecided (null)", async () => {
  const restore = quiet();
  try {
    const { kp } = setup({ snapshot: null });
    assert.equal(await kp.pathExists("/no-such-post-qa/"), null);
    assert.equal(await kp.pathExists("/news/page/2/"), null);
  } finally {
    restore();
  }
});

test("the live index wins over the snapshot when WordPress answers", async () => {
  const { kp } = setup({ live: idx(["/new-post"]) });
  assert.equal(await kp.pathExists("/new-post/"), true); // cold: a miss in the snapshot waits for the first build
  assert.equal(await kp.pathExists("/about-us/"), false); // only in the snapshot (deleted since the build)
  assert.equal(await kp.pathExists("/new-post/"), true); // only in the live index
});

test("a second call within the failure backoff doesn't ask WordPress again", async () => {
  const restore = quiet();
  try {
    const { kp, clock, state } = setup();
    assert.equal(await kp.pathExists("/about-us/"), true);
    assert.equal(state.calls, 1);
    await settle(); // the failed build starts the backoff
    clock.t += 29_000;
    assert.equal(await kp.pathExists("/missing/"), false);
    assert.equal(await kp.pathExists("/about-us/"), true);
    assert.equal(state.calls, 1);
    clock.t += 2_000; // backoff over: tries again
    await kp.pathExists("/about-us/");
    await settle();
    assert.equal(state.calls, 2);
  } finally {
    restore();
  }
});

test("the last good live index is used after the TTL expires and load then fails", async () => {
  const restore = quiet();
  try {
    const { kp, clock, state } = setup({ live: idx(["/only-live"]), snapshot: null });
    assert.equal(await kp.pathExists("/only-live/"), true);
    assert.equal(await kp.pathExists("/books/gurukul-vs-modern-education/"), false); // no snapshot in this test
    state.live = null;
    clock.t += 16 * 60 * 1000;
    assert.equal(await kp.pathExists("/only-live/"), true); // stale index served, refresh fails in background
    await new Promise((r) => setImmediate(r));
    clock.t += 1_000;
    assert.equal(await kp.pathExists("/only-live/"), true);
    assert.equal(await kp.pathExists("/nope/"), false);
  } finally {
    restore();
  }
});

test("markStale forces one rebuild before a miss is answered as 404", async () => {
  const { kp, clock, state } = setup({ live: idx(["/a"]), snapshot: null });
  assert.equal(await kp.pathExists("/a/"), true);
  assert.equal(state.calls, 1);
  clock.t += 1_000;
  assert.equal(await kp.pathExists("/b/"), false); // fresh index: no rebuild
  assert.equal(state.calls, 1);
  state.live = idx(["/a", "/b"]);
  kp.markStale();
  clock.t += 1_000;
  assert.equal(await kp.pathExists("/b/"), true);
  assert.equal(state.calls, 2);
});

test("a fresh index that misses a new post asks WordPress about that path, without a rebuild", async () => {
  const asked: string[] = [];
  const published = new Set<string>();
  const probe = async (key: string) => {
    asked.push(key);
    return published.has(key);
  };
  const { kp, clock, state } = setup({ live: idx(["/a"]), snapshot: null, probe });
  assert.equal(await kp.pathExists("/a/"), true);
  assert.equal(asked.length, 0); // a hit never probes
  published.add("/test");
  clock.t += 1_000;
  assert.equal(await kp.pathExists("/test/"), true); // published after the index was built, first visit works
  assert.equal(state.calls, 1); // no full rebuild
  assert.equal(await kp.pathExists("/test/"), true); // now in the index
  assert.deepEqual(asked, ["/test"]);
});

test("probe answers for an unknown path are reused briefly, then asked again", async () => {
  let asks = 0;
  const probe = async () => {
    asks++;
    return false;
  };
  const { kp, clock } = setup({ live: idx(["/a"]), snapshot: null, probe });
  await kp.pathExists("/a/");
  const [first, second] = await Promise.all([kp.pathExists("/nope/"), kp.pathExists("/nope/")]);
  assert.deepEqual([first, second, asks], [false, false, 1]); // concurrent misses share one probe
  clock.t += 5_000;
  assert.equal(await kp.pathExists("/nope/"), false);
  assert.equal(asks, 1); // still within the reuse window
  clock.t += 6_000;
  assert.equal(await kp.pathExists("/nope/"), false);
  assert.equal(asks, 2);
});

test("a failed probe answers 404, like the fresh index it stands in for", async () => {
  const restore = quiet();
  try {
    const probe = async (): Promise<boolean> => {
      throw new Error("WordPress is down");
    };
    const { kp } = setup({ live: idx(["/a"]), snapshot: null, probe });
    await kp.pathExists("/a/");
    assert.equal(await kp.pathExists("/b/"), false);
  } finally {
    restore();
  }
});

test("/en/<path> exists exactly where <path> does: home, static pages, archives, items and pagination", async () => {
  const { kp } = setup({ live: idx(["/books/gurukul", "/single-post", "/vrat-katha/ekadashi-vrat-katha/nirjala"], [["/news", 3], ["/web-stories", 2]]), snapshot: null });
  for (const path of [
    "/en/",
    "/en",
    "/en/about/",
    "/en/search/",
    "/en/web-stories/",
    "/en/web-stories/page/2/",
    "/en/heritage/",
    "/en/heritage/books/",
    "/en/news/",
    "/en/news/page/3/",
    "/en/weekly-vrat-katha/",
    "/en/books/gurukul/",
    "/en/single-post/",
    "/en/vrat-katha/ekadashi-vrat-katha/nirjala/",
  ]) {
    assert.equal(await kp.pathExists(path), true, path);
  }
  for (const path of ["/en/books/nope/", "/en/a/b/c/d/", "/en/_/_/_/", "/en/news/page/4/", "/en/news/page/1/", "/en/author/a/b/"]) {
    assert.equal(await kp.pathExists(path), false, path);
  }
});

test("/en/ has no twin of WordPress-served, route-handler or Hindi-only paths", async () => {
  const { kp } = setup({ live: idx(["/a"]), snapshot: null });
  for (const path of ["/en/web-stories/some-story/", "/en/category/news/", "/en/states-preview/", "/en/feed/", "/en/en/", "/en/en/a/"]) {
    assert.equal(await kp.pathExists(path), false, path);
  }
});

test("the proxy's internal segments are never public URLs", async () => {
  const { kp } = setup({ live: idx(["/a"]), snapshot: null });
  for (const path of ["/hi/", "/hi/about/", "/hi/a/", "/__404/", "/en/__404/", "/en/hi/about/"]) {
    assert.equal(await kp.pathExists(path), false, path);
  }
});

test("a new post is probed by its Hindi path when asked for under /en/", async () => {
  const asked: string[] = [];
  const probe = async (key: string) => {
    asked.push(key);
    return key === "/books/new-post";
  };
  const { kp } = setup({ live: idx(["/a"]), snapshot: null, probe });
  assert.equal(await kp.pathExists("/en/books/new-post/"), true);
  assert.deepEqual(asked, ["/books/new-post"]);
});

test("listing pages past the end are not probed", async () => {
  let asks = 0;
  const probe = async () => {
    asks++;
    return true;
  };
  const { kp } = setup({ live: idx(["/a"], [["/news", 2]]), snapshot: null, probe });
  await kp.pathExists("/a/");
  assert.equal(await kp.pathExists("/news/page/3/"), false);
  assert.equal(asks, 0);
});

test("/videos paging stays undecided", async () => {
  const { kp } = setup();
  assert.equal(await kp.pathExists("/videos/page/3/"), null);
});

test("parseSnapshot round-trips serializeIndex and rejects bad input", () => {
  const out = parseSnapshot(serializeIndex(snapshot));
  assert.ok(out);
  assert.deepEqual([...out.keys], [...snapshot.keys]);
  assert.deepEqual([...out.lastPage], [...snapshot.lastPage]);
  assert.equal(serializeIndex(idx(["/a"], [["/news", 2]])), '{"v":1,"keys":["/a"],"lastPage":[["/news",2]]}');
  assert.equal(parseSnapshot(undefined), null);
  assert.equal(parseSnapshot(""), null);
  assert.equal(parseSnapshot("{"), null);
  assert.equal(parseSnapshot('{"v":2}'), null);
});

test("pathKey decodes and lower-cases", () => {
  assert.equal(pathKey("/BOOKS/Gurukul/"), "/books/gurukul");
  assert.equal(pathKey("https://beyondzasya.com/a%20b/"), "/a b");
});

test("a cold start answers from the disk copy, which is newer than the snapshot", async () => {
  const restore = quiet();
  try {
    const { kp } = setup({ disk: idx(["/post-built-after"]) });
    assert.equal(await kp.pathExists("/post-built-after/"), true);
    assert.equal(await kp.pathExists("/books/gurukul-vs-modern-education/"), true); // snapshot still consulted
    assert.equal(await kp.pathExists("/nope/"), false);
  } finally {
    restore();
  }
});

test("a successful load saves the index", async () => {
  const { kp, state } = setup({ live: idx(["/a"]), snapshot: null });
  await kp.pathExists("/a/");
  assert.deepEqual(state.written, [serializeIndex(idx(["/a"]))]);
});

test("a miss after a publish signal, while WordPress is down, is undecided", async () => {
  const restore = quiet();
  try {
    const { kp, clock, state } = setup({ live: idx(["/a"]), snapshot: null });
    assert.equal(await kp.pathExists("/a/"), true);
    state.live = null;
    clock.t += 1_000;
    kp.markStale();
    clock.t += 1_000;
    assert.equal(await kp.pathExists("/just-published/"), null); // rebuild fails; may be the new post
    assert.equal(await kp.pathExists("/a/"), true);
  } finally {
    restore();
  }
});

test("a cold instance whose load never finishes answers from the fallbacks after the wait", async () => {
  const restore = quiet();
  try {
    const kp = createKnownPaths({ load: () => new Promise<Index>(() => {}), snapshot, coldWaitMs: 20 });
    assert.equal(await kp.pathExists("/about-us/"), true); // a hit doesn't wait
    const started = Date.now();
    assert.equal(await kp.pathExists("/nope/"), false);
    assert.ok(Date.now() - started < 500);
  } finally {
    restore();
  }
});

test("a post published after the build isn't 404ed by a new instance while WordPress is healthy", async () => {
  const live = idx(["/new-post"]);
  const load = async () => {
    await new Promise((r) => setTimeout(r, 50));
    return live;
  };
  const kp = createKnownPaths({ load, snapshot });
  assert.equal(await kp.pathExists("/new-post/"), true);
});

test("concurrent lookups share a single load", async () => {
  const { kp, state } = setup({ live: idx(["/a"]), snapshot: null });
  const answers = await Promise.all([kp.pathExists("/a/"), kp.pathExists("/b/"), kp.pathExists("/a/")]);
  assert.deepEqual(answers, [true, false, true]);
  assert.equal(state.calls, 1);
});

test("probePath finds a post at its permalink, a page at /<slug>, and not a post at another path", async (t) => {
  process.env.WORDPRESS_API_URL = "https://wp.example/wp-json/wp/v2";
  const urls: string[] = [];
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    const url = new URL(String(input));
    urls.push(url.pathname + url.search);
    const slug = url.searchParams.get("slug");
    const type = url.pathname.split("/").pop();
    if (type === "posts" && slug === "test") return Response.json([{ link: "https://beyondzasya.com/test/" }]);
    if (type === "pages" && slug === "about-us") return Response.json([{ id: 7 }]);
    return Response.json([]);
  });
  assert.equal(await probePath("/test"), true);
  assert.equal(await probePath("/about-us"), true);
  assert.equal(await probePath("/heritage/test"), false); // same slug, different permalink
  assert.equal(await probePath("/no-such-post"), false);
  assert.ok(urls.includes("/wp-json/wp/v2/posts?slug=test&_fields=link"), urls.join(" "));
});
