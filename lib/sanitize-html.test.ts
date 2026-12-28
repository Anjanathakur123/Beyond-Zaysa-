import assert from "node:assert/strict";
import { test } from "node:test";
import { stripActiveContent } from "./sanitize-html.ts";

test("normal article markup is left unchanged", () => {
  const html =
    '<h2 id="toc-1">Heading</h2><p class="intro">Read <a href="/heritage/post/" title="a > b">this</a> and <a href="https://example.com/?a=1&amp;b=2">that</a>.</p>' +
    '<figure><img src="https://beyondzasya.com/wp-content/uploads/a.webp" alt="one" width="10"></figure><button type="button" data-yt="abc">Play</button>' +
    "<p>Fine: online, only one, once.</p>";
  assert.equal(stripActiveContent(html), html);
});

test("script elements are removed, with their content", () => {
  assert.equal(stripActiveContent("<p>a</p><script>alert(1)</script><p>b</p>"), "<p>a</p><p>b</p>");
  assert.equal(stripActiveContent('<p>a</p><SCRIPT type="text/javascript">x()</SCRIPT >'), "<p>a</p>");
  assert.equal(stripActiveContent('<p>a</p><script src="https://evil.example/x.js"/><p>b</p>'), "<p>a</p><p>b</p>");
  assert.equal(stripActiveContent("<p>a</p><script>never closed"), "<p>a</p>never closed");
});

test("a script tag rebuilt out of pieces is removed too", () => {
  assert.doesNotMatch(stripActiveContent("<scr<script></script>ipt>alert(1)</scr<script></script>ipt>"), /<script/i);
});

test("on* attributes are removed, quoted or not", () => {
  assert.equal(stripActiveContent('<img src="a.webp" onerror="alert(1)" alt="x">'), '<img src="a.webp" alt="x">');
  assert.equal(stripActiveContent("<p onclick='go()' class=\"a\">t</p>"), '<p class="a">t</p>');
  assert.equal(stripActiveContent("<p onmouseover=go() class=\"a\">t</p>"), '<p class="a">t</p>');
  assert.equal(stripActiveContent('<a href="/x/"onfocus="go()">t</a>'), '<a href="/x/">t</a>');
  assert.equal(stripActiveContent('<p ONCLICK = "go()">t</p>'), "<p>t</p>");
  assert.doesNotMatch(stripActiveContent('<svg/onload=alert(1)><p>x</p>'), /onload/i);
});

test("javascript:, vbscript: and data:text/html addresses are removed, however they are written", () => {
  for (const attr of [
    'href="javascript:alert(1)"',
    "href='JavaScript:alert(1)'",
    'href=" java\tscript:alert(1)"',
    'href="&#106;avascript:alert(1)"',
    'href="jav&#x61;script&colon;alert(1)"',
    "href=javascript:alert(1)",
    'src="vbscript:msgbox(1)"',
    'xlink:href="javascript:alert(1)"',
    'action="javascript:alert(1)"',
    'formaction="javascript:alert(1)"',
    'href="data:text/html;base64,PHNjcmlwdD4="',
  ]) {
    const out = stripActiveContent(`<a ${attr} class="k">t</a>`);
    assert.equal(out, '<a class="k">t</a>', attr);
  }
});

test("other addresses and data: images stay", () => {
  const html = '<a href="mailto:a@b.c">m</a><img src="data:image/png;base64,AAAA" alt=""><a href="#toc-1">t</a>';
  assert.equal(stripActiveContent(html), html);
});

test("srcdoc is removed", () => {
  assert.equal(stripActiveContent('<iframe srcdoc="<script>1</script>" title="t"></iframe>'), '<iframe title="t"></iframe>');
});
