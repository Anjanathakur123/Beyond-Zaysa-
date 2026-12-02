import Link from "next/link";
import { pagedHref } from "@/lib/pagination";

export function pageList(current: number, total: number): (number | "gap")[] {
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

const item =
  "inline-flex min-h-11 min-w-8 items-center justify-center rounded px-1.5 text-sm text-bz-brown active:scale-[0.97] motion-safe:transition-[scale,background-color,color] motion-safe:duration-150 motion-safe:ease-out-strong";

/** Numbered pagination with ellipsis + Next, active = brown square (live). Links use /page/N/ (lib/pagination.ts). */
export function Pagination({ basePath, current, total }: { basePath: string; current: number; total: number }) {
  if (total <= 1) return null;
  const href = (n: number) => pagedHref(basePath, n);
  return (
    <nav aria-label="Pagination" className="flex justify-center pt-5">
      <ul className="flex flex-wrap items-center justify-center gap-0.5">
        {current > 1 && (
          <li>
            <Link href={href(current - 1)} rel="prev" className={`${item} px-2.5 hover:bg-bz-brown/10`}>
              « Prev
            </Link>
          </li>
        )}
        {pageList(current, total).map((p, i) =>
          p === "gap" ? (
            <li key={`gap-${i}`} aria-hidden className="px-1 text-sm text-bz-brown">
              …
            </li>
          ) : p === current ? (
            <li key={p}>
              <span aria-current="page" className={`${item} bg-bz-brown text-white`}>
                {p}
              </span>
            </li>
          ) : (
            <li key={p}>
              <Link href={href(p)} aria-label={`Page ${p}`} className={`${item} hover:bg-bz-brown/10`}>
                {p}
              </Link>
            </li>
          ),
        )}
        {current < total && (
          <li>
            <Link href={href(current + 1)} rel="next" className={`${item} px-2.5 hover:bg-bz-brown/10`}>
              Next »
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}

const pill =
  "flex items-center justify-center rounded-xl text-base active:scale-[0.97] motion-safe:transition-[scale,background-color,color] motion-safe:duration-150 motion-safe:ease-out-strong";
const pillLink = `${pill} border border-[#C9B691] font-semibold text-hz-ink hover:bg-hz-band`;

/** Redesigned pill pagination (Prev / numbers / Next) used by the new-design listings. Links use /page/N/ (lib/pagination.ts). */
export function PagePills({ basePath, current, total }: { basePath: string; current: number; total: number }) {
  if (total <= 1) return null;
  const href = (n: number) => pagedHref(basePath, n);
  return (
    <nav aria-label="पेज" className="flex flex-wrap items-center justify-center gap-2 pt-2">
      {current > 1 && (
        <Link href={href(current - 1)} rel="prev" className={`${pillLink} h-11 px-[18px]`}>
          पिछला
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
          <Link key={p} href={href(p)} aria-label={`पेज ${p}`} className={`${pillLink} size-11`}>
            {p}
          </Link>
        ),
      )}
      {current < total && (
        <Link href={href(current + 1)} rel="next" className={`${pillLink} h-11 px-[18px]`}>
          अगला
        </Link>
      )}
    </nav>
  );
}
