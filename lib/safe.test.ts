import { test } from "node:test";
import assert from "node:assert/strict";
import * as nodeModule from "node:module";

type Next = (s: string, c: unknown) => unknown;
// next has no "exports" map, so plain Node can't resolve the bare "next/navigation" that lib/safe.ts imports.
(nodeModule as unknown as { registerHooks(h: { resolve(s: string, c: unknown, n: Next): unknown }): void })
  .registerHooks({ resolve: (s, c, n) => n(s === "next/navigation" ? "next/navigation.js" : s, c) });
const { resolveWithin, safe, safeResult } = await import("./safe.ts");
const { notFound } = await import("next/navigation.js");

test("resolved data is ok", async () => {
  assert.deepEqual(await safeResult(Promise.resolve([1, 2])), { ok: true, data: [1, 2] });
});

test("an empty result is still ok, not a failure", async () => {
  assert.deepEqual(await safeResult(Promise.resolve([])), { ok: true, data: [] });
});

test("a rejection becomes ok:false", async (t) => {
  t.mock.method(console, "error", () => {});
  assert.deepEqual(await safeResult(Promise.reject(new Error("boom"))), { ok: false });
});

test("safe returns the fallback on rejection", async (t) => {
  t.mock.method(console, "error", () => {});
  assert.equal(await safe(Promise.reject(new Error("boom")), "fallback"), "fallback");
});

test("safe keeps an empty resolved value instead of the fallback", async () => {
  assert.deepEqual(await safe(Promise.resolve([]), null), []);
});

test("Next control-flow errors (notFound) are rethrown, not swallowed", async (t) => {
  t.mock.method(console, "error", () => {});
  let err: unknown;
  try {
    notFound();
  } catch (e) {
    err = e;
  }
  await assert.rejects(safeResult(Promise.reject(err)));
});

test("resolveWithin gives the value when it comes in time", async () => {
  const fetched: Promise<{ ok: true; data: number } | { ok: false }> = Promise.resolve({ ok: true, data: 1 });
  assert.deepEqual(await resolveWithin(fetched, 50, { ok: false }), { ok: true, data: 1 });
});

test("resolveWithin gives the fallback when the promise is too slow", async () => {
  const slow = new Promise((resolve) => setTimeout(() => resolve("late"), 200));
  const started = Date.now();
  assert.equal(await resolveWithin(slow, 20, "fallback"), "fallback");
  assert.ok(Date.now() - started < 150);
});
