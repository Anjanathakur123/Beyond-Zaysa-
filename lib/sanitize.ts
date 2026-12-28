import sanitizeHtml from "sanitize-html";

/**
 * Allowlist for HTML that reaches the page through dangerouslySetInnerHTML: WordPress post/page bodies and
 * descriptions, after this app's own transforms (lib/article.ts, lib/post-html.ts). Anything not listed here is
 * dropped: <script>, <style>, forms, event-handler attributes, javascript:/data: URLs, iframes from other hosts.
 * A compromised WordPress account can then change the words on the site, but not run script on it.
 *
 * Server-side only (the components that call it are server components); it is not meant for the client bundle.
 */
/** The one inline style kept: WordPress nested lists use `<li style="list-style-type: none;">` to hide the outer bullet. */
const LIST_STYLE_TYPE = /(?:^|;)\s*list-style-type\s*:\s*(none|disc|circle|square|decimal|lower-alpha|upper-alpha|lower-roman|upper-roman)\s*(?=;|$)/i;

/**
 * Rewrites a list tag's `style` to only `list-style-type: <keyword>` (or drops it). Done here instead of with
 * sanitize-html's allowedStyles because that parses the style with PostCSS, which uses Math.random and is not
 * allowed while prerendering under cacheComponents.
 */
function keepListStyleType(tagName: string, attribs: sanitizeHtml.Attributes): sanitizeHtml.Tag {
  const { style, ...rest } = attribs;
  const keyword = style?.match(LIST_STYLE_TYPE)?.[1]?.toLowerCase();
  return { tagName, attribs: keyword ? { ...rest, style: `list-style-type: ${keyword}` } : rest };
}

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    // text
    "p", "br", "hr", "span", "div", "strong", "b", "em", "i", "u", "s", "del", "ins", "mark", "small", "sub", "sup",
    "abbr", "cite", "q", "code", "pre", "kbd", "blockquote",
    "h1", "h2", "h3", "h4", "h5", "h6",
    // lists
    "ul", "ol", "li", "dl", "dt", "dd",
    // links and media
    "a", "img", "figure", "figcaption", "picture", "source", "iframe",
    // tables
    "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption", "colgroup", "col",
    // this app's own markup: FAQ accordion, YouTube facade (button + play icon)
    "details", "summary", "button", "svg", "path",
  ],
  allowedAttributes: {
    // No inline `style` except list-style-type on lists (see keepListStyleType): other styles could overlay the
    // page. Alignment etc. come through WordPress's classes.
    "*": ["class", "id", "title", "lang", "dir", "aria-label", "aria-hidden"],
    a: ["href", "name", "target", "rel"],
    ul: ["style"],
    li: ["style"],
    img: ["src", "srcset", "sizes", "alt", "width", "height", "loading", "decoding"],
    source: ["srcset", "sizes", "type", "media"],
    iframe: ["src", "width", "height", "allow", "allowfullscreen", "frameborder", "loading"],
    th: ["colspan", "rowspan", "scope"],
    td: ["colspan", "rowspan"],
    col: ["span"],
    ol: ["start", "reversed", "type", "style"],
    details: ["open"],
    button: ["type", "data-yt", "data-title"],
    svg: ["viewbox", "width", "height", "fill", "xmlns"],
    path: ["d", "fill"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["http", "https"], source: ["http", "https"], iframe: ["https"] },
  allowProtocolRelative: false,
  // The style value is already reduced to one safe declaration by transformTags, so PostCSS is not needed.
  parseStyleAttributes: false,
  // YouTube embeds only (lib/post-html.ts turns most of them into a click-to-load facade anyway).
  allowedIframeHostnames: ["www.youtube.com", "youtube.com", "www.youtube-nocookie.com"],
  // Contents of these are dropped with the tag, not kept as text.
  nonTextTags: ["script", "style", "textarea", "option", "noscript", "template"],
  // A link that opens a new tab cannot reach back into this page.
  transformTags: {
    ul: keepListStyleType,
    ol: keepListStyleType,
    li: keepListStyleType,
    a: (tagName, attribs) => {
      if (attribs.target === "_blank") {
        const rel = new Set((attribs.rel ?? "").split(/\s+/).filter(Boolean));
        rel.add("noopener").add("noreferrer");
        return { tagName, attribs: { ...attribs, rel: [...rel].join(" ") } };
      }
      return { tagName, attribs };
    },
  },
};

/** Cleans HTML from WordPress (or derived from it) before it is rendered with dangerouslySetInnerHTML. */
export function sanitizeWpHtml(html: string): string {
  if (!html) return "";
  return sanitizeHtml(html, OPTIONS);
}
