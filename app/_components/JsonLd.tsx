import { getLang } from "@/lib/lang";
import { getSeoHead } from "@/lib/seo";

/**
 * Rank Math's JSON-LD blocks for a WordPress URL. Render once per page, never in a layout. They describe the Hindi
 * page, so the English page (not indexed yet) has none.
 */
export async function JsonLd({ wpUrl }: { wpUrl: string }) {
  if ((await getLang()) === "en") return null;
  const head = await getSeoHead(wpUrl);
  if (!head || head.jsonLd.length === 0) return null;
  return (
    <>
      {head.jsonLd.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: s.replace(/</g, "\\u003c") }} />
      ))}
    </>
  );
}
