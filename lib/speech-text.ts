/**
 * Text preparation for reading an article aloud. Shared by the browser reader (ListenBar) and the
 * server voice (/api/listen), so both speak exactly the same words. No server-only imports here.
 */

/** Drops what a voice would read out as symbols: [notes], links, markdown stars, quotes, brackets, slashes. */
export function speakable(text: string): string {
  return text
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/&/g, " और ")
    .replace(/(\S)-(\S)/g, "$1 $2")
    .replace(/\s*[–—-]+\s*/g, ", ")
    .replace(/[*_#•·|/\\"“”‘’'()[\]{}<>~^=+]/g, " ")
    .replace(/\s*,(\s*,)+/g, ",")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when a line has anything to say (not just punctuation). */
export const hasWords = (s: string) => /[\p{L}\p{N}]/u.test(s);

/**
 * Splits text (one paragraph per line) into pieces of at most `max` characters, breaking between sentences.
 * Each piece is a list of paragraphs so callers can pause between them.
 */
export function chunkParagraphs(text: string, max: number): string[][] {
  const out: string[][] = [];
  let cur: string[] = [];
  let len = 0;
  const push = (s: string) => {
    if (len && len + s.length > max) {
      out.push(cur);
      cur = [];
      len = 0;
    }
    cur.push(s);
    len += s.length;
  };
  for (const para of text.split(/\n+/).map((p) => speakable(p)).filter(hasWords)) {
    if (para.length <= max) {
      push(para);
      continue;
    }
    let part = "";
    for (const s of para.match(/[^।?!.]+[।?!.]*\s*/g) ?? [para]) {
      if (part && (part + s).length > max) {
        push(part.trim());
        part = "";
      }
      part += s;
    }
    if (part.trim()) push(part.trim());
  }
  if (cur.length) out.push(cur);
  return out;
}

/** URL of the server-voiced MP3 for a post or vrat katha (see app/api/listen). The date makes each version unique. */
export function listenSrc(kind: "post" | "vrat", post: { slug: string; modified: string }): string {
  return `/api/listen?kind=${kind}&slug=${encodeURIComponent(post.slug)}&v=${encodeURIComponent(post.modified)}`;
}
