#!/usr/bin/env node
/**
 * Compares every URL in the live Rank Math sitemaps with the same path on another base URL.
 *
 *   npm run check:urls -- http://localhost:3000
 *   npm run check:urls -- https://staging.example.com --live https://beyondzasya.com --out url-check-diff.txt
 *
 * Per path it compares, without following redirects:
 *   status    HTTP status code
 *   location  redirect target (origin-free path, so live and new targets compare like for like)
 *   title     <title> text (only when both answer 200)
 *   canonical <link rel="canonical"> (origin-free path, only when both answer 200)
 * It also requests an unknown URL twice on both sites, following redirects; ending on anything but a 404 is a soft 404.
 *
 * Prints a summary plus each mismatch, writes the same report to --out, and exits 1 when anything differs
 * (2 on bad arguments or when the live sitemaps can't be read). Node 20+, no dependencies.
 */
import { writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

const USAGE = `Usage: npm run check:urls -- <baseUrl> [--live <url>] [--out <file>] [--concurrency <n>] [--limit <n>]

  <baseUrl>          site to check, e.g. http://localhost:3000
  --live <url>       site whose sitemaps are the reference (default https://beyondzasya.com)
  --out <file>       report file (default url-check-diff.txt)
  --concurrency <n>  parallel paths (default 4)
  --limit <n>        only check the first n sitemap URLs (for a quick run)`;

function parseArgs(argv) {
  const opts = { live: "https://beyondzasya.com", out: "url-check-diff.txt", concurrency: 4, limit: Infinity };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") return null;
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const value = argv[++i];
      if (value === undefined) throw new Error(`${a} needs a value`);
      if (key === "live" || key === "out") opts[key] = value;
      else if (key === "concurrency" || key === "limit") {
        const n = Number.parseInt(value, 10);
        if (!(n > 0)) throw new Error(`${a} must be a positive number`);
        opts[key] = n;
      } else throw new Error(`Unknown option ${a}`);
    } else rest.push(a);
  }
  if (rest.length !== 1) throw new Error("Give exactly one base URL");
  opts.base = new URL(rest[0]).origin;
  opts.live = new URL(opts.live).origin;
  return opts;
}

const TIMEOUT_MS = 20000;

async function request(url, { attempts = 2 } = {}) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { "user-agent": "url-check/1.0", accept: "text/html,application/xhtml+xml" },
      });
      const isHtml = (res.headers.get("content-type") ?? "").includes("html");
      const body = isHtml ? await res.text() : (await res.body?.cancel(), "");
      return { status: res.status, location: res.headers.get("location"), body };
    } catch (err) {
      if (i >= attempts) return { status: 0, location: null, body: "", error: err.cause?.code ?? err.name ?? String(err) };
    }
  }
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”" };

function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, c) => {
    if (c[0] === "#") {
      const n = c[1].toLowerCase() === "x" ? parseInt(c.slice(2), 16) : parseInt(c.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[c.toLowerCase()] ?? m;
  });
}

/**
 * Where metadata can sit: the <head> first, then the rest of the page. Next.js streams metadata into the body when
 * it isn't ready before the shell is sent (browsers and crawlers that run JS still apply it). Inline <svg> blocks
 * are dropped so an icon's <title> is never mistaken for the page title.
 */
function scopes(html) {
  const end = html.search(/<\/head>/i);
  const headPart = end === -1 ? html : html.slice(0, end);
  const body = end === -1 ? "" : html.slice(end).replace(/<svg\b[\s\S]*?<\/svg>/gi, "");
  return [headPart, body];
}

function extractTitle(html) {
  for (const part of scopes(html)) {
    const m = part.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (m) return decode(m[1]).replace(/\s+/g, " ").trim();
  }
  return null;
}

function extractCanonical(html) {
  for (const part of scopes(html)) {
    for (const tag of part.match(/<link\b[^>]*>/gi) ?? []) {
      if (!/\brel\s*=\s*["']?[^"'>]*\bcanonical\b/i.test(tag)) continue;
      const href = tag.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      if (href) return decode(href[1] ?? href[2] ?? href[3]);
    }
  }
  return null;
}

/** Strips the live or checked origin so targets compare as paths; other origins stay absolute. */
function originFree(url, opts, from) {
  if (url == null) return null;
  try {
    const u = new URL(url, from);
    return u.origin === opts.live || u.origin === opts.base ? `${u.pathname}${u.search}${u.hash}` : u.href;
  } catch {
    return url;
  }
}

async function sitemapUrls(live) {
  const locs = (xml) => [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => decode(m[1]));
  const getXml = async (url) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`${url} answered ${res.status}`);
    return res.text();
  };
  const sitemaps = locs(await getXml(`${live}/sitemap_index.xml`));
  if (sitemaps.length === 0) throw new Error("sitemap_index.xml lists no sitemaps");
  const all = [];
  for (const sm of sitemaps) all.push(...locs(await getXml(sm)));
  const paths = all.map((u) => {
    const url = new URL(u);
    return `${url.pathname}${url.search}`;
  });
  return { sitemaps, paths: [...new Set(paths)] };
}

function describe(r) {
  return r.error ? `error ${r.error}` : String(r.status);
}

