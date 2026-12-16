import assert from "node:assert/strict";
import { test } from "node:test";
import { createKnownPaths, parseSnapshot, pathKey, serializeIndex, type Index } from "./known-paths.ts";

const idx = (keys: string[], lastPage: [string, number][] = []): Index => ({
  keys: new Set(keys),
  lastPage: new Map(lastPage),
});

const snapshot = idx(["/books/gurukul-vs-modern-education", "/about-us"], [["/news", 4]]);

/** A load that counts its calls and fails or succeeds on demand; `now` is a clock the test moves. */
function setup(opts: { snapshot?: Index | null; live?: Index; disk?: Index } = {}) {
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
