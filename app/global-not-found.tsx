import type { Metadata } from "next";
import { SITE_COPY } from "@/lib/site-copy";
import "./globals.css";
import { FONT_VARIABLES } from "./_components/fonts";
import { NotFoundView } from "./_components/NotFoundView";

export const metadata: Metadata = {
  title: SITE_COPY.hi.notFound.metaTitle,
};

/**
 * A URL that matches no route at all (every page sits under app/[lang], so there is no layout to wrap a 404 in). Rare:
 * proxy.ts sends unknown page URLs to the not-found page of their language (app/[lang]/not-found.tsx), so this is
 * mostly reached by paths the proxy skips. The language can't be told here, so it says it in Hindi and in English.
 */
export default function GlobalNotFound() {
  return (
    <html lang="hi" className={`${FONT_VARIABLES} antialiased`}>
      <body className="bg-bz-cream">
        <NotFoundView lang="hi" alsoIn="en" />
      </body>
    </html>
  );
}
