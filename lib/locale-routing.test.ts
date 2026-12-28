import assert from "node:assert/strict";
import { test } from "node:test";
import { routeFor } from "./locale-routing.ts";

test("a Hindi page is rewritten to its /hi/ route, with its query", () => {
  assert.deepEqual(routeFor("/", "", true), { kind: "rewrite", url: "/hi/" });
  assert.deepEqual(routeFor("/heritage/", "", true), { kind: "rewrite", url: "/hi/heritage/" });
  assert.deepEqual(routeFor("/search/", "?q=shiv", true), { kind: "rewrite", url: "/hi/search/?q=shiv" });
  assert.deepEqual(routeFor("/heritage/some-post/", "", null), { kind: "rewrite", url: "/hi/heritage/some-post/" });
});

test("an English page matches app/[lang] as it is", () => {
  assert.deepEqual(routeFor("/en/", "", true), { kind: "next" });
  assert.deepEqual(routeFor("/en/heritage/", "?x=1", true), { kind: "next" });
  assert.deepEqual(routeFor("/en/heritage/some-post/", "", null), { kind: "next" });
});

test("listing pages become ?page=<n> in their language, keeping the other params", () => {
  assert.deepEqual(routeFor("/heritage/page/2/", "", true), { kind: "rewrite", url: "/hi/heritage/?page=2" });
  assert.deepEqual(routeFor("/en/heritage/page/2/", "", true), { kind: "rewrite", url: "/en/heritage/?page=2" });
  assert.deepEqual(routeFor("/videos/page/3/", "?q=a", null), { kind: "rewrite", url: "/hi/videos/?q=a&page=3" });
  assert.deepEqual(routeFor("/web-stories/page/2/", "", true), { kind: "rewrite", url: "/hi/web-stories/?page=2" });
});

test("a path known not to exist is the 404 page of its language, with status 404", () => {
  assert.deepEqual(routeFor("/nope/", "", false), { kind: "rewrite", url: "/hi/__404/", status: 404 });
  assert.deepEqual(routeFor("/en/nope/", "", false), { kind: "rewrite", url: "/en/__404/", status: 404 });
  assert.deepEqual(routeFor("/heritage/page/999/", "", false), { kind: "rewrite", url: "/hi/__404/", status: 404 });
  assert.deepEqual(routeFor("/hi/about/", "", false), { kind: "rewrite", url: "/hi/__404/", status: 404 });
});

test("a single web story stays with WordPress (next.config.ts)", () => {
  assert.deepEqual(routeFor("/web-stories/some-story/", "", true), { kind: "next" });
});
