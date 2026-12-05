import { stripTags } from "./wordpress";

/**
 * Reshapes a WordPress post body (Gutenberg HTML) into the article design's components:
 * - "Quick Facts" heading + list of `<strong>Label:</strong> value` items -> facts box
 * - FAQ section (`<p><strong>Q1: …?</strong> answer</p>` or h3 question + paragraphs) -> accordion
 * - YouTube embeds -> thumbnail with a play button (the player loads on click, see VideoFacades)
 * - drops the in-body copy of the cover image and the editor's fixed image widths
 */
export function enhancePostHtml(html: string, cover: string | null): string {
  let out = html;
  if (cover) out = dropCoverCopy(out, cover);
  out = dropEmptyBlocks(out);
  out = out.replace(/(<img\b[^>]*?)\sstyle="[^"]*"/g, "$1");
  out = quickFacts(out);
  out = faq(out);
  out = youtube(out);
  out = hindiHeadings(out);
  return out;
}

const DEVANAGARI = /[\u0900-\u097F]/;

/**
 * "गोलोक धाम कैसा है? (Golok dham kaisa hai?)" -> "गोलोक धाम कैसा है?": when a heading is Hindi, a bracketed
 * Latin-script repeat of it is dropped. Headings that are English outside the brackets are left as they are.
 */
export function hindiOnlyTitle(text: string): string {
  if (!DEVANAGARI.test(text.replace(/\([^()]*\)/g, ""))) return text;
  const out = text
    .replace(/\s*\(([^()]*)\)/g, (m, inner: string) => (DEVANAGARI.test(inner) ? m : ""))
    .replace(/\s{2,}/g, " ")
    .trim();
  return out || text;
}

/**
 * Removes the title's romanized repeat ("(Golok dham kaisa hai?)") wherever it appears in text or HTML,
 * e.g. in the intro paragraph or the SEO description. Only the exact bracketed gloss of `title` is removed.
 */
export function dropTitleGloss(text: string, title: string): string {
  if (!DEVANAGARI.test(title.replace(/\([^()]*\)/g, ""))) return text;
  let out = text;
  for (const m of title.matchAll(/\(([^()]*)\)/g)) {
    const gloss = m[1].trim();
    if (!gloss || DEVANAGARI.test(gloss)) continue;
    const re = new RegExp(`\\s*\\(\\s*${gloss.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\)`, "gi");
    out = out.replace(re, "");
  }
  return out;
}

/** hindiOnlyTitle for every h1-h4 in the body (the brackets may sit inside <strong> etc.). */
export function hindiHeadings(html: string): string {
  return html.replace(/<(h[1-4])\b([^>]*)>([\s\S]*?)<\/\1>/g, (m, tag: string, attrs: string, inner: string) => {
    if (!DEVANAGARI.test(stripTags(inner).replace(/\([^()]*\)/g, ""))) return m;
    const cleaned = inner.replace(/\s*\(([^()<>]*)\)/g, (pm, g: string) => (DEVANAGARI.test(g) ? pm : ""));
    return stripTags(cleaned) ? `<${tag}${attrs}>${cleaned}</${tag}>` : m;
  });
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * "…/2026/07/jawala-ji-mandir.2-1024x559.webp" -> "jawala-ji-mandir": drops the size suffix and the
 * duplicate-upload suffixes WordPress / editors add (".2", "-2", "-e1700000000000", "-scaled").
 */
export function imageKey(src: string): string {
  const file = src.split("?")[0].split("/").pop() ?? "";
  return file
    .replace(/\.[a-z0-9]+$/i, "")
    .toLowerCase()
    .replace(/-\d+x\d+$/, "")
    .replace(/-scaled$/, "")
    .replace(/-e\d{10,}$/, "")
    .replace(/(?:\.|-)\d{1,2}$/, "");
}

/** The first body image that is the cover (same file, any size / duplicate suffix) is removed, figure or bare <img>. */
export function dropCoverCopy(html: string, cover: string): string {
  const key = imageKey(cover);
  if (!key) return html;
  const same = (tag: string) => {
    const src = tag.match(/<img\b[^>]*\ssrc="([^"]+)"/)?.[1];
    return !!src && imageKey(src) === key;
  };
  let done = false;
  // figures first (image + caption), then a bare image, with the <p> / <a> that held only it
  let out = html.replace(/<figure\b[^>]*>[\s\S]*?<\/figure>/g, (fig) => {
    if (done || !same(fig)) return fig;
    done = true;
    return "";
  });
  if (done) return out;
  out = out.replace(
    /<p\b[^>]*>\s*(?:<a\b[^>]*>\s*)?<img\b[^>]*>\s*(?:<\/a>\s*)?<\/p>|<a\b[^>]*>\s*<img\b[^>]*>\s*<\/a>|<img\b[^>]*>/g,
    (m) => {
      if (done || !same(m)) return m;
      done = true;
      return "";
    },
  );
  return out;
}

/**
 * Blocks that render as empty boxes: figures with no image / video / iframe / table, embed wrappers with
 * nothing in them, paragraphs holding only an editor's "[… Placeholder]" note, and empty paragraphs.
 */
