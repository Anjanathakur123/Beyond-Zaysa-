import assert from "node:assert/strict";
import { test } from "node:test";
import { hindiLang } from "./text-lang.ts";

test("Hindi text on an English page is marked lang=hi; everything else is left alone", () => {
  assert.equal(hindiLang("शिव मंदिर", "en"), "hi");
  assert.equal(hindiLang("5 Historical Places: इतिहास", "en"), "hi");
  assert.equal(hindiLang("Shiva temple", "en"), undefined);
  assert.equal(hindiLang("शिव मंदिर", "hi"), undefined);
});
