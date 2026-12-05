import type { ReactNode } from "react";
import { TocDesktop, TocMobile } from "./Toc";

export type ReadingTocItem = { id: string; title: string };

/**
 * Shared reading layout of articles, kathas and the Ekadashi page.
 * - `children`: the body, in the left column. Desktop (lg+) splits the container 70 / 30 (body / side column),
 *   as the user asked; the body fills its column.
 * - `toc`: contents list built from the body headings. Desktop (lg+): sticky side column; below lg: a
 *   collapsible box at the top of the body, like the privacy page's "इस पेज में".
 * - `aside`: the panchang card. It sits in the side column under the contents on desktop and after the body
 *   on small screens, never inside the reading column.
 * - `after`: full-width content below the body (the Ekadashi calendar); `end`: share row, previous / next, author.
 */
export function ReadingLayout({
  toc,
  tocLabel = "इस लेख में",
  aside,
  after,
  end,
  children,
}: {
  toc: ReadingTocItem[];
  tocLabel?: string;
  aside?: ReactNode;
  after?: ReactNode;
  end?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[1332px] flex-col gap-10 px-4 pb-10 pt-7 md:pb-[72px] md:pt-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] lg:gap-x-12">
        <article className="flex min-w-0 flex-col gap-6">
          {toc.length > 1 && <TocMobile items={toc} label={tocLabel} />}
          {children}
        </article>
        {(toc.length > 1 || aside) && (
          <aside aria-label={`${tocLabel} और पंचांग`} className="min-w-0">
            <div className="flex flex-col gap-8 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto lg:pr-1">
              {toc.length > 1 && (
                <nav aria-label={tocLabel} className="hidden flex-col gap-3 lg:flex">
                  <span className="text-[13px] font-bold tracking-[0.06em] text-hz-link">{tocLabel}</span>
                  <TocDesktop items={toc} />
                </nav>
              )}
              {aside}
            </div>
          </aside>
        )}
      </div>
      {after}
      {end}
    </div>
  );
}
