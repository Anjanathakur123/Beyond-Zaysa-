import assert from "node:assert/strict";
import { test } from "node:test";
import { fromEnglishPath, isEnglishPath, isSearchPath, localHref, stripLangPrefix, toEnglishPath } from "./english-path.ts";

test("isEnglishPath is true for /en and anything under /en/ only", () => {
  assert.equal(isEnglishPath("/en"), true);
  assert.equal(isEnglishPath("/en/"), true);
  assert.equal(isEnglishPath("/en/heritage/post/"), true);
  assert.equal(isEnglishPath("/english/"), false);
  assert.equal(isEnglishPath("/heritage/en/"), false);
  assert.equal(isEnglishPath("/"), false);
});

test("toEnglishPath adds the prefix and a trailing slash", () => {
  assert.equal(toEnglishPath("/a/b"), "/en/a/b/");
  assert.equal(toEnglishPath("/a/b/"), "/en/a/b/");
  assert.equal(toEnglishPath("a"), "/en/a/");
  assert.equal(toEnglishPath("/"), "/en/");
});

test("fromEnglishPath is the inverse of toEnglishPath", () => {
  assert.equal(fromEnglishPath("/en/a/b/"), "/a/b/");
  assert.equal(fromEnglishPath("/en/a"), "/a/");
  assert.equal(fromEnglishPath("/en/"), "/");
  assert.equal(fromEnglishPath("/a/b"), "/a/b/");
  assert.equal(fromEnglishPath(toEnglishPath("/x/y")), "/x/y/");
});

test("stripLangPrefix drops the hi or en segment only", () => {
  assert.equal(stripLangPrefix("/hi/heritage/"), "/heritage/");
  assert.equal(stripLangPrefix("/en/heritage/x/"), "/heritage/x/");
  assert.equal(stripLangPrefix("/hi/"), "/");
  assert.equal(stripLangPrefix("/en"), "/");
  assert.equal(stripLangPrefix("/heritage/"), "/heritage/");
  assert.equal(stripLangPrefix("/hindu-mythology/"), "/hindu-mythology/");
  assert.equal(stripLangPrefix("/english/"), "/english/");
  assert.equal(stripLangPrefix("/"), "/");
});

test("localHref prefixes internal paths for English and leaves Hindi alone", () => {
  assert.equal(localHref("/heritage/", "hi"), "/heritage/");
  assert.equal(localHref("/heritage/", "en"), "/en/heritage/");
  assert.equal(localHref("/", "en"), "/en/");
  assert.equal(localHref("/explore/?sort=popular", "en"), "/en/explore/?sort=popular");
  assert.equal(localHref("/search/", "en"), "/en/search/");
  assert.equal(localHref("/web-stories/", "en"), "/en/web-stories/");
  assert.equal(localHref("/web-stories/page/2/", "en"), "/en/web-stories/page/2/");
});

test("localHref leaves shared, external and already English links as they are", () => {
  for (const href of [
    "/wp-content/uploads/a.jpg",
    "/web-stories/some-story/",
    "/feed/",
    "/feed",
    "/category/news/",
    "/en/heritage/",
    "/en/",
    "https://www.youtube.com/x",
    "//cdn.example.com/a.js",
    "#main",
    "mailto:a@b.c",
  ]) {
    assert.equal(localHref(href, "en"), href, href);
  }
});

test("isSearchPath is true for the Hindi search page only", () => {
  assert.equal(isSearchPath("/search/"), true);
  assert.equal(isSearchPath("/search"), true);
  assert.equal(isSearchPath("/en/search/"), false);
  assert.equal(isSearchPath("/search/page/2/"), false);
  assert.equal(isSearchPath("/searching/"), false);
});
