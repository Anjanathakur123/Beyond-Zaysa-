import { notFound } from "next/navigation";
import { getPostsPage } from "@/lib/wordpress";
import { safe } from "@/lib/safe";
import { ExploreCard } from "./ExploreCards";
import { Pagination } from "./Pagination";
import { Skeleton } from "./Skeletons";

export function PostsGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-[30px] sm:grid-cols-2" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="h-[470px] rounded-2xl" />
      ))}
    </div>
  );
}

/**
 * Paginated 2-column card grid. Reads `?page=N` from `searchParams`, so it must render inside a Suspense boundary
 * (runtime data under cacheComponents). Out-of-range pages 404 the response only when streaming allows; otherwise
 * they show an empty state with a way back.
 */
export async function PostsGrid({
  categoryIds,
  perPage,
  basePath,
  searchParams,
  readMore,
}: {
  categoryIds: number[];
  perPage: number;
  basePath: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  readMore?: string;
}) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Math.min(500, Number.parseInt(raw ?? "1", 10) || 1));
  const result = await safe(getPostsPage(categoryIds, page, perPage), null);
  if (!result) return <p className="py-8 text-bz-muted">अभी लेख लोड नहीं हो सके। कृपया थोड़ी देर बाद फिर कोशिश करें।</p>;
  if (result.posts.length === 0) {
    if (page > 1) notFound();
    return <p className="py-8 text-bz-muted">इस श्रेणी में अभी कोई लेख उपलब्ध नहीं।</p>;
  }
  return (
    <>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-[30px] sm:grid-cols-2">
        {result.posts.map((p) => (
          <li key={p.id}>
            <ExploreCard post={p} readMore={readMore} roomy />
          </li>
        ))}
      </ul>
      <Pagination basePath={basePath} current={page} total={result.totalPages} />
    </>
  );
}
