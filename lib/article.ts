import { rewriteInternalLinks } from "./routes";
import { stripTags } from "./wordpress";

export type TocItem = { id: string; text: string; level: 2 | 3 };

/**
 * Pulls the article body out of an Elementor-rendered `vrat-katha` item: only the heading / text /
 * image widgets between the live page's own in-page TOC and the "Previous Post" navigation, so the
 * hero, breadcrumb, sidebar and deity grid (which we render ourselves) are left out.
 */
export function extractElementorArticle(html: string): string {
  const startMarker = html.indexOf("contents_table");
  const from = startMarker === -1 ? 0 : startMarker;
  // The article ends at "Previous Post" or at the first post grid after it, whichever comes first: some kathas
  // (e.g. the Ekadashis) carry a "लेटेस्ट पोस्ट" loop grid whose cards are heading / image widgets too.
  const ends = ["Previous Post", "elementor-widget-loop-grid", "elementor-widget-posts"]
    .map((m) => html.indexOf(m, from))
    .filter((i) => i !== -1);
  const scope = html.slice(from, ends.length ? Math.min(...ends) : undefined);
  const out: string[] = [];
  const re =
    /<div class="elementor-element [^"]*elementor-widget-(heading|text-editor|image)[^"]*"[^>]*>\s*<div class="elementor-widget-container">([\s\S]*?)<\/div>\s*<\/div>/g;
  for (const m of scope.matchAll(re)) {
    const inner = m[2].trim();
    if (!inner) continue;
    if (m[1] === "heading") {
      // keep the heading tag, drop the Elementor classes
      out.push(inner.replace(/\sclass="[^"]*"/g, ""));
    } else {
      out.push(inner);
    }
  }
  // The grid's own title ("लेटेस्ट पोस्ट") is a heading widget just before it: drop it.
  // Its title tag is a <p>, so match on the text.
  while (out.length && /^(लेटेस्ट|latest|recent)/i.test(stripTags(out[out.length - 1]))) out.pop();
  return out.join("\n");
}

/** End of the balanced `<div …>…</div>` that starts at `start`. */
function divEnd(html: string, start: number): number {
  const re = /<(\/?)div\b[^>]*>/g;
  re.lastIndex = start;
  let depth = 0;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return re.lastIndex;
  }
  return html.length;
}

/** Widgets that make up the article itself. */
const ARTICLE_WIDGETS = new Set(["heading", "text-editor", "image", "video"]);
/** Page chrome above the article (date, "Listen Katha" button, breadcrumb/social shortcode): skipped. */
const LEADING_CHROME = new Set(["post-info", "button", "shortcode", "html", "spacer", "divider", "icon"]);

/**
 * Article body of an Elementor-built blog post (the news posts): the page's top-level heading / text /
 * image / video widgets, from the first one until the old sidebar starts (TOC, "लेटेस्ट न्यूज़", post
 * grids, web stories, prev/next shortcode). The repeated title and the date / button chrome are dropped;
 * an Elementor video widget becomes a bare YouTube embed so the post's video facade picks it up.
 */
export function extractElementorPost(html: string, title: string): string {
  const titleText = stripTags(title).replace(/\s+/g, " ").trim();
  const out: string[] = [];
  const re = /<div class="elementor-element [^"]*elementor-widget-([a-z-]+)[^"]*"[^>]*>/g;
  let started = false;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    const type = m[1];
    const end = divEnd(html, m.index);
    re.lastIndex = end; // nested widgets belong to this one
    if (!ARTICLE_WIDGETS.has(type)) {
      if (started && !LEADING_CHROME.has(type)) break;
      if (started && type === "shortcode" && /Previous Post|इस लेख में|लेटेस्ट/.test(html.slice(m.index, end))) break;
      continue;
    }
    const block = html.slice(m.index, end);
    const inner = (block.match(/<div class="elementor-widget-container">([\s\S]*)<\/div>\s*<\/div>\s*$/)?.[1] ?? "").trim();
    if (type === "heading") {
      const text = stripTags(inner).replace(/\s+/g, " ").trim();
      // the repeated post title, and the "News" label above it
      if (!text || text === titleText || (!started && /^<h1\b/.test(inner)) || (!started && /^news$/i.test(text))) continue;
      out.push(inner.replace(/\sclass="[^"]*"/g, "").replace(/^<h1\b/, "<h2").replace(/<\/h1>$/, "</h2>"));
    } else if (type === "video") {
      const url = m[0].match(/youtube_url&quot;:&quot;(.*?)&quot;/)?.[1]?.replace(/\\\//g, "/");
      if (url) out.push(`<figure class="wp-block-embed"><div class="wp-block-embed__wrapper">${url}</div></figure>`);
    } else if (inner) {
      out.push(inner);
    }
    if (type === "text-editor") started = true;
  }
  return (
    out
      .join("\n")
      // the editor's inline font sizes / margins would override the article typography
      .replace(/(<(?:p|span|h[2-6]|li|ul|ol|strong|b|em)\b[^>]*?)\sstyle="[^"]*"/g, "$1")
      // empty spacer paragraphs
      .replace(/<p\b[^>]*>(?:\s|&nbsp;|&#160;|<br\s*\/?>|<span\b[^>]*>\s*(?:&nbsp;)?\s*<\/span>)*<\/p>/g, "")
  );
}

/** Adds ids to h2/h3 headings (anchors for the sidebar TOC), rewrites internal links, and returns the TOC. */
export function prepareArticle(html: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  let n = 0;
  const withIds = html.replace(/<(h[23])([^>]*)>([\s\S]*?)<\/\1>/g, (_m, tag: string, attrs: string, inner: string) => {
    const text = stripTags(inner);
    if (!text) return _m;
    n += 1;
    const id = `toc-${n}`;
    toc.push({ id, text, level: tag === "h2" ? 2 : 3 });
    const cleaned = attrs.replace(/\sid="[^"]*"/, "");
    return `<${tag}${cleaned} id="${id}">${inner}</${tag}>`;
  });
  return { html: rewriteInternalLinks(withIds), toc };
}

/**
 * Body copy of the Elementor "About" page: only the text widgets in its left column (between the
 * `left-container` and the sidebar's `post_container`), so the hero label and sidebar widgets are dropped.
 */
export function extractAboutText(html: string): string {
  const start = html.indexOf("left-container");
  const end = html.indexOf("post_container");
  const scope = html.slice(start === -1 ? 0 : start, end === -1 ? undefined : end);
  const out: string[] = [];
  const re =
    /<div class="elementor-element [^"]*elementor-widget-text-editor[^"]*"[^>]*>\s*<div class="elementor-widget-container">([\s\S]*?)<\/div>\s*<\/div>/g;
  for (const m of scope.matchAll(re)) {
    const inner = m[1].trim();
    if (inner) out.push(inner);
  }
  return rewriteInternalLinks(out.join("\n"));
}
