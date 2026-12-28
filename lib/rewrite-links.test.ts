import assert from "node:assert/strict";
import { test } from "node:test";
import { rewriteInternalLinks } from "./routes.ts";

const HTML = [
  '<a href="https://beyondzasya.com/temples/jawala-ji-temple/">a</a>',
  '<a href="/vrat-katha/somwar-vratkatha/">b</a>',
  '<a href="https://beyondzasya.com/wp-content/uploads/a.pdf">c</a>',
  '<a href="https://beyondzasya.com/web-stories/ram-navami/">d</a>',
  '<a href="https://beyondzasya.com/web-stories/">e</a>',
  '<a href="https://beyondzasya.com/category/mythology/">f</a>',
  '<a href="/feed/">g</a>',
  '<a href="https://example.com/x/">h</a>',
  '<a href="//cdn.example.com/x">i</a>',
  '<a href="#faq">j</a>',
].join("");

test("Hindi: beyondzasya.com links become local paths; nothing else changes", () => {
  const out = rewriteInternalLinks(HTML);
  assert.match(out, /href="\/temples\/jawala-ji-temple\/"/);
  assert.match(out, /href="\/vrat-katha\/somwar-vratkatha\/"/);
  assert.match(out, /href="https:\/\/beyondzasya.com\/wp-content\/uploads\/a.pdf"/);
  assert.match(out, /href="https:\/\/beyondzasya.com\/web-stories\/ram-navami\/"/);
});

test("English: internal and relative links get /en/, shared and external ones are left alone", () => {
  const out = rewriteInternalLinks(HTML, "en");
  assert.match(out, /href="\/en\/temples\/jawala-ji-temple\/"/);
  assert.match(out, /href="\/en\/vrat-katha\/somwar-vratkatha\/"/);
  assert.match(out, /href="\/en\/web-stories\/"/);
  assert.match(out, /href="https:\/\/beyondzasya.com\/wp-content\/uploads\/a.pdf"/);
  assert.match(out, /href="https:\/\/beyondzasya.com\/web-stories\/ram-navami\/"/);
  assert.match(out, /href="https:\/\/beyondzasya.com\/category\/mythology\/"/);
  assert.match(out, /href="\/feed\/"/);
  assert.match(out, /href="https:\/\/example.com\/x\/"/);
  assert.match(out, /href="\/\/cdn.example.com\/x"/);
  assert.match(out, /href="#faq"/);
});
