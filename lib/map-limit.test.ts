import assert from "node:assert/strict";
import { test } from "node:test";
import { mapLimit } from "./map-limit.ts";

test("every item is handled, with at most `limit` running at once", async () => {
  let running = 0;
  let peak = 0;
  const seen: number[] = [];
  await mapLimit(Array.from({ length: 20 }, (_, i) => i), 3, async (item) => {
    running += 1;
    peak = Math.max(peak, running);
    await new Promise((resolve) => setTimeout(resolve, 2));
    running -= 1;
    seen.push(item);
  });
  assert.equal(peak, 3);
  assert.deepEqual(seen.sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => i));
});

test("the first failure is thrown and no new item is started after it", async () => {
  const started: number[] = [];
  await assert.rejects(
    mapLimit([0, 1, 2, 3, 4, 5, 6, 7], 2, async (item) => {
      started.push(item);
      await new Promise((resolve) => setTimeout(resolve, 1));
      if (item === 1) throw new Error("boom");
    }),
    /boom/,
  );
  assert.ok(started.length < 8);
});

test("no items is fine", async () => {
  await mapLimit([], 4, async () => assert.fail("not called"));
});
