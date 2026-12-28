import assert from "node:assert/strict";
import { test } from "node:test";
import { CATEGORY_ARCHIVE_HUBS, isCategoryArchivePath } from "./category-archives.ts";

test("every /category/ hub, and its pagination, is a Hindi-only archive path", () => {
  for (const from of Object.keys(CATEGORY_ARCHIVE_HUBS)) {
    assert.equal(isCategoryArchivePath(from.split("/")), true, from);
    assert.equal(isCategoryArchivePath([...from.split("/"), "page", "2"]), true, `${from}/page/2`);
  }
});

test("the hubs at their own paths are not /category/ archives (they have an English twin)", () => {
  for (const hub of Object.values(CATEGORY_ARCHIVE_HUBS)) assert.equal(isCategoryArchivePath(hub.split("/")), false, hub);
  assert.equal(isCategoryArchivePath(["news"]), false);
  assert.equal(isCategoryArchivePath(["heritage", "category"]), false);
});
