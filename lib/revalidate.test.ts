import assert from "node:assert/strict";
import { test } from "node:test";
import { TAGS, bearerToken, englishTag, hasValidSecret, headTag, itemTag, itemTypeOf, parseSaveEvent, secretMatches, tagsForEvent } from "./revalidate.ts";

test("secretMatches accepts only the exact non-empty secret", () => {
  assert.equal(secretMatches("s3cret", "s3cret"), true);
  assert.equal(secretMatches("wrong", "s3cret"), false);
  assert.equal(secretMatches("", ""), false);
  assert.equal(secretMatches(null, "s3cret"), false);
  assert.equal(secretMatches("s3cret", undefined), false); // env var unset
  assert.equal(secretMatches("s3cret", ""), false);
});

test("bearerToken reads the Authorization header", () => {
  assert.equal(bearerToken("Bearer abc"), "abc");
  assert.equal(bearerToken("bearer abc"), "abc");
  assert.equal(bearerToken("Basic abc"), null);
  assert.equal(bearerToken(null), null);
});

test("a post save expires its item, head, list and permalink tags now and only the sitemaps in the background", () => {
  const ev = parseSaveEvent({ type: "post", slug: "Maa-Kali", link: "https://beyondzasya.com/gods/maa-kali/" });
  assert.ok(ev);
  const { immediate, background } = tagsForEvent(ev);
  assert.deepEqual(immediate, ["wp-posts:maa-kali", "wp-head:/gods/maa-kali", TAGS.postsList, TAGS.permalinks]);
  assert.deepEqual(background, [TAGS.sitemaps]);
});

test("a renamed item also expires its previous slug and path", () => {
  const ev = parseSaveEvent({
    type: "vrat-katha",
    slug: "new",
    link: "https://beyondzasya.com/vrat-katha/new/",
    old_slug: "old",
  });
  assert.ok(ev);
  const { immediate, background } = tagsForEvent(ev);
  assert.deepEqual(immediate, [
    "wp-vrat-katha:new",
    "wp-head:/vrat-katha/new",
    "wp-vrat-katha:old",
    "wp-head:/vrat-katha/old",
    TAGS.vratList,
    TAGS.permalinks,
  ]);
  assert.deepEqual(background, [TAGS.sitemaps]);
});

test("a page save expires the permalink index now and has no listing", () => {
  const ev = parseSaveEvent({ type: "page", slug: "about-us", link: "https://beyondzasya.com/about-us/" });
  assert.ok(ev);
  const { immediate, background } = tagsForEvent(ev);
  assert.deepEqual(immediate, ["wp-pages:about-us", "wp-head:/about-us", TAGS.permalinks]);
  assert.deepEqual(background, [TAGS.sitemaps]);
});

test("an empty link still expires the item tag", () => {
  const ev = parseSaveEvent({ type: "post", slug: "x", link: "" });
  assert.ok(ev);
  assert.deepEqual(tagsForEvent(ev).immediate, ["wp-posts:x", TAGS.postsList, TAGS.permalinks]);
});

test("unknown types, bad links and bad slugs are rejected", () => {
  assert.equal(parseSaveEvent({ type: "attachment", slug: "x", link: "" }), null);
  assert.equal(parseSaveEvent({ type: "web-story", slug: "x", link: "" }), null);
  assert.equal(parseSaveEvent({ type: "post", slug: "x", link: "not a url" }), null);
  assert.equal(parseSaveEvent({ type: "post", slug: "", link: "" }), null);
  assert.equal(parseSaveEvent({ type: "post", slug: "a".repeat(201) }), null);
  assert.equal(parseSaveEvent({ type: "post", slug: "x", old_slug: "" }), null);
  assert.equal(parseSaveEvent({ type: "post", slug: "x", link: `https://beyondzasya.com/${"a".repeat(2048)}` }), null);
  assert.equal(parseSaveEvent(null), null);
  assert.equal(parseSaveEvent("post"), null);
});

test("a Hindi slug is decoded so it matches the page's own decoded slug", () => {
  const encoded = encodeURIComponent("करवा-चौथ");
  assert.equal(itemTag("posts", encoded), "wp-posts:करवा-चौथ");
  assert.equal(itemTag("posts", encoded), itemTag("posts", "करवा-चौथ"));
  assert.equal(headTag(`/gods/${encoded}/`), headTag("/gods/करवा-चौथ"));
  const ev = parseSaveEvent({ type: "post", slug: encoded, link: `https://beyondzasya.com/gods/${encoded}/` });
  assert.ok(ev);
  assert.deepEqual(tagsForEvent(ev).immediate, ["wp-posts:करवा-चौथ", "wp-head:/gods/करवा-चौथ", TAGS.postsList, TAGS.permalinks]);
});

test("a tag over 256 characters falls back to a hash", () => {
  const tag = itemTag("posts", "a".repeat(300));
  assert.ok(tag.length <= 256);
  assert.match(tag, /^wp-posts:h-[0-9a-f]{16}$/);
  assert.equal(tag, itemTag("posts", "A".repeat(300)));
  assert.notEqual(tag, itemTag("posts", "a".repeat(301)));
  assert.match(headTag(`/${"b".repeat(300)}/`), /^wp-head:h-[0-9a-f]{16}$/);
});

test("englishTag is per item id, and is not one of the Hindi tags", () => {
  assert.equal(englishTag(123), "en-item:123");
  const ev = parseSaveEvent({ type: "post", slug: "maa-kali", link: "https://beyondzasya.com/gods/maa-kali/" });
  assert.ok(ev);
  const { immediate, background } = tagsForEvent(ev);
  assert.ok(![...immediate, ...background].includes(englishTag(123)));
});

test("itemTypeOf maps the webhook's type names to REST bases", () => {
  assert.equal(itemTypeOf("post"), "posts");
  assert.equal(itemTypeOf("vrat-katha"), "vrat-katha");
  assert.equal(itemTypeOf("page"), "pages");
});

test("hasValidSecret checks the bearer token against REVALIDATE_SECRET", () => {
  const saved = process.env.REVALIDATE_SECRET;
  try {
    process.env.REVALIDATE_SECRET = "s3cret";
    assert.equal(hasValidSecret("Bearer s3cret"), true);
    assert.equal(hasValidSecret("Bearer wrong"), false);
    assert.equal(hasValidSecret("s3cret"), false);
    assert.equal(hasValidSecret(null), false);
    delete process.env.REVALIDATE_SECRET;
    assert.equal(hasValidSecret("Bearer s3cret"), false);
  } finally {
    if (saved === undefined) delete process.env.REVALIDATE_SECRET;
    else process.env.REVALIDATE_SECRET = saved;
  }
});
