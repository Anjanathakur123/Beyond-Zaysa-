import assert from "node:assert/strict";
import * as nodeModule from "node:module";
import { test } from "node:test";
import type { FullPost } from "./wordpress.ts";

type Next = (specifier: string, context: unknown) => unknown;
type Hooks = { resolve(specifier: string, context: unknown, next: Next): unknown };

const nextCacheStub = "data:text/javascript,export const cacheTag = () => {}; export const cacheLife = () => {};";

// Plain Node can't run next/cache, nor resolve extensionless imports (as in seo.test.ts).
(nodeModule as unknown as { registerHooks(h: Hooks): void }).registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/cache") return { url: nextCacheStub, shortCircuit: true };
    return next(/^\.\/[\w/-]+$/.test(specifier) ? `${specifier}.ts` : specifier, context);
  },
});
process.env.WORDPRESS_API_URL = "https://wp.example/wp-json/wp/v2";
const { postBody, vratBody } = await import("./post-body.ts");

const item = (content: string): FullPost => ({
  id: 24064, title: "हिडिंबा देवी मंदिर मनाली", excerpt: "", link: "https://beyondzasya.com/temples/hidimba-devi/", date: "2025-08-01T00:00:00",
  modified: "2025-08-01T00:00:00", category: null, image: null, slug: "hidimba-devi", parent: 0, content, hero: null, author: null,
});

/** /temples/hidimba-devi/ (post 24064): a section heading set as Heading 1 in the WordPress editor. */
const SECTION_H1 =
  '<h2>इतिहास</h2><p>पहला भाग।</p>\r\n<h1 class="wp-block-heading"><strong>कुल्लू दशहरा और देवी हिडिंबा || Kullu Dussehra and Devi Hidimba</strong></h1>\r\n<p>दूसरा भाग।</p>';

for (const lang of ["hi", "en"] as const) {
  test(`postBody (${lang}): the page's title is the only h1, so an h1 in a post's body becomes an h2 and joins the contents list`, () => {
    const { html, toc } = postBody(item(SECTION_H1), lang);
    assert.doesNotMatch(html, /<\/?h1\b/i);
    assert.match(html, /<h2\b[^>]*>\s*<strong>कुल्लू दशहरा और देवी हिडिंबा/, "the section heading is kept, one level down");
    assert.equal(toc.length, 2);
  });
}

test("vratBody still drops the in-body h1, which repeats the title", () => {
  assert.doesNotMatch(vratBody(item("<h1>व्रत कथा</h1><p>कथा।</p>"), "en").html, /<h1\b|व्रत कथा/);
});
