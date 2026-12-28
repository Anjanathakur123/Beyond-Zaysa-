/**
 * Text helpers for HTML that came from WordPress. Plain module with no imports, so node:test can load it
 * (lib/wordpress.ts re-exports decodeEntities and stripTags for the code that already imports them from there).
 */

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
};

export function decodeEntities(input: string): string {
  return input.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : match;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });
}

export function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Closes the quote of a style attribute that WordPress left open: some vrat kathas have <p style="margin-bottom: 16px; >,
 * which a browser or tag parser reads as one attribute running on into the paragraph's text and the next tag.
 */
export function closeStyleQuotes(html: string): string {
  return html.replace(/<p style="([^"<>]*)>/g, '<p style="$1">');
}
