import { CATEGORY_IDS, getPosts } from "@/lib/wordpress";
import type { Post } from "@/lib/wordpress";
import { formatDateEn } from "@/lib/format";
import { safe } from "@/lib/safe";
import { PostImage } from "./PostImage";
import { toSitePath } from "@/lib/routes";
import { CalendarIcon, ChevronRight } from "./icons";

const press =
  "active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong";

function NewsPill({ name }: { name: string }) {
  return (
    <span className="inline-block rounded bg-bz-saffron px-2 py-1 text-sm leading-none text-white">{name}</span>
  );
}

function DateLine({ post, className }: { post: Post; className: string }) {
  return (
    <p className={`flex items-center gap-1.5 text-sm ${className}`}>
      <CalendarIcon />
      <time dateTime={post.date}>{formatDateEn(post.date)}</time>
    </p>
  );
}

function Title({ post, className }: { post: Post; className: string }) {
  return (
    <h3 className={`truncate font-heading font-medium leading-[1.6] ${className}`}>
      <a href={toSitePath(post.link)} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
        {post.title}
      </a>
    </h3>
  );
}

export async function LatestNews() {
  const posts = await safe(getPosts([CATEGORY_IDS.news], 3), []);
  if (posts.length === 0) return <p className="text-bz-muted">अभी कोई खबर उपलब्ध नहीं।</p>;
  const [lead, ...rest] = posts;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
      <article
        className={`group relative isolate flex min-h-[420px] flex-col justify-end overflow-hidden rounded-xl bg-bz-brown has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bz-saffron lg:min-h-[455px] ${press}`}
      >
        <PostImage image={lead.image} sizes="(min-width: 1024px) 640px, 100vw" />
        <div aria-hidden className="absolute inset-0 bg-linear-to-b from-transparent via-black/20 to-black" />
        <div className="relative flex flex-col items-start gap-2.5 p-5 text-white">
          {lead.category && <NewsPill name={lead.category.name} />}
          <Title post={lead} className="w-full text-xl text-white" />
          <DateLine post={lead} className="text-white/75" />
          {lead.excerpt && <p className="line-clamp-2 text-sm leading-normal text-white">{lead.excerpt}</p>}
        </div>
      </article>
      <ul className="flex flex-col gap-4">
        {rest.map((p) => (
          <li key={p.id}>
            <article
              className={`group relative grid grid-cols-[minmax(0,1fr)] items-center gap-4 sm:grid-cols-[minmax(0,320px)_minmax(0,1fr)] sm:gap-5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bz-saffron ${press}`}
            >
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-bz-surface-2 sm:aspect-auto sm:h-[220px]">
                <PostImage image={p.image} sizes="(min-width: 1024px) 320px, (min-width: 640px) 320px, 100vw" />
              </div>
              <div className="flex min-w-0 flex-col items-start gap-3">
                {p.category && <NewsPill name={p.category.name} />}
                <Title post={p} className="w-full text-xl text-[#5c5a63]" />
                <DateLine post={p} className="text-bz-meta" />
                {p.excerpt && <p className="line-clamp-2 text-sm leading-normal text-black">{p.excerpt}</p>}
                <span className="inline-flex items-center gap-2 text-base text-bz-brown group-hover:underline">
                  और पढ़ें <ChevronRight />
                </span>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
