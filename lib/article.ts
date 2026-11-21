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
  const endMarker = html.indexOf("Previous Post");
  const scope = html.slice(startMarker === -1 ? 0 : startMarker, endMarker === -1 ? undefined : endMarker);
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
  return out.join("\n");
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
