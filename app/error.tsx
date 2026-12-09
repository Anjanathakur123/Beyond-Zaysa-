"use client";

import Link from "next/link";
import { useEffect } from "react";
import { PAGE_ERROR_COPY } from "@/lib/state-copy";
import { MORE_BUTTON } from "./_components/button-styles";
import { Container } from "./_components/SectionHeading";
import { StateError } from "./_components/StateViews";

/**
 * Shown when a page throws, which here means WordPress couldn't be reached (resolve() in app/[...path]/page.tsx
 * only returns null when WordPress answered and had no match, so that case stays a 404). Not indexable.
 */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    const digest = (error as { digest?: string } | null)?.digest;
    console.error("[beyond-zasya] page error:", error, digest ? `(digest ${digest})` : "");
  }, [error]);

  return (
    <main id="main" className="flex-1 bg-bz-cream py-20">
      <meta name="robots" content="noindex" />
      <title>{`${PAGE_ERROR_COPY.title} - BeyondZasya`}</title>
      <Container className="flex flex-col items-center gap-4 text-center">
        <StateError title={PAGE_ERROR_COPY.title} onRetry={retry} />
        <Link href={PAGE_ERROR_COPY.home.href} className={MORE_BUTTON}>
          {PAGE_ERROR_COPY.home.label}
        </Link>
      </Container>
    </main>
  );
}
