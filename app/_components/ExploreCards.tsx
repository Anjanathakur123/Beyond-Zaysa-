import type { Post } from "@/lib/wordpress";
import { formatDateEn } from "@/lib/format";
import { safe } from "@/lib/safe";
import { toSitePath } from "@/lib/routes";
import { PostImage } from "./PostImage";
import { CalendarIcon, ChevronRight } from "./icons";

/** Live explore card. Pill/"Read More" are #FFB50C on white/colour as on the live site (low contrast, kept for parity). */
export function ExploreCard({ post, readMore = "Read More", roomy = false }: { post: Post; readMore?: string; roomy?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-[0_4px_29px_7px_rgba(244,163,0,0.14)] active:scale-[0.97] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bz-saffron motion-safe:transition-[scale,translate,box-shadow] motion-safe:duration-200 motion-safe:ease-out-strong motion-safe:hover:-translate-y-1 motion-safe:hover:shadow-[0_8px_32px_8px_rgba(244,163,0,0.24)]">
      <div className={`relative h-[289px] overflow-hidden rounded-t-xl bg-bz-surface-2 ${roomy ? "mb-3" : ""}`}>
        <PostImage image={post.image} sizes="(min-width: 1024px) 430px, (min-width: 768px) 50vw, 100vw" />
        {post.category && (
          <span className="absolute left-0 top-5 rounded-r bg-bz-gold px-2 py-1 text-sm font-semibold text-white">
            {post.category.name}
          </span>
        )}
      </div>
      <div className={`flex flex-1 flex-col ${roomy ? "px-4 pb-5 pt-3" : "p-4"}`}>
        <p className={`flex items-center gap-1.5 pb-[5px] text-sm leading-[18px] text-[#8f8f8f]`}>
          {roomy && <CalendarIcon />}
          <time dateTime={post.date}>{formatDateEn(post.date)}</time>
        </p>
        <h3 className="truncate pb-2 font-body text-xl font-bold leading-7 text-bz-brown">
          <a href={toSitePath(post.link)} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {post.title}
          </a>
        </h3>
        {post.excerpt && <div className="pb-1.5"><p className="line-clamp-2 text-base leading-6 text-bz-brown">{post.excerpt}</p></div>}
        <span className="mt-auto inline-flex items-center gap-2 text-base text-bz-gold">
          {readMore} <ChevronRight />
        </span>
      </div>
    </article>
  );
}

export async function ExplorePostGrid({ fetcher }: { fetcher: () => Promise<Post[]> }) {
  const posts = await safe(fetcher(), []);
  if (posts.length === 0) return null;
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-[30px] md:grid-cols-2 lg:grid-cols-3">
      {posts.map((p) => (
        <li key={p.id}>
          <ExploreCard post={p} />
        </li>
      ))}
    </ul>
  );
}
