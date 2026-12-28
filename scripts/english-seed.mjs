#!/usr/bin/env node
/**
 * Seeds the English versions of the existing articles through POST /api/english (app/api/english/route.ts). It is a thin
 * client: hashing, cleaning and storing all happen on the server, so nothing here can drift from them.
 *
 *   node --env-file=.env scripts/english-seed.mjs translate --url https://beyondzasya.com --limit 20
 *   node --env-file=.env scripts/english-seed.mjs retranslate --url https://beyondzasya.com
 *   node --env-file=.env scripts/english-seed.mjs export --out to-translate.json --url https://beyondzasya.com
 *   node --env-file=.env scripts/english-seed.mjs import --in translated.json --url https://beyondzasya.com
 *
 *   translate  lists the items without English once, then has the server translate them one by one (Cloudflare
 *              Workers AI); `--limit <n>` stops after n, `--type posts|vrat-katha|pages` keeps one type
 *   retranslate  has the server make again every translation done before the current name list (lib/name-glossary.ts)
 *              whose Hindi text has a name in it; imported translations are kept. Safe to run again: what is already
 *              current answers "unchanged". Takes --type and --limit like translate
 *   export     writes every item without English to --out as { type, slug, sourceHash, hindi: { title, excerpt, html },
 *              english: null }; fill in english: { title, excerpt, content } for the ones you translated
 *   import     sends every entry of --in that has `english` filled in; the server refuses (409) an entry whose Hindi
 *              text changed since the export
 *
 * The secret is REVALIDATE_SECRET, read from the environment (--env-file loads it); the site is --url, else
 * SEED_BASE_URL, else http://localhost:3000. Exits 1 when anything failed. Node 20+, no dependencies.
 */
import { readFile, writeFile } from "node:fs/promises";

const USAGE = `Usage: node --env-file=.env scripts/english-seed.mjs <translate|retranslate|export|import> [options]

  translate [--type <type>] [--limit <n>]   translate the items without English, one per call
  retranslate [--type <type>] [--limit <n>] translate again the items whose names were translated
  export --out <file> [--type <type>]       write the items without English, for translating elsewhere
  import --in <file>                        send translations made elsewhere

  --url <site>   the site to call (default SEED_BASE_URL, else http://localhost:3000)`;

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const options = {};
  for (let i = 0; i < rest.length; i += 2) {
    const flag = rest[i];
    if (!flag.startsWith("--") || rest[i + 1] === undefined) throw new Error(`${flag} needs a value`);
    options[flag.slice(2)] = rest[i + 1];
  }
  return { command, options };
}

/** One call of the endpoint: the parsed answer and the HTTP status (a refusal is data, not an exception). */
async function call(base, body) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) throw new Error("REVALIDATE_SECRET is not set (use --env-file=.env)");
  const res = await fetch(new URL("/api/english/", base), {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
    body: JSON.stringify(body),
  });
  const answer = await res.json().catch(() => ({}));
  return { status: res.status, answer };
}

async function callOrThrow(base, body) {
  const { status, answer } = await call(base, body);
  if (status !== 200) throw new Error(`${body.action} answered ${status}: ${answer.error ?? JSON.stringify(answer)}`);
  return answer;
}

/** The items with (`hasEnglish` true) or without English, of one type when --type is given. */
async function itemsWhere(base, options, hasEnglish) {
  const { items } = await callOrThrow(base, { action: "list" });
  return items.filter((item) => item.hasEnglish === hasEnglish && (!options.type || item.type === options.type));
}

const pendingItems = (base, options) => itemsWhere(base, options, false);

/** Asks the server to translate each item, one per call, up to --limit; `redo` also makes outdated translations again. */
async function translateEach(base, options, items, redo) {
  const wanted = options.limit ? items.slice(0, Number(options.limit)) : items;
  let failures = 0;
  for (const { type, slug } of wanted) {
    const { status, answer } = await call(base, { action: "translate", type, slug, redo });
    if (status !== 200) failures += 1;
    console.log(`${(answer.status ?? `error ${status}`).padEnd(10)} ${type}/${slug}${answer.error ? `  ${answer.error}` : ""}`);
  }
  console.log(`${wanted.length} attempted, ${failures} failed, ${items.length - wanted.length} not attempted`);
  return failures === 0;
}

const translate = async (base, options) => translateEach(base, options, await pendingItems(base, options), false);

const retranslate = async (base, options) => translateEach(base, options, await itemsWhere(base, options, true), true);

async function exportItems(base, options) {
  if (!options.out) throw new Error("export needs --out <file>");
  const wanted = await pendingItems(base, options);
  const entries = [];
  for (const { type, slug } of wanted) {
    const source = await callOrThrow(base, { action: "source", type, slug });
    entries.push({ type, slug, sourceHash: source.sourceHash, hindi: { title: source.title, excerpt: source.excerpt, html: source.html }, english: null });
  }
  await writeFile(options.out, JSON.stringify(entries, null, 2));
  console.log(`${entries.length} items without English written to ${options.out}`);
  return true;
}

async function importItems(base, options) {
  if (!options.in) throw new Error("import needs --in <file>");
  const entries = JSON.parse(await readFile(options.in, "utf8"));
  let failures = 0;
  for (const { type, slug, sourceHash, english } of entries) {
    if (!english) continue;
    const { status, answer } = await call(base, { action: "import", type, slug, sourceHash, ...english });
    if (status !== 200) failures += 1;
    console.log(`${status === 200 ? "imported" : `refused ${status}`}  ${type}/${slug}${answer.error ? `  ${answer.error}` : ""}`);
  }
  return failures === 0;
}

const COMMANDS = { translate, retranslate, export: exportItems, import: importItems };

async function main() {
  const { command, options } = parseArgs(process.argv.slice(2));
  const run = COMMANDS[command];
  if (!run) {
    console.log(USAGE);
    return false;
  }
  const base = options.url ?? process.env.SEED_BASE_URL ?? "http://localhost:3000";
  return run(base, options);
}

main().then(
  (ok) => process.exit(ok ? 0 : 1),
  (error) => {
    console.error(error.message);
    process.exit(1);
  },
);