export function dropEmptyBlocks(html: string): string {
  return html
    .replace(/<figure\b[^>]*>([\s\S]*?)<\/figure>/g, (m, inner: string) =>
      /<(?:img|iframe|video|table|button|blockquote)\b|youtu/i.test(inner) ? m : "",
    )
    .replace(/<div class="wp-block-embed__wrapper">\s*<\/div>/g, "")
    // Editor "Spacer" blocks: headings, images and paragraphs already carry their own spacing, so these double it.
    .replace(/<div\b[^>]*class="[^"]*\bwp-block-spacer\b[^"]*"[^>]*>\s*<\/div>/g, "")
    .replace(/<p\b[^>]*>\s*(?:<(?:strong|em|b|i|span)\b[^>]*>\s*)*\[[^\]]*placeholder[^\]]*\][\s\S]*?<\/p>/gi, "")
    .replace(/<p\b[^>]*>(?:\s|&nbsp;|&#160;|<br\s*\/?>)*<\/p>/g, "");
}

const FACTS_TITLE = /quick facts|key facts|at a glance|मुख्य तथ्य|एक नज़र में|संक्षिप्त जानकारी/i;

function quickFacts(html: string): string {
  return html.replace(/<h([2-4])\b[^>]*>([\s\S]*?)<\/h\1>\s*<ul\b[^>]*>([\s\S]*?)<\/ul>/g, (match, _lvl, head: string, list: string) => {
    const title = stripTags(head);
    if (!FACTS_TITLE.test(title)) return match;
    const items = [...list.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    const rows: string[] = [];
    for (const item of items) {
      const m = item.match(/^\s*<strong>([\s\S]*?)<\/strong>\s*([\s\S]*)$/);
      if (!m) return match;
      const label = stripTags(m[1]).replace(/\s*[:：]\s*$/, "");
      const value = m[2].replace(/^\s*[:：]\s*/, "").trim();
      rows.push(`<div class="hz-fact"><dt>${esc(label)}</dt><dd>${value}</dd></div>`);
    }
    if (rows.length === 0) return match;
    return `<div class="hz-facts"><p class="hz-facts-title">${esc(title)}</p><dl>${rows.join("")}</dl></div>`;
  });
}

const FAQ_TITLE = /faq|frequently asked|अक्सर पूछे|सामान्य प्रश्न/i;
const cleanQuestion = (q: string) => stripTags(q).replace(/^\s*(?:Q|प्रश्न)\s*\d*\s*[:.)\-–]\s*/i, "").trim();

function faq(html: string): string {
  const head = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].find((m) => FAQ_TITLE.test(stripTags(m[1])));
  if (!head || head.index === undefined) return html;
  const start = head.index + head[0].length;
  const items: { q: string; a: string }[] = [];
  let pos = start;
  const pQ = /\s*<p\b[^>]*>\s*<strong>([\s\S]*?)<\/strong>\s*([\s\S]*?)<\/p>/y;
  const hQ = /\s*<h[34]\b[^>]*>([\s\S]*?)<\/h[34]>((?:\s*<p\b[^>]*>[\s\S]*?<\/p>)+)/y;
  for (;;) {
    pQ.lastIndex = pos;
    hQ.lastIndex = pos;
    const p = pQ.exec(html);
    if (p && /\?|？|^\s*(?:Q|प्रश्न)\s*\d/i.test(stripTags(p[1])) && stripTags(p[2])) {
      items.push({ q: cleanQuestion(p[1]), a: `<p>${p[2].trim()}</p>` });
      pos = pQ.lastIndex;
      continue;
    }
    const h = hQ.exec(html);
    if (h && /\?|？|^\s*(?:Q|प्रश्न)\s*\d/i.test(stripTags(h[1]))) {
      items.push({ q: cleanQuestion(h[1]), a: h[2].trim() });
      pos = hQ.lastIndex;
      continue;
    }
    break;
  }
  if (items.length === 0) return html;
  const block = items
    .map((it, i) => `<details${i === 0 ? " open" : ""}><summary>${esc(it.q)}</summary>${it.a}</details>`)
    .join("");
  return `${html.slice(0, start)}<div class="hz-faq">${block}</div>${html.slice(pos)}`;
}

const PLAY_SVG =
  '<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="#2B1A0E"><path d="M8 5v14l11-7z"></path></svg>';

const facade = (id: string, title: string) =>
  `<button type="button" class="hz-video" data-yt="${id}" data-title="${esc(title)}" aria-label="वीडियो चलाएँ${title ? `: ${esc(title)}` : ""}">` +
  `<img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" decoding="async">` +
  `<span class="hz-play">${PLAY_SVG}</span></button>`;

function youtube(html: string): string {
  return (
    html
      // oEmbed-rendered iframes
      .replace(
        /<iframe\b([^>]*?)\ssrc="https?:\/\/(?:www\.)?youtube(?:-nocookie)?\.com\/embed\/([\w-]{11})[^"]*"([^>]*)>\s*<\/iframe>/g,
        (_m, a: string, id: string, b: string) => facade(id, (`${a}${b}`.match(/\stitle="([^"]*)"/)?.[1] ?? "").trim()),
      )
      // embed blocks WordPress left as a bare URL
      .replace(
        /(<div class="wp-block-embed__wrapper">)\s*https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})[^\s<]*\s*(<\/div>)/g,
        (_m, open: string, id: string, close: string) => `${open}${facade(id, "")}${close}`,
      )
  );
}
