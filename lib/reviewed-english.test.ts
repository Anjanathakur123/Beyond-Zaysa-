import assert from "node:assert/strict";
import { test } from "node:test";
import { isReviewedEnglish } from "./reviewed-english.ts";

test("isReviewedEnglish matches a path or a link, encoded or not, and nothing when the list is empty", () => {
  const reviewed = ["/temples/jakhu/", "/व्रत/"];
  assert.equal(isReviewedEnglish("https://beyondzasya.com/temples/jakhu/", reviewed), true);
  assert.equal(isReviewedEnglish("temples/jakhu", reviewed), true);
  assert.equal(isReviewedEnglish(`/${encodeURIComponent("व्रत")}/`, reviewed), true);
  assert.equal(isReviewedEnglish("/temples/", reviewed), false);
  assert.equal(isReviewedEnglish("/temples/jakhu/", []), false);
});
