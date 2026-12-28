"use client";

import Link from "next/link";
import { useEffect } from "react";
import { PAGE_ERROR_COPY } from "@/lib/state-copy";
import { MORE_BUTTON } from "../_components/button-styles";
import { Container } from "../_components/SectionHeading";
import { StateError } from "../_components/StateViews";
import { usePageLang } from "../_components/language";

/**
 * Shown when a page throws, which here means WordPress couldn't be reached (resolvePath() in lib/resolve-path.ts
 * only returns null when WordPress answered and had no match, so that case stays a 404). Not indexable. A client
 * component, so it can't read the [lang] root param: the language comes from the URL (usePageLang).
 */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  const lang = usePageLang();
  const copy = PAGE_ERROR_COPY[lang];
  useEffect(() => {
    const digest = (error as { digest?: string } | null)?.digest;
    console.error("[beyond-zasya] page error:", error, digest ? `(digest ${digest})` : "");
  }, [error]);

  return (
    <main id="main" className="flex-1 bg-bz-cream py-20">
      <meta name="robots" content="noindex" />
      <title>{`${copy.title} - BeyondZasya`}</title>
      <Container className="flex flex-col items-center gap-4 text-center">
        <StateError title={copy.title} onRetry={retry} lang={lang} />
        <Link href={copy.home.href} className={MORE_BUTTON}>
          {copy.home.label}
        </Link>
      </Container>
    </main>
  );
}
