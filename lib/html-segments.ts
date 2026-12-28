/**
 * Splits an HTML article into the pieces of text a translator should see, and puts the translations back. The markup is
 * kept exactly as it was: only text nodes and the alt / title attributes are replaced. Plain module (one import of a
 * plain module), so node:test can load it.
 */
import { decodeEntities } from "./html-text.ts";

/** A comment, or a tag whose quoted attributes may contain ">". Group 1 is "/" for a closing tag, 2 the name, 3 "/" for self-closing. */
const TAG = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)(?:"[^"]*"|'[^']*'|[^'">])*?(\/?)>/g;
/** One attribute of a tag: $1 is its name, $2 its value with the quotes (none for a bare attribute). Quoted values are taken whole. */
const ATTRIBUTE = /\s+([^\s"'<>/=]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+))?/g;
/** The attributes that hold text a reader sees. */
const TRANSLATED_ATTRIBUTES = new Set(["alt", "title"]);
/** Elements whose content is code or data, never prose. */
const SKIPPED_ELEMENTS = new Set(["script", "style", "code", "pre"]);
/** A text with no letter in it (a number, a dash, a space) has nothing to translate. */
const HAS_LETTER = /\p{L}/u;
/** A sentence end (danda, full stop, question or exclamation mark) with the whitespace after it. */
const SENTENCE_END = /(?<=[।.?!])\s+/;

/**
 * The markup around the texts: `literals[i]` comes before text i and the last literal after the last text, so a
 * template has one literal more than it has texts. `attribute[i]` says text i sits inside a quoted attribute.
 */
type HtmlTemplate = { literals: string[]; attribute: boolean[] };

type SegmentedHtml = { template: HtmlTemplate; texts: string[] };

/** "&" is escaped unless it already starts an entity, so an entity this module couldn't decode (&copy;) survives the round trip. */
function escapeText(text: string, attribute: boolean): string {
  const escaped = text.replace(/&(?!(?:#x[0-9a-f]+|#\d+|[a-z]+);)/gi, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return attribute ? escaped.replace(/"/g, "&quot;").replace(/'/g, "&#39;") : escaped;
}

/**
 * Cuts a text after every sentence end, so each sentence is translated on its own: the model glues the sentences of a
 * longer input together ("civilization.Here's"). A sentence stays whole however long it is, and a piece with no letter
 * (the "1." of a numbered line) goes with the sentence after it.
 */
function splitSentences(text: string): string[] {
  const pieces: string[] = [];
  let carry = "";
  for (const sentence of text.split(SENTENCE_END)) {
    const joined = carry ? `${carry} ${sentence}` : sentence;
    if (HAS_LETTER.test(joined)) {
      pieces.push(joined);
      carry = "";
    } else {
      carry = joined;
    }
  }
  // A trailing letterless piece ("... है। 5.") stays with the sentence before it.
  if (carry && pieces.length > 0) pieces[pieces.length - 1] += ` ${carry}`;
  return pieces;
}

/** Collects literals and texts in order, so the template and the texts stay in step. */
class Builder {
  private literals: string[] = [];
  private attribute: boolean[] = [];
  private texts: string[] = [];
  private literal = "";

  addLiteral(markup: string) {
    this.literal += markup;
  }

  addText(text: string, attribute: boolean) {
    this.literals.push(this.literal);
    this.literal = "";
    this.attribute.push(attribute);
    this.texts.push(text);
  }

  /** A text node: its edge whitespace stays as markup, and what is between is cut into sentences. */
  addTextNode(raw: string) {
    const core = raw.trim();
    const text = decodeEntities(core).replace(/\s+/g, " ");
    if (!HAS_LETTER.test(text)) return this.addLiteral(raw);
    const start = raw.indexOf(core);
    this.addLiteral(raw.slice(0, start));
    splitSentences(text).forEach((piece, i) => {
      if (i > 0) this.addLiteral(" ");
      this.addText(piece, false);
    });
    this.addLiteral(raw.slice(start + core.length));
  }

  /** A tag: its alt / title values are texts, the rest of it is markup. */
  addTag(tag: string) {
    let last = 0;
    for (const match of tag.matchAll(ATTRIBUTE)) {
      const [whole, name, value] = match;
      if (!TRANSLATED_ATTRIBUTES.has(name.toLowerCase()) || !value || !/^["']/.test(value)) continue;
      const text = decodeEntities(value.slice(1, -1)).trim();
      if (!HAS_LETTER.test(text)) continue;
      const valueStart = match.index + whole.length - value.length;
      this.addLiteral(tag.slice(last, valueStart + 1));
      this.addText(text, true);
      last = valueStart + value.length - 1;
    }
    this.addLiteral(tag.slice(last));
  }

  build(): SegmentedHtml {
    return { template: { literals: [...this.literals, this.literal], attribute: this.attribute }, texts: this.texts };
  }
}

/**
 * Finds the texts to translate in `html`: every text node, and the alt / title attributes. Left alone: tags, comments,
 * everything inside script, style, code and pre, and any text with no letter in it. Entities are decoded, so the
 * translator sees real characters; fromSegments() escapes them again.
 */
export function toSegments(html: string): SegmentedHtml {
  const builder = new Builder();
  let skipName: string | null = null;
  let skipDepth = 0;
  let position = 0;

  for (const match of html.matchAll(TAG)) {
    const [tag, closing, name, selfClosing] = match;
    const between = html.slice(position, match.index);
    position = match.index + tag.length;

    if (skipName) {
      builder.addLiteral(between + tag);
      if (name?.toLowerCase() === skipName && !selfClosing) skipDepth += closing ? -1 : 1;
      if (skipDepth === 0) skipName = null;
      continue;
    }
    if (between) builder.addTextNode(between);
    if (tag.startsWith("<!--")) {
      builder.addLiteral(tag);
      continue;
    }
    builder.addTag(tag);
    if (!closing && !selfClosing && SKIPPED_ELEMENTS.has(name.toLowerCase())) {
      skipName = name.toLowerCase();
      skipDepth = 1;
    }
  }

  const tail = html.slice(position);
  if (skipName) builder.addLiteral(tail);
  else if (tail) builder.addTextNode(tail);
  return builder.build();
}

/** The HTML with each text of `texts` (translated, in the order toSegments() gave them) back in its place. */
export function fromSegments(template: HtmlTemplate, texts: string[]): string {
  if (texts.length !== template.attribute.length) {
    throw new Error(`Expected ${template.attribute.length} translated texts, got ${texts.length}`);
  }
  let html = "";
  texts.forEach((text, i) => {
    html += template.literals[i] + escapeText(text, template.attribute[i]);
  });
  return html + template.literals[texts.length];
}
