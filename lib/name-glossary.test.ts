import assert from "node:assert/strict";
import { test } from "node:test";
import { hasKnownName, romanizeNames } from "./name-glossary.ts";

test("names are written in English letters, the rest of the text stays Hindi", () => {
  assert.equal(romanizeNames("गोलोक धाम कैसा है?"), "Golok Dham कैसा है?");
  assert.equal(romanizeNames("शिकारी देवी मंदिर: जहां छत बनते ही गिर जाती है।"), "Shikari Devi Temple: जहां छत बनते ही गिर जाती है।");
  assert.equal(romanizeNames("हिमाचल प्रदेश के मंडी जिले की चोटी"), "Himachal Pradesh के Mandi district की चोटी");
});

test("a longer name wins over a shorter one inside it", () => {
  assert.equal(romanizeNames("श्रीकृष्ण और कृष्ण"), "Shri Krishna और Krishna");
  assert.equal(romanizeNames("गोलोक में"), "Golok में");
});

test("a name inside a longer word is left alone", () => {
  assert.equal(romanizeNames("रामायण"), "Ramayana");
  assert.equal(romanizeNames("रामलीला"), "रामलीला");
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

test("the words that belong to a name are written with it, and left alone elsewhere", () => {
  assert.equal(romanizeNames("कमरूनाग मंदिर: रहस्यों से भरा"), "Kamrunag Temple: रहस्यों से भरा");
  assert.equal(romanizeNames("हाटू माता मंदिर"), "Hatu Mata Temple");
  assert.equal(romanizeNames("माँ कालरात्रि की पूजा"), "Maa Kaalratri की पूजा");
  assert.equal(romanizeNames("श्रावण मास में भगवान विष्णु"), "Shravan month में Lord Vishnu");
  assert.equal(romanizeNames("मेरी माँ मंदिर गई"), "मेरी माँ मंदिर गई");
});

test("vrat katha titles need no translation at all", () => {
  assert.equal(romanizeNames("श्रावण पुत्रदा एकादशी"), "Shravan Putrada Ekadashi");
  assert.equal(romanizeNames("मासिक शिवरात्रि व्रत कथा"), "Masik Shivratri Vrat Katha");
  assert.equal(romanizeNames("जया एकादशी"), "Jaya Ekadashi");
});

test("a letter with a nukta is found in either Unicode form", () => {
  assert.equal(romanizeNames("कांग\u095Cा"), "Kangra");
  assert.equal(romanizeNames("कांग\u0921\u093Cा"), "Kangra");
});
