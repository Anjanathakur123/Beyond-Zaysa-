/**
 * Dependency-free excerpt cleanup (kept apart from wordpress.ts so `node --test` can import it).
 *
 * Elementor-built kathas and news posts have excerpts that open with the page's own button text:
 * "[title] Listen Katha [title again] <first sentence>…". Remove the leading title, the "Listen Katha"
 * label and the repeated title so the excerpt starts with the real text.
 */

const LISTEN_LABEL = /(?:listen\s+(?:katha|article|story|news)|कथा\s+सुनें|लेख\s+सुनें)\b[\s:–—-]*/i;
/** The label counts as page chrome only when it sits this close to the start. */
const MAX_LEAD = 160;

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

/** Removes `title` from the start of `text` (case-insensitive, whitespace-tolerant); `text` unchanged otherwise. */
function dropLeading(text: string, title: string): string {
  if (!title) return text;
  const t = squash(title).toLowerCase();
  const head = text.slice(0, t.length);
  if (head.toLowerCase() !== t) return text;
  const rest = text.slice(t.length);
  // only at a word / punctuation boundary, not inside a longer word
  if (/^[\p{L}\p{M}\p{N}]/u.test(rest) && /[\p{L}\p{M}\p{N}]$/u.test(head)) return text;
  return rest.replace(/^[\s:–—|-]+/, "");
}

/**
 * "Title Listen Katha Title Body…" -> "Body…". What comes before the label (the page's own title or SEO
 * title) goes with it, then a repeat of the title or of that lead. Text without the label is returned
 * unchanged apart from whitespace.
 */
export function cleanListenLead(text: string, title = ""): string {
  const input = squash(text);
  const label = LISTEN_LABEL.exec(input);
  if (!label || label.index > MAX_LEAD) return input;
  const lead = input.slice(0, label.index).trim();
  let rest = input.slice(label.index + label[0].length);
  rest = dropLeading(rest, title);
  rest = dropLeading(rest, lead);
  return rest.trim();
}
