import Image from "next/image";
import type { Post } from "@/lib/wordpress";
import { formatDateHi } from "@/lib/format";
import { toSitePath } from "@/lib/routes";
import { categoryLabel } from "./home/HomeSections";

const lift =
  "motion-safe:transition-[translate,box-shadow,border-color,scale] motion-safe:duration-200 motion-safe:ease-out-strong hover:-translate-y-0.5 hover:border-hz-rule-strong hover:shadow-[0_10px_24px_-12px_rgba(74,48,27,0.35)] active:scale-[0.98]";

/** White bordered card: 16:9 image, category pill, title, date. Used by the /explore and author grids. */
export function ListCard({ post, priority = false }: { post: Post; priority?: boolean }) {
  const label = categoryLabel(post.category);
  return (
    <a
      href={toSitePath(post.link)}
      className={`group flex min-w-0 flex-col gap-2.5 rounded-2xl border border-hz-rule bg-white px-3 pb-5 pt-3 ${lift}`}
    >
      <div className="relative aspect-video overflow-hidden rounded-xl bg-hz-band">
        {post.image ? (
          <Image
            src={post.image.src}
            alt={post.image.alt}
            fill
            sizes="(min-width:1024px) 400px, (min-width:640px) 50vw, 100vw"
            priority={priority}
            className="object-cover"
          />
        ) : (
          <span aria-hidden className="absolute inset-0 flex items-center justify-center bg-hz-band font-hz-display text-4xl text-bz-brown/30">
            ॐ
          </span>
        )}
      </div>
      {label && (
        <span className="self-start rounded-full bg-hz-band px-2.5 py-0.5 text-[13px] font-bold text-hz-link">{label}</span>
      )}
      <span className="text-[19px] font-semibold leading-[1.45] text-hz-ink group-hover:text-hz-link">{post.title}</span>
      <span className="text-[14px] text-hz-caption">{formatDateHi(post.date)}</span>
    </a>
  );
}

export function ListCardSkeleton() {
  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-hz-rule bg-white px-3 pb-5 pt-3">
      <div className="aspect-video animate-pulse rounded-xl bg-hz-band" />
      <div className="h-5 w-20 animate-pulse rounded-full bg-hz-band" />
      <div className="h-14 animate-pulse rounded bg-hz-band" />
      <div className="h-4 w-28 animate-pulse rounded bg-hz-band" />
    </div>
  );
}

/** Outlined "और लेख देखें"-style button look, for a <Link>. */
export const MORE_BUTTON =
  "inline-flex h-12 items-center rounded-xl border-2 border-bz-brown px-8 text-base font-bold text-bz-brown no-underline hover:bg-bz-brown hover:text-hz-page active:scale-[0.97] motion-safe:transition-[background-color,color,scale] motion-safe:duration-200 motion-safe:ease-out-strong";
