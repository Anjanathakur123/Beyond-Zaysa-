import type { ReactNode } from "react";
import type { Lang } from "@/lib/english-path";
import { TocDesktop, TocMobile } from "./Toc";

export type ReadingTocItem = { id: string; title: string };

/**
 * Shared reading layout of articles, kathas and the Ekadashi page.
 * - `children`: the body, in the left column. Desktop (lg+) uses a fixed reading measure: the body track is
 *   up to 44rem (704px) and the side column takes the rest (at least 18rem), out to the hero's right edge. 44rem
 *   keeps Hindi body text (Mukta 19-20px, about 0.53em per grapheme) at roughly 60-72 graphemes per line, where
 *   the old 70 / 30 split gave 80+ at 1440px. Lines mixing in English run longer, as Latin letters are narrower.
 *   Under ~1200px the side column holds at 18rem and only the body narrows; below lg it is one column.
 * - `toc`: contents list built from the body headings. Desktop (lg+): sticky side column; below lg: a
 *   collapsible box at the top of the body, like the privacy page's "इस पेज में".
 * - `asideLabel`: the side column's accessible name; "<tocLabel> और पंचांग" unless given (the English article's differs).
 * - `aside`: the panchang card. It sits in the side column under the contents on desktop and after the body
 *   on small screens, never inside the reading column.
 * - `after`: full-width content below the body (the Ekadashi calendar); `end`: share row, previous / next, author.
 */
export function ReadingLayout({
  toc,
  tocLabel = "इस लेख में",
  asideLabel = `${tocLabel} और पंचांग`,
  lang = "hi",
  aside,
  after,
  end,
  children,
}: {
  toc: ReadingTocItem[];
  tocLabel?: string;
  asideLabel?: string;
  lang?: Lang;
  aside?: ReactNode;
  after?: ReactNode;
  end?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[1332px] flex-col gap-10 px-4 pb-10 pt-7 md:pb-[72px] md:pt-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,44rem)_minmax(18rem,1fr)] lg:gap-x-12">
        <article className="flex min-w-0 flex-col gap-6">
          {toc.length > 1 && <TocMobile items={toc} label={tocLabel} lang={lang} />}
          {children}
        </article>
        {(toc.length > 1 || aside) && (
          <aside aria-label={asideLabel} className="min-w-0">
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
