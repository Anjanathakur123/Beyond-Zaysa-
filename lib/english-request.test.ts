import assert from "node:assert/strict";
import { test } from "node:test";
import { parseEnglishRequest } from "./english-request.ts";

const IMPORT = { action: "import", type: "posts", slug: "a", sourceHash: "0123456789abcdef", title: "T", excerpt: "", content: "<p>x</p>" };

test("list, source, import and translate are understood", () => {
  assert.deepEqual(parseEnglishRequest({ action: "list" }), { action: "list" });
  assert.deepEqual(parseEnglishRequest({ action: "source", type: "vrat-katha", slug: "a" }), { action: "source", type: "vrat-katha", slug: "a" });
  assert.deepEqual(parseEnglishRequest(IMPORT), {
    action: "import",
    translation: { type: "posts", slug: "a", sourceHash: "0123456789abcdef", title: "T", excerpt: "", content: "<p>x</p>" },
  });
  assert.deepEqual(parseEnglishRequest({ action: "translate", type: "pages", slug: "a" }), { action: "translate", type: "pages", slug: "a", redo: false });
  assert.deepEqual(parseEnglishRequest({ action: "translate", type: "posts", slug: "a", redo: true }), { action: "translate", type: "posts", slug: "a", redo: true });
});

test("anything else is refused", () => {
  const bad: unknown[] = [
    null,
    "list",
    {},
    { action: "delete" },
    { action: "source", type: "movies", slug: "a" },
    { action: "source", type: "posts" },
    { action: "source", type: "posts", slug: "" },
    { ...IMPORT, sourceHash: "short" },
    { ...IMPORT, title: " " },
    { ...IMPORT, content: undefined },
    { ...IMPORT, type: "x" },
    { action: "translate" },
    { action: "translate", type: "posts" },
    { action: "translate", type: "x", slug: "a" },
  ];
  for (const body of bad) assert.equal(parseEnglishRequest(body), null, JSON.stringify(body));
});
