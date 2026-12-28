import assert from "node:assert/strict";
import { test } from "node:test";
import { fromSegments, toSegments } from "./html-segments.ts";
import { closeStyleQuotes } from "./html-text.ts";

/** What a translator that changes nothing but the letters would answer. */
const shout = (texts: string[]) => texts.map((text) => text.toUpperCase());

test("texts are the text nodes, in order, with the tags left out", () => {
  const { texts } = toSegments("<h2>नमस्ते</h2>\n<p>पहला <strong>दूसरा</strong> तीसरा</p>");
  assert.deepEqual(texts, ["नमस्ते", "पहला", "दूसरा", "तीसरा"]);
});

test("putting the same texts back gives the input unchanged", () => {
  const html =
    '<div class="a"><p style="x: y">  hello <em>world</em>\n  </p><img src="a.webp" alt="a cat" data-x="1"><br/><!-- c -->tail text</div>';
  const { template, texts } = toSegments(html);
  assert.equal(fromSegments(template, texts), html);
});

test("only the text changes: tag structure and attributes stay exactly as they were", () => {
  const html = '<p class="lead" id=\'x\'>one <a href="/a?b=1&amp;c=2" title="two words">three</a></p>';
  const { template, texts } = toSegments(html);
  assert.deepEqual(texts, ["one", "two words", "three"]);
  assert.equal(
    fromSegments(template, shout(texts)),
    '<p class="lead" id=\'x\'>ONE <a href="/a?b=1&amp;c=2" title="TWO WORDS">THREE</a></p>',
  );
});

test("alt and title are translated, other attributes are not", () => {
  const { texts } = toSegments('<img src="a.webp" alt="एक चित्र" title="शीर्षक" aria-label="नाम" data-alt="यह नहीं">');
  assert.deepEqual(texts, ["एक चित्र", "शीर्षक"]);
});

test("an attribute value that contains another attribute is not misread", () => {
  const { texts } = toSegments('<a href="/x" data-note="see title=\'inner words\' here">link</a>');
  assert.deepEqual(texts, ["link"]);
});

test("script, style, code and pre are left alone, nested ones too", () => {
  const html =
    "<p>text</p><script>var a = '<b>x</b>';</script><style>p { color: red }</style><pre>कोड <code>x</code> pre</pre><code>one <code>two</code> three</code><p>after</p>";
  const { template, texts } = toSegments(html);
  assert.deepEqual(texts, ["text", "after"]);
  assert.equal(fromSegments(template, shout(texts)), html.replace("text", "TEXT").replace("after", "AFTER"));
});

test("an unclosed skipped element keeps the rest of the document as it is", () => {
  const html = "<p>a</p><pre>never closed <b>b</b>";
  const { template, texts } = toSegments(html);
  assert.deepEqual(texts, ["a"]);
  assert.equal(fromSegments(template, ["A"]), "<p>A</p><pre>never closed <b>b</b>");
});

test("text with no letter is not sent", () => {
  const { texts } = toSegments("<p>2024</p><p> — </p><p>&nbsp;</p><p>1. अ</p>");
  assert.deepEqual(texts, ["1. अ"]);
});

test("entities are decoded before sending and escaped again when filled back", () => {
  const html = "<p>Tom &amp; Jerry &lt;3 &#8220;quote&#8221; &copy;</p>";
  const { template, texts } = toSegments(html);
  assert.deepEqual(texts, ["Tom & Jerry <3 “quote” &copy;"]);
  assert.equal(fromSegments(template, ["Tom & Jerry <3 “quote” &copy; <script>"]), "<p>Tom &amp; Jerry &lt;3 “quote” &copy; &lt;script&gt;</p>");
});

test("an attribute text is escaped for its quotes", () => {
  const { template, texts } = toSegments('<img alt="a">');
  assert.equal(fromSegments(template, ['say "hi" & it\'s <b>']), '<img alt="say &quot;hi&quot; &amp; it&#39;s &lt;b&gt;">');
  assert.equal(texts.length, 1);
});

test("a text node is cut at every sentence end and joins back", () => {
  const html = "<p>यह पहला वाक्य है। यह दूसरा है? और यह तीसरा!</p>";
  const { template, texts } = toSegments(html);
  assert.deepEqual(texts, ["यह पहला वाक्य है।", "यह दूसरा है?", "और यह तीसरा!"]);
  assert.equal(fromSegments(template, texts), html);
});

test("English sentence ends cut too, and a full stop inside a number does not", () => {
  const { texts } = toSegments("<p>It costs 1.5 lakh. Then it rains.</p>");
  assert.deepEqual(texts, ["It costs 1.5 lakh.", "Then it rains."]);
});

test("a single long sentence stays whole", () => {
  const sentence = `${"शब्द ".repeat(400)}समाप्त।`;
  assert.equal(toSegments(`<p>${sentence}</p>`).texts.length, 1);
});

test("no texts, no letters, and plain text all work", () => {
  assert.deepEqual(toSegments("").texts, []);
  assert.equal(fromSegments(toSegments("").template, []), "");
  const plain = toSegments("just words");
  assert.deepEqual(plain.texts, ["just words"]);
  assert.equal(fromSegments(plain.template, ["JUST WORDS"]), "JUST WORDS");
  const markupOnly = "<hr><br/><div></div>";
  assert.equal(fromSegments(toSegments(markupOnly).template, []), markupOnly);
});

test("the wrong number of translated texts is rejected", () => {
  const { template } = toSegments("<p>a</p><p>b</p>");
  assert.throws(() => fromSegments(template, ["A"]), /Expected 2/);
});

test("a closing tag, a stray tag and a '>' inside an attribute do not break the split", () => {
  const html = '</p><p title="a > b">x</p><img alt="y > z" src="s">';
  const { template, texts } = toSegments(html);
  assert.deepEqual(texts, ["a > b", "x", "y > z"]);
  assert.equal(fromSegments(template, texts), '</p><p title="a &gt; b">x</p><img alt="y &gt; z" src="s">');
});

test("a vrat katha paragraph with an unclosed style quote becomes a text once the quote is closed", () => {
  // As 29 live vrat kathas have it: the open quote would swallow the story text and the next tag.
  const html =
    '<h2>व्रत कथा</h2><p style="margin-bottom: 16px; >एक समय की बात है।</p>' +
    '<p style="margin-bottom: 16px; >राजा ने व्रत रखा।</p><p style="margin-bottom: 16px;">कथा समाप्त हुई।</p>';
  assert.notDeepEqual(toSegments(html).texts, ["व्रत कथा", "एक समय की बात है।", "राजा ने व्रत रखा।", "कथा समाप्त हुई।"]);
  const { template, texts } = toSegments(closeStyleQuotes(html));
  assert.deepEqual(texts, ["व्रत कथा", "एक समय की बात है।", "राजा ने व्रत रखा।", "कथा समाप्त हुई।"]);
  assert.equal(
    fromSegments(template, ["Vrat Katha", "Once upon a time.", "The king fasted.", "The story ended."]),
    '<h2>Vrat Katha</h2><p style="margin-bottom: 16px; ">Once upon a time.</p>' +
      '<p style="margin-bottom: 16px; ">The king fasted.</p><p style="margin-bottom: 16px;">The story ended.</p>',
  );
});
