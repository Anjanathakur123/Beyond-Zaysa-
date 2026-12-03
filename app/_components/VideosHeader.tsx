import Link from "next/link";

/** Breadcrumb + h1 for /videos. Plain component (no hooks) so the server fallback and the client browser share it. */
export function VideosHeader() {
  return (
    <div className="flex flex-col gap-2">
      <nav aria-label="ब्रेडक्रम्ब" className="flex flex-wrap gap-2 text-sm text-hz-caption">
        <Link href="/" className="hover:text-hz-link">
          होम
        </Link>
        <span aria-hidden>/</span>
        <span>वीडियो</span>
      </nav>
      <h1 className="m-0 font-hz-display text-[32px] font-normal leading-[1.2] text-bz-brown md:text-[44px]">सभी वीडियो</h1>
    </div>
  );
}
