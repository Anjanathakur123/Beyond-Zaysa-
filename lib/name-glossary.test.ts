import assert from "node:assert/strict";
import { test } from "node:test";
import { hasKnownName, romanizeNames } from "./name-glossary.ts";

test("names are written in English letters, the rest of the text stays Hindi", () => {
  assert.equal(romanizeNames("गोलोक धाम कैसा है?"), "Golok Dham कैसा है?");
  assert.equal(romanizeNames("शिकारी देवी मंदिर: जहां छत बनते ही गिर जाती है।"), "Shikari Devi मंदिर: जहां छत बनते ही गिर जाती है।");
  assert.equal(romanizeNames("हिमाचल प्रदेश के मंडी जिले की चोटी"), "Himachal Pradesh के Mandi district की चोटी");
});

test("a longer name wins over a shorter one inside it", () => {
  assert.equal(romanizeNames("श्रीकृष्ण और कृष्ण"), "Shri Krishna और Krishna");
  assert.equal(romanizeNames("गोलोक में"), "Golok में");
});

test("a name inside a longer word is left alone", () => {
  assert.equal(romanizeNames("रामायण"), "Ramayana");
  assert.equal(romanizeNames("रामलीला"), "रामलीला");
  assert.equal(romanizeNames("शिवरात्रि"), "शिवरात्रि");
});

test("a name next to a danda or punctuation is still found", () => {
  assert.equal(romanizeNames("जय श्री राम।"), "जय Shri Ram।");
  assert.equal(romanizeNames("(राधा)"), "(Radha)");
});

test("words that are also common words are left alone outside their phrases", () => {
  assert.equal(romanizeNames("सब्जी मंडी और काली रात"), "सब्जी मंडी और काली रात");
});

test("hasKnownName finds a name and gives the same answer on every call", () => {
  assert.equal(hasKnownName("गोलोक धाम"), true);
  assert.equal(hasKnownName("गोलोक धाम"), true);
  assert.equal(hasKnownName("एक छोटा परिचय"), false);
});
