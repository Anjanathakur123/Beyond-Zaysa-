import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardHash,
  cardKey,
  itemKey,
  parseStoredCard,
  parseStoredItem,
  sourceHash,
  toEnglishFullPost,
  toStoredCard,
  toStoredItem,
} from "./english-content.ts";
import type { FullPost } from "./wordpress.ts";

const SOURCE = { title: "गोलोक धाम", excerpt: "एक छोटा परिचय", html: '<p class="a">पहला <strong>दूसरा</strong></p>' };

const HINDI: FullPost = {
  id: 7,
  slug: "golok-dham",
  title: "गोलोक धाम",
  excerpt: "एक छोटा परिचय",
  link: "https://beyondzasya.com/stories/golok-dham/",
  date: "2026-01-01T00:00:00",
  category: { name: "कथाएँ", slug: "stories" },
  image: { src: "https://beyondzasya.com/a.webp", width: 10, height: 10, alt: "" },
  parent: 0,
  content: "<p>हिंदी</p>",
  modified: "2026-01-02T00:00:00",
  hero: "https://beyondzasya.com/hero.webp",
  author: { name: "लेखक", slug: "lekhak" },
};

const item = () =>
  toStoredItem(HINDI, "posts", sourceHash(SOURCE), { title: "Golok Dham", excerpt: "A short intro", content: "<p>English</p>", engine: "test" }, "2026-01-03T00:00:00.000Z");

test("the source hash is 16 hex digits and stable", () => {
  assert.match(sourceHash(SOURCE), /^[0-9a-f]{16}$/);
  assert.equal(sourceHash(SOURCE), sourceHash({ ...SOURCE }));
});

test("a markup-only change keeps the hash", () => {
  const changed = { ...SOURCE, html: '<div id="x"><p>पहला   <b>दूसरा</b></p>\n</div>' };
  assert.equal(sourceHash(changed), sourceHash(SOURCE));
  assert.equal(sourceHash({ ...SOURCE, title: "  गोलोक   धाम " }), sourceHash(SOURCE));
});

test("a change to the title, excerpt or text flips the hash", () => {
  const base = sourceHash(SOURCE);
  assert.notEqual(sourceHash({ ...SOURCE, title: "गोलोक" }), base);
  assert.notEqual(sourceHash({ ...SOURCE, excerpt: "दूसरा परिचय" }), base);
  assert.notEqual(sourceHash({ ...SOURCE, html: "<p>पहला दूसरा तीसरा</p>" }), base);
});

test("moving text between title and excerpt flips the hash", () => {
  assert.notEqual(sourceHash({ title: "अ ब", excerpt: "", html: "" }), sourceHash({ title: "अ", excerpt: "ब", html: "" }));
});

test("the card hash depends on title and excerpt only", () => {
  assert.equal(cardHash(SOURCE), cardHash({ title: SOURCE.title, excerpt: SOURCE.excerpt }));
  assert.notEqual(cardHash(SOURCE), cardHash({ ...SOURCE, title: "और" }));
  assert.notEqual(cardHash(SOURCE), sourceHash(SOURCE));
});

test("keys are stable and carry the id and the hash", () => {
  assert.equal(itemKey(7, "0123456789abcdef"), "en/v1/item/7/0123456789abcdef.json");
  assert.equal(cardKey(7, "0123456789abcdef"), "en/v1/card/7/0123456789abcdef.json");
});

test("a stored item survives a round trip through JSON", () => {
  const stored = item();
  assert.deepEqual(parseStoredItem(JSON.parse(JSON.stringify(stored))), stored);
  assert.equal(stored.sourceHash, sourceHash(SOURCE));
  assert.equal(stored.slug, "golok-dham");
});

test("a stored card is the item's title and excerpt under the card hash", () => {
  const card = toStoredCard(item(), cardHash(SOURCE));
  assert.deepEqual(card, { v: 1, id: 7, cardHash: cardHash(SOURCE), title: "Golok Dham", excerpt: "A short intro" });
  assert.deepEqual(parseStoredCard(JSON.parse(JSON.stringify(card))), card);
});

test("malformed stored items are rejected", () => {
  const good = JSON.parse(JSON.stringify(item())) as Record<string, unknown>;
  const bad: unknown[] = [
    null,
    "text",
    [],
    {},
    { ...good, v: 2 },
    { ...good, id: "7" },
    { ...good, id: 0 },
    { ...good, type: "movies" },
    { ...good, slug: "" },
    { ...good, sourceHash: "XYZ" },
    { ...good, sourceHash: "0123456789ABCDEF" },
    { ...good, title: "  " },
    { ...good, excerpt: 5 },
    { ...good, content: null },
    { ...good, engine: "" },
    { ...good, translatedAt: undefined },
  ];
  for (const json of bad) assert.equal(parseStoredItem(json), null, JSON.stringify(json));
  assert.deepEqual(parseStoredItem({ ...good, excerpt: "", content: "" })?.content, "");
});

test("malformed stored cards are rejected", () => {
  const good = { v: 1, id: 7, cardHash: "0123456789abcdef", title: "T", excerpt: "" };
  assert.ok(parseStoredCard(good));
  for (const json of [null, [], { ...good, v: 0 }, { ...good, id: -1 }, { ...good, cardHash: "short" }, { ...good, title: "" }, { ...good, excerpt: undefined }]) {
    assert.equal(parseStoredCard(json), null, JSON.stringify(json));
  }
});

test("the English post keeps the Hindi item's own data and swaps title, excerpt and body", () => {
  const english = toEnglishFullPost(HINDI, item());
  assert.equal(english.title, "Golok Dham");
  assert.equal(english.excerpt, "A short intro");
  assert.equal(english.content, "<p>English</p>");
  assert.deepEqual({ ...english, title: HINDI.title, excerpt: HINDI.excerpt, content: HINDI.content }, HINDI);
});

test("a stored item changed by hand is cleaned on the way in: no event handlers or script addresses reach the page", () => {
  const tampered = {
    ...JSON.parse(JSON.stringify(item())),
    content: '<p>Text</p><img src="a.webp" onerror="alert(1)" alt="x"><a href="javascript:alert(1)">link</a><script>alert(2)</script>',
  };
  const content = parseStoredItem(tampered)?.content ?? "";
  assert.equal(content, '<p>Text</p><img src="a.webp" alt="x"><a>link</a>');
  assert.doesNotMatch(content, /onerror|javascript:|<script/i);
});

test("cardHash is the same however long WordPress cuts an automatic excerpt, and changes with its opening words", () => {
  const words = Array.from({ length: 55 }, (_, i) => `शब्द${i}`);
  const card = (excerpt: string) => cardHash({ title: "शीर्षक", excerpt });
  assert.equal(card(words.slice(0, 25).join(" ")), card(`${words.join(" ")}…`));
  assert.notEqual(card(words.join(" ")), card(["नया", ...words].join(" ")));
});
