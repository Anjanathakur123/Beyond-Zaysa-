import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanListenLead } from "./excerpt.ts";

test("drops the title, 'Listen Katha' and the repeated title (karva chauth)", () => {
  const title = "करवा चौथ व्रत कथा";
  const raw = "करवा चौथ व्रत कथा Listen Katha करवा चौथ व्रत कथा जब वीरावती विवाह योग्य हुई, तो उसका विवाह हुआ…";
  assert.equal(cleanListenLead(raw, title), "जब वीरावती विवाह योग्य हुई, तो उसका विवाह हुआ…");
});

test("handles a news excerpt that starts with the label (ugc supreme court)", () => {
  const title = "UGC Supreme Court: new rules";
  assert.equal(
    cleanListenLead("Listen Katha UGC Supreme Court: new rules The Supreme Court stayed the order.", title),
    "The Supreme Court stayed the order.",
  );
  assert.equal(cleanListenLead("UGC Supreme Court: new rules Listen Katha The court said…", title), "The court said…");
});

test("drops an SEO-title lead that differs from the post title", () => {
  assert.equal(
    cleanListenLead("शनि व्रत कथा Listen Katha शनि व्रत कथा राजा विक्रमादित्य ने सभी ग्रहों के लिए सिंहासन बनवाए।", "शनिवार व्रत कथा"),
    "राजा विक्रमादित्य ने सभी ग्रहों के लिए सिंहासन बनवाए।",
  );
  assert.ok(!/^listen katha/i.test(cleanListenLead("Listen Katha हरियाली अमावस्या बहुत पुरानी बात है।", "x")));
});

test("leaves a plain excerpt alone, even one that starts with the title", () => {
  assert.equal(cleanListenLead("  एकादशी का व्रत   कैसे रखें  ", "कुछ और"), "एकादशी का व्रत कैसे रखें");
  assert.equal(cleanListenLead("Jawala Ji Temple is in Kangra.", "Jawala Ji Temple"), "Jawala Ji Temple is in Kangra.");
  assert.equal(cleanListenLead("", "x"), "");
});