async function comparePath(path, opts) {
  const [live, next] = await Promise.all([request(opts.live + path), request(opts.base + path)]);
  const diffs = [];
  const add = (field, a, b) => diffs.push({ field, live: a, new: b });

  if (live.status !== next.status || live.error || next.error) add("status", describe(live), describe(next));
  const liveLoc = originFree(live.location, opts, opts.live + path);
  const nextLoc = originFree(next.location, opts, opts.base + path);
  if (liveLoc !== nextLoc) add("location", liveLoc ?? "—", nextLoc ?? "—");

  if (live.status === 200 && next.status === 200) {
    const lt = extractTitle(live.body);
    const nt = extractTitle(next.body);
    if (lt !== nt) add("title", lt ?? "—", nt ?? "—");
    const lc = originFree(extractCanonical(live.body), opts, opts.live + path);
    const nc = originFree(extractCanonical(next.body), opts, opts.base + path);
    if (lc !== nc) add("canonical", lc ?? "—", nc ?? "—");
  }
  return { path, diffs };
}

/**
 * Unknown URL, requested twice on each site (the second request catches a 404 that only appears once cached).
 * Redirects are followed here (e.g. a trailing-slash hop): a soft 404 is an unknown URL that ends on a non-404 page.
 */
async function soft404Checks(opts) {
  const path = `/url-check-missing-${randomUUID().slice(0, 8)}`;
  const out = [];
  for (const [label, origin] of [["live", opts.live], ["new", opts.base]]) {
    for (const attempt of [1, 2]) {
      const chain = [];
      let url = origin + path;
      let r;
      for (let hop = 0; hop < 5; hop++) {
        r = await request(url, { attempts: 1 });
        chain.push(describe(r));
        if (!r.location || r.status < 300 || r.status >= 400) break;
        url = new URL(r.location, url).href;
      }
      out.push({ label, attempt, path, status: chain.join(" → "), ok: r.status === 404 || r.status === 410 });
    }
  }
  return out;
}

async function pool(items, size, fn, onDone) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i]);
        onDone();
      }
    }),
  );
  return results;
}

function report({ opts, sitemaps, results, soft404, ms }) {
  const mismatched = results.filter((r) => r.diffs.length > 0);
  const byField = { status: 0, location: 0, title: 0, canonical: 0 };
  for (const r of mismatched) for (const d of r.diffs) byField[d.field]++;
  const newStatus = {};
  for (const r of mismatched) {
    const s = r.diffs.find((d) => d.field === "status");
    if (s) newStatus[s.new] = (newStatus[s.new] ?? 0) + 1;
  }
  const soft404Fails = soft404.filter((s) => !s.ok && s.label === "new");

  const lines = [];
  lines.push(`URL check: ${opts.base} against ${opts.live}`);
  lines.push(`Run ${new Date().toISOString()} · ${(ms / 1000).toFixed(1)}s · ${sitemaps.length} sitemaps`);
  lines.push("");
  lines.push("Summary");
  lines.push(`  URLs checked        ${results.length}`);
  lines.push(`  exact matches       ${results.length - mismatched.length}/${results.length}`);
  lines.push(`  status differs      ${byField.status}${Object.keys(newStatus).length ? `  (new answered: ${Object.entries(newStatus).map(([k, v]) => `${k}×${v}`).join(", ")})` : ""}`);
  lines.push(`  redirect differs    ${byField.location}`);
  lines.push(`  title differs       ${byField.title}`);
  lines.push(`  canonical differs   ${byField.canonical}`);
  lines.push(`  soft 404            ${soft404Fails.length ? `yes (${soft404Fails.map((s) => `#${s.attempt} → ${s.status}`).join(", ")})` : "no"}`);
  lines.push("");
  lines.push(`Unknown URL ${soft404[0].path}`);
  for (const s of soft404) lines.push(`  ${s.label.padEnd(4)} #${s.attempt}  ${s.status}${s.ok ? "" : "  ✗ expected 404"}`);

  if (mismatched.length) {
    lines.push("");
    lines.push("Mismatches (live → new)");
    for (const r of mismatched) {
      lines.push("");
      lines.push(r.path);
      for (const d of r.diffs) {
        lines.push(`  ${d.field.padEnd(9)} live: ${d.live}`);
        lines.push(`  ${"".padEnd(9)} new:  ${d.new}`);
      }
    }
  }
  return { text: lines.join("\n") + "\n", failed: mismatched.length > 0 || soft404Fails.length > 0 };
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`${err.message}\n\n${USAGE}`);
    process.exit(2);
  }
  if (!opts) {
    console.log(USAGE);
    return;
  }

  const probe = await request(`${opts.base}/`, { attempts: 1 });
  if (probe.error) {
    console.error(`${opts.base} is not reachable (${probe.error}). Start the site first, e.g. npm run build && npx next start -p 3100`);
    process.exit(2);
  }

  const started = Date.now();
  let sitemaps, paths;
  try {
    ({ sitemaps, paths } = await sitemapUrls(opts.live));
  } catch (err) {
    console.error(`Could not read the live sitemaps: ${err.message}`);
    process.exit(2);
  }
  paths = paths.slice(0, opts.limit);
  console.error(`Checking ${paths.length} URLs from ${sitemaps.length} sitemaps…`);

  let done = 0;
  const tty = process.stderr.isTTY;
  const results = await pool(paths, opts.concurrency, (p) => comparePath(p, opts), () => {
    done++;
    if (tty) process.stderr.write(`\r  ${done}/${paths.length}`);
  });
  if (tty) process.stderr.write("\n");
  const soft404 = await soft404Checks(opts);

  const { text, failed } = report({ opts, sitemaps, results, soft404, ms: Date.now() - started });
  await writeFile(opts.out, text);
  console.log(text);
  console.log(`Report written to ${opts.out}`);
  process.exit(failed ? 1 : 0);
}

main();
