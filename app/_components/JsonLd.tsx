import { getLang } from "@/lib/lang";
import { getSeoHead } from "@/lib/seo";

/** One JSON-LD script element. A string is a block already serialised; anything else is serialised here. */
export function JsonLdScript({ data }: { data: string | object }) {
  const json = typeof data === "string" ? data : JSON.stringify(data);
  // "<" is escaped so the data can't close the script element.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json.replace(/</g, "\\u003c") }} />;
}

/**
 * The page's JSON-LD. Render once per page, never in a layout. Hindi: Rank Math's blocks for the WordPress URL. Rank
 * Math describes only the Hindi page, so an English page gets `english`, built by lib/json-ld.ts (none without it).
 */
export async function JsonLd({ wpUrl, english }: { wpUrl: string; english?: object }) {
  if ((await getLang()) === "en") return english ? <JsonLdScript data={english} /> : null;
  const head = await getSeoHead(wpUrl);
  if (!head || head.jsonLd.length === 0) return null;
  return (
    <>
      {head.jsonLd.map((s, i) => (
        <JsonLdScript key={i} data={s} />
      ))}
    </>
  );
}
