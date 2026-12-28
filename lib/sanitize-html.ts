/**
 * Removes what can run code from HTML that came back from an outside service (the translated article): <script>
 * elements, on* event attributes and javascript: / vbscript: / data:text/html addresses. Everything else is left as it
 * is. Plain module with no imports, so node:test can load it.
 */

const SCRIPT_ELEMENT = /<script\b[^>]*?(?:\/>|>[\s\S]*?<\/script\s*>)/gi;
/** A script tag the element pattern did not pair (no closing tag), and any leftover closing tag. */
const SCRIPT_TAG = /<\/?script\b[^>]*>/gi;
/** An opening tag; quoted attribute values may contain ">". */
const OPENING_TAG = /<[a-zA-Z][\w:-]*(?:"[^"]*"|'[^']*'|[^'">])*>/g;
/** One attribute and its separator: a space, quote or slash before it (none is needed right after a closing quote). */
const ATTRIBUTE = /(?:[\s"'/]+|(?<=["']))([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]*)))?/g;

const ADDRESS_ATTRIBUTES = new Set(["href", "src", "xlink:href", "action", "formaction"]);
const UNSAFE_ADDRESS = /^(?:javascript|vbscript|data:text\/html)/;

/** The address as a browser reads it: entities decoded, control characters and spaces dropped, lower-cased. */
function normalizeAddress(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_m, hex: string) => String.fromCodePoint(parseInt(hex, 16) || 0))
    .replace(/&#(\d+);?/g, (_m, dec: string) => String.fromCodePoint(Number(dec) || 0))
    .replace(/&(?:colon|tab|newline);/gi, (m) => (m.toLowerCase() === "&colon;" ? ":" : ""))
    .replace(/[\u0000-\u0020\u007f-\u009f]/g, "")
    .toLowerCase();
}

function isUnsafeAttribute(name: string, value: string | undefined): boolean {
  const lower = name.toLowerCase();
  if (/^on\w/.test(lower) || lower === "srcdoc") return true;
  return ADDRESS_ATTRIBUTES.has(lower) && value !== undefined && UNSAFE_ADDRESS.test(normalizeAddress(value));
}

function cleanTag(tag: string): string {
  return tag.replace(ATTRIBUTE, (match, name: string, doubleQuoted?: string, singleQuoted?: string, bare?: string) =>
    isUnsafeAttribute(name, doubleQuoted ?? singleQuoted ?? bare) ? "" : match,
  );
}

/** `html` without <script> elements, on* attributes and script-running addresses. */
export function stripActiveContent(html: string): string {
  let out = html;
  // Repeat until nothing is left to remove: "<scr<script></script>ipt>" must not rebuild a script tag.
  for (let previous = ""; previous !== out; ) {
    previous = out;
    out = out.replace(SCRIPT_ELEMENT, "").replace(SCRIPT_TAG, "");
  }
  return out.replace(OPENING_TAG, cleanTag);
}
