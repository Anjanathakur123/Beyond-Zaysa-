import assert from "node:assert/strict";
import { test } from "node:test";
import { ARTICLE_COPY } from "./article-copy.ts";
import { CATEGORY_COPY } from "./category-copy.ts";
import { CATEGORY_NAME } from "./category-names.ts";
import { HOME_COPY } from "./home-copy.ts";
import {
  AUTHOR_PAGE_COPY,
  CATEGORY_PAGE_COPY,
  CONTACT_COPY,
  EXPLORE_COPY,
  LIST_COPY,
  NEWS_PAGE_COPY,
  PRIVACY_PAGE_COPY,
  SEARCH_COPY,
  STORIES_PAGE_COPY,
  SUBTOPIC_DESC,
  VIDEOS_PAGE_COPY,
} from "./page-copy.ts";
import { PANCHANG_WORDS } from "./panchang-words.ts";
import { SITE_COPY } from "./site-copy.ts";
import { EMPTY_COPY, FORM_GUARD_COPY, HUB, NEWSLETTER_COPY, PAGE_ERROR_COPY, STATE_COPY } from "./state-copy.ts";
import { VRAT_COPY, VRAT_PAGE_COPY, VRAT_WEEKDAY_COPY } from "./vrat-copy.ts";

/** Every leaf of a copy table as "a.b.c" (a function is a leaf), so two languages can be compared key for key. */
function leafKeys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => leafKeys(child, prefix ? `${prefix}.${key}` : key)).sort();
}

/** Every leaf of a copy table. */
function leaves(value: unknown): unknown[] {
  return typeof value === "object" && value !== null ? Object.values(value).flatMap(leaves) : [value];
}

const TABLES = {
  SITE_COPY,
  STATE_COPY,
  PAGE_ERROR_COPY,
  EMPTY_COPY,
  HUB,
  NEWSLETTER_COPY,
  FORM_GUARD_COPY,
  ARTICLE_COPY,
  HOME_COPY,
  PANCHANG_WORDS,
  VRAT_COPY,
  VRAT_PAGE_COPY,
  VRAT_WEEKDAY_COPY,
  LIST_COPY,
  CATEGORY_PAGE_COPY,
  SUBTOPIC_DESC,
  NEWS_PAGE_COPY,
  EXPLORE_COPY,
  SEARCH_COPY,
  VIDEOS_PAGE_COPY,
  STORIES_PAGE_COPY,
  AUTHOR_PAGE_COPY,
  PRIVACY_PAGE_COPY,
  CONTACT_COPY,
};

for (const [name, table] of Object.entries(TABLES)) {
  test(`${name}: Hindi and English have the same keys`, () => {
    assert.deepEqual(leafKeys(table.en), leafKeys(table.hi));
  });

  test(`${name}: no copy is empty`, () => {
    for (const lang of ["hi", "en"] as const) {
      for (const text of leaves(table[lang])) {
        if (typeof text === "function") continue;
        assert.ok(typeof text === "string" && text.trim() !== "", `${lang}: ${String(text)}`);
      }
    }
  });
}

test("CATEGORY_COPY: both languages cover the same categories, each with its heading, description, label and intro", () => {
  assert.deepEqual(Object.keys(CATEGORY_COPY.en).sort(), Object.keys(CATEGORY_COPY.hi).sort());
  for (const lang of ["hi", "en"] as const) {
    for (const [slug, copy] of Object.entries(CATEGORY_COPY[lang])) {
      for (const field of ["title", "desc", "label", "intro"] as const) assert.ok(copy[field].trim() !== "", `${lang} ${slug} ${field}`);
    }
  }
});

test("CATEGORY_COPY: the English archive copy carries no Hindi", () => {
  const devanagari = /[\u0900-\u097F]/;
  for (const [slug, copy] of Object.entries(CATEGORY_COPY.en)) {
    for (const [field, text] of Object.entries(copy)) assert.ok(!devanagari.test(text), `${slug} ${field}`);
  }
});

test("the English copy of the panchang and the vrat pages carries no Hindi", () => {
  const devanagari = /[\u0900-\u097F]/;
  const texts = [PANCHANG_WORDS.en, VRAT_COPY.en, VRAT_PAGE_COPY.en, VRAT_WEEKDAY_COPY.en, HOME_COPY.en, CONTACT_COPY.en].flatMap(leaves);
  for (const text of texts) assert.ok(typeof text !== "string" || !devanagari.test(text), String(text));
});

test("CATEGORY_NAME: both languages name the same categories, each with a label", () => {
  assert.deepEqual(Object.keys(CATEGORY_NAME.en).sort(), Object.keys(CATEGORY_NAME.hi).sort());
  for (const lang of ["hi", "en"] as const) {
    for (const [slug, name] of Object.entries(CATEGORY_NAME[lang])) assert.ok(name.label.trim() !== "", `${lang} ${slug}`);
  }
});
