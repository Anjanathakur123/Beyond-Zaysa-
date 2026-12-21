import assert from "node:assert/strict";
import { test } from "node:test";
import { sanitizeWpHtml } from "./sanitize.ts";

test("drops <script>, onerror= and javascript: links from a post body", () => {
  const body =
    '<p>कथा <a href="javascript:alert(1)">यहाँ</a></p>' +
    '<script>alert("x")</script>' +
    '<img src="https://beyondzasya.com/wp-content/uploads/a.jpg" onerror="alert(2)" alt="a">' +
    '<a href="JaVaScRiPt:alert(3)">x</a><a href="  javascript:alert(4)">y</a>';
  const out = sanitizeWpHtml(body);
  assert.doesNotMatch(out, /<script/i);
  assert.doesNotMatch(out, /alert/);
  assert.doesNotMatch(out, /onerror/i);
  assert.doesNotMatch(out, /javascript:/i);
  assert.match(out, /<img src="https:\/\/beyondzasya.com\/wp-content\/uploads\/a.jpg" alt="a" \/>/);
});

test("drops other event handlers, data: URLs, forms and styles", () => {
  const out = sanitizeWpHtml(
    '<div onclick="x()" onmouseover="y()">a</div><a href="data:text/html,<b>">d</b></a>' +
      '<form action="https://evil.example"><input name="p"></form><style>body{display:none}</style>' +
      '<svg onload="z()"><path d="M0 0"></path></svg><object data="x.swf"></object><embed src="x">',
  );
  assert.doesNotMatch(out, /on(?:click|mouseover|load)/i);
  assert.doesNotMatch(out, /data:/);
  assert.doesNotMatch(out, /<(?:form|input|style|object|embed)/i);
  assert.doesNotMatch(out, /display:none/);
});

test("keeps only YouTube iframes", () => {
  const out = sanitizeWpHtml(
    '<iframe src="https://www.youtube.com/embed/abcdefghijk"></iframe><iframe src="https://evil.example/x"></iframe>',
  );
  assert.match(out, /youtube\.com\/embed\/abcdefghijk/);
  assert.doesNotMatch(out, /evil\.example/);
});

test("keeps article formatting, tables, the FAQ accordion and the video facade", () => {
  const html =
    '<h2 id="intro">परिचय</h2><p style="text-align:center;position:fixed">व्रत <strong>कथा</strong></p>' +
    '<figure class="wp-block-table"><table><tr><th colspan="2">a</th></tr><tr><td>b</td></tr></table></figure>' +
    '<div class="hz-faq"><details open><summary>Q?</summary><p>A</p></details></div>' +
    '<button type="button" class="hz-video" data-yt="abcdefghijk" data-title="t" aria-label="play">' +
    '<img src="https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg" alt="" loading="lazy" decoding="async">' +
    '<span class="hz-play"><svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="#2B1A0E"><path d="M8 5v14l11-7z"></path></svg></span></button>';
  const out = sanitizeWpHtml(html);
  assert.match(out, /<h2 id="intro">परिचय<\/h2>/);
  assert.doesNotMatch(out, /style=/);
  assert.match(out, /<th colspan="2">a<\/th>/);
  assert.match(out, /<details open>/);
  assert.match(out, /data-yt="abcdefghijk"/);
  assert.match(out, /<path d="M8 5v14l11-7z"/);
});

test("new-tab links get noopener noreferrer", () => {
  const out = sanitizeWpHtml('<a href="https://example.com" target="_blank">x</a>');
  assert.match(out, /rel="noopener noreferrer"/);
});

test("keeps only list-style-type on lists, so nested WordPress lists show no extra bullet", () => {
  assert.match(sanitizeWpHtml('<ul><li style="list-style-type: none;"><ul><li>a</li></ul></li></ul>'), /<li style="list-style-type: none">/);
  const mixed = sanitizeWpHtml('<ul><li style="list-style-type:none;color:red">a</li></ul>');
  assert.match(mixed, /<li style="list-style-type: none">/);
  assert.doesNotMatch(mixed, /color/);
  assert.doesNotMatch(sanitizeWpHtml('<p style="position:fixed">a</p>'), /style=/);
  assert.doesNotMatch(sanitizeWpHtml('<li style="list-style-type: url(x)">a</li>'), /style=/);
  assert.doesNotMatch(sanitizeWpHtml('<li style="color:red;background:url(javascript:alert(1))">a</li>'), /style=|javascript/);
});
