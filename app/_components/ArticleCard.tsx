import Image from "next/image";
import { toSitePath } from "@/lib/routes";
import type { Post } from "@/lib/wordpress";
import { formatDateHi } from "@/lib/format";
import { categoryLabel } from "./home/HomeSections";

export const cleanTitle = (t: string) => t.replace(/\s*\|\s*Beyond\s*Zasya\s*$/i, "");

export const lift =
  "motion-safe:transition-[translate,box-shadow,border-color,scale] motion-safe:duration-200 motion-safe:ease-out-strong hover:-translate-y-0.5 hover:border-hz-rule-strong hover:shadow-[0_10px_24px_-12px_rgba(74,48,27,0.35)] active:scale-[0.98]";

export function Thumb({ post, sizes, priority }: { post: Post; sizes: string; priority: boolean }) {
  return post.image ? (
    // loading="eager" (no preload): card grids are short, and native lazy loading left far-down cards as
    // empty boxes on mobile until the optimizer answered. Only the first few are preloaded (priority).
    <Image src={post.image.src} alt={post.image.alt} fill sizes={sizes} priority={priority} loading="eager" className="object-cover" />
  ) : (
    <span aria-hidden className="absolute inset-0 flex items-center justify-center bg-hz-band font-hz-display text-4xl text-bz-brown/30">
      ॐ
    </span>
  );
}

/**
 * The one boxed article card (category pages, hubs, /explore, author pages).
 * Excerpt rule: every listing grid (category, explore, author) passes `excerpt` and shows a two-line
 * excerpt; hubs and the home page show title + date only. The category pill shows wherever the grid
 * mixes categories (hub, explore, author) and is hidden on a single-category page.
 */
export function ArticleCard({
  post,
  priority,
  excerpt = false,
  showCategory = true,
}: {
  post: Post;
  priority: boolean;
  excerpt?: boolean;
  showCategory?: boolean;
}) {
  const label = showCategory ? categoryLabel(post.category) : null;
  return (
    <a
      href={toSitePath(post.link)}
      className={`group flex min-w-0 flex-col gap-2.5 rounded-2xl border border-hz-rule bg-white px-3 pb-5 pt-3 ${lift}`}
    >
      <div className="relative aspect-video overflow-hidden rounded-xl bg-hz-band">
        <Thumb post={post} sizes="(min-width:1024px) 400px, (min-width:640px) 50vw, 100vw" priority={priority} />
      </div>
      {label && <span className="hz-tag self-start bg-hz-band text-hz-link">{label}</span>}
      <span className="text-[19px] font-semibold leading-[1.45] text-hz-ink group-hover:text-hz-link">{cleanTitle(post.title)}</span>
      {excerpt && post.excerpt && <span className="line-clamp-2 text-[15px] leading-[1.6] text-hz-body">{post.excerpt}</span>}
      <span className="text-sm text-hz-caption">{formatDateHi(post.date)}</span>
    </a>
  );
}

/** Outlined "और लेख देखें"-style button look, for a <Link>. */
export const MORE_BUTTON =
  "inline-flex h-12 items-center rounded-xl border-2 border-bz-brown px-8 text-base font-bold text-bz-brown no-underline hover:bg-bz-brown hover:text-hz-page active:scale-[0.97] motion-safe:transition-[background-color,color,scale] motion-safe:duration-200 motion-safe:ease-out-strong";
