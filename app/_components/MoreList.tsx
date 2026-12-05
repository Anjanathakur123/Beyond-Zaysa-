import Link from "next/link";
import { hindiOnlyTitle } from "@/lib/post-html";
import { toSitePath } from "@/lib/routes";
import type { Post } from "@/lib/wordpress";
import { EMPTY_COPY } from "@/lib/state-copy";
import { StateEmpty, StateError } from "./StateViews";

/**
 * "और कथाएँ / और लेख" band above the newsletter: Tiro heading, "सभी N" link to the archive, and a ruled list
 * of titles with "सुनें और पढ़ें". Shared by posts and vrat kathas.
 */
export function MoreList({
  heading,
  allHref,
  total,
  posts,
  wide = false,
  failed = false,
}: {
  heading: string;
  allHref: string;
  total: number;
  posts: Post[];
  /** Blog posts: as wide as the site Container (1332px); vrat kathas keep the 760px reading column. */
  wide?: boolean;
  /** The list could not be fetched: show the error state (with retry) instead of an empty band. */
  failed?: boolean;
}) {
  return (
    <section className="border-t border-hz-rule bg-hz-band">
      <div className={`mx-auto flex ${wide ? "w-full max-w-[1332px] md:py-12" : "max-w-[760px] md:px-8 md:py-12"} flex-col gap-4 px-4 py-8`}>
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-hz-display text-2xl font-normal text-bz-brown md:text-[30px]">{heading}</h2>
          {!failed && total > 0 && (
            <Link href={allHref} className="whitespace-nowrap py-2.5 text-[15px] font-semibold text-hz-link underline hover:text-bz-brown">
              सभी {total}
            </Link>
          )}
        </div>
        {failed ? (
          <StateError compact />
        ) : posts.length === 0 ? (
          <StateEmpty compact message={EMPTY_COPY.more} hub={{ href: allHref, label: "सभी देखें" }} />
        ) : (
          <ul className="flex flex-col">
            {posts.map((p) => (
              <li key={p.id} className="border-t border-hz-rule-strong last:border-b">
                <a href={toSitePath(p.link)} className="group flex min-h-[52px] items-center justify-between gap-3 py-2 no-underline">
                  <span className="text-lg font-semibold text-hz-ink group-hover:text-hz-link">{hindiOnlyTitle(p.title)}</span>
                  <span className="whitespace-nowrap text-sm font-semibold text-hz-link">सुनें और पढ़ें</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
