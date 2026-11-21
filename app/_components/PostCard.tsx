import type { Post } from "@/lib/wordpress";
import { PostImage } from "./PostImage";
import { toSitePath } from "@/lib/routes";

/** Live-site category pill: Roboto Slab on saffron, white text. */
export function CategoryPill({ name }: { name: string }) {
  return (
    <span className="inline-block rounded bg-bz-saffron px-2 py-1 font-slab text-base leading-none text-[#f5f5f5]">
      {name}
    </span>
  );
}

/**
 * Full-bleed image card with a dark gradient overlay and the pill/title (and optionally the excerpt)
 * stacked at the bottom. An empty aria-hidden anchor makes the whole card clickable while the title
 * link stays the single keyboard/screen-reader stop.
 */
export function OverlayCard({
  post,
  className = "",
  sizes,
  priority = false,
  excerpt = false,
}: {
  post: Post;
  className?: string;
  sizes: string;
  priority?: boolean;
  excerpt?: boolean;
}) {
  return (
    <article
      className={`group relative isolate overflow-hidden bg-bz-brown has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bz-saffron active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong ${className}`}
    >
      <PostImage image={post.image} sizes={sizes} priority={priority} />
      <div aria-hidden className="absolute inset-0 bg-linear-to-t from-black/75 via-black/25 to-black/25" />
      <a href={toSitePath(post.link)} tabIndex={-1} aria-hidden className="absolute inset-0 z-10" />
      <div className="absolute inset-x-0 bottom-0 z-0 flex flex-col items-start gap-2 p-3 text-white">
        {post.category && <CategoryPill name={post.category.name} />}
        <h3 className="font-body text-base font-bold leading-[1.3] text-white">
          <a href={toSitePath(post.link)} className="focus-visible:outline-none">
            {post.title}
          </a>
        </h3>
        {excerpt && post.excerpt && <p className="w-full truncate text-base leading-normal">{post.excerpt}</p>}
      </div>
    </article>
  );
}
