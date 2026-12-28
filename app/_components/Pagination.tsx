import Link from "next/link";
import { localHref, type Lang } from "@/lib/english-path";
import { pagedHref } from "@/lib/pagination";
import { SITE_COPY } from "@/lib/site-copy";

function pageList(current: number, total: number): (number | "gap")[] {
  const set = new Set<number>([1, total, current - 1, current, current + 1]);
  if (current <= 2) {
    set.add(2);
    set.add(3);
  }
  const nums = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push("gap");
    out.push(n);
  });
  return out;
}

const pill =
  "flex items-center justify-center rounded-xl text-base active:scale-[0.97] motion-safe:transition-[scale,background-color,color] motion-safe:duration-150 motion-safe:ease-out-strong";
const pillLink = `${pill} border border-[#C9B691] font-semibold text-hz-ink hover:bg-hz-band`;

/**
 * Redesigned pill pagination (Prev / numbers / Next) used by the new-design listings. Links use /page/N/
 * (lib/pagination.ts), under /en/ on English pages.
 */
export function PagePills({ basePath, current, total, lang }: { basePath: string; current: number; total: number; lang: Lang }) {
  if (total <= 1) return null;
  const copy = SITE_COPY[lang].pagination;
  const href = (n: number) => localHref(pagedHref(basePath, n), lang);
  return (
    <nav aria-label={copy.label} className="flex flex-wrap items-center justify-center gap-2 pt-2">
      {current > 1 && (
        <Link href={href(current - 1)} rel="prev" className={`${pillLink} h-11 px-[18px]`}>
          {copy.previous}
        </Link>
      )}
      {pageList(current, total).map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} aria-hidden className="flex size-11 items-center justify-center text-base text-hz-caption">
            …
          </span>
        ) : p === current ? (
          <span key={p} aria-current="page" className={`${pill} size-11 bg-bz-brown font-bold text-hz-page`}>
            {p}
          </span>
        ) : (
          <Link key={p} href={href(p)} aria-label={`${copy.page} ${p}`} className={`${pillLink} size-11`}>
            {p}
          </Link>
        ),
      )}
      {current < total && (
        <Link href={href(current + 1)} rel="next" className={`${pillLink} h-11 px-[18px]`}>
          {copy.next}
        </Link>
      )}
    </nav>
  );
}
