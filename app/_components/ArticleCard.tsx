import Image from "next/image";
import type { Lang } from "@/lib/english-path";
import { siteHref } from "@/lib/routes";
import { hindiLang } from "@/lib/text-lang";
import type { Post } from "@/lib/wordpress";
import { formatDate } from "@/lib/format";
import { categoryLabel } from "./home/HomeSections";

export const cleanTitle = (t: string) => t.replace(/\s*\|\s*Beyond\s*Zasya\s*$/i, "");

export const lift =
  "motion-safe:transition-[translate,box-shadow,border-color,scale] motion-safe:duration-200 motion-safe:ease-out-strong hover:-translate-y-0.5 hover:border-hz-rule-strong hover:shadow-[0_10px_24px_-12px_rgba(74,48,27,0.35)] active:scale-[0.98]";

/** The card image; its alt text is WordPress's (Hindi), so on an English page it is marked lang="hi". */
export function Thumb({ post, sizes, priority, lang }: { post: Post; sizes: string; priority: boolean; lang: Lang }) {
  return post.image ? (
    // loading="eager" (no preload): card grids are short, and native lazy loading left far-down cards as
    // empty boxes on mobile until the optimizer answered. Only the first few are preloaded (priority).
    <Image src={post.image.src} alt={post.image.alt} lang={hindiLang(post.image.alt, lang)} fill sizes={sizes} priority={priority} loading="eager" className="object-cover" />
  ) : (
    <span aria-hidden lang="hi" className="absolute inset-0 flex items-center justify-center bg-hz-band font-hz-display text-4xl text-bz-brown/30">
      ॐ
    </span>
  );
}

/**
 * The one boxed article card (category pages, hubs, /explore, author pages). `post` is already in the page's language
 * (cardsFor in lib/english-cards.ts); a card with no English yet keeps its Hindi text, marked lang="hi".
 * Excerpt rule: every listing grid (category, explore, author) passes `excerpt` and shows a two-line
 * excerpt; hubs and the home page show title + date only. The category pill shows wherever the grid
 * mixes categories (hub, explore, author) and is hidden on a single-category page.
 */
export function ArticleCard({
  post,
  lang,
  priority,
  excerpt = false,
  showCategory = true,
}: {
  post: Post;
  lang: Lang;
  priority: boolean;
  excerpt?: boolean;
  showCategory?: boolean;
}) {
  const label = showCategory ? categoryLabel(post.category, lang) : null;
  const title = cleanTitle(post.title);
  return (
    <a
      href={siteHref(post.link, lang)}
      className={`group flex min-w-0 flex-col gap-2.5 rounded-2xl border border-hz-rule bg-white px-3 pb-5 pt-3 ${lift}`}
    >
      <div className="relative aspect-video overflow-hidden rounded-xl bg-hz-band">
        <Thumb post={post} sizes="(min-width:1024px) 400px, (min-width:640px) 50vw, 100vw" priority={priority} lang={lang} />
      </div>
      {label && <span className="hz-tag self-start bg-hz-band text-hz-link">{label}</span>}
      <span lang={hindiLang(title, lang)} className="text-[19px] font-semibold leading-[1.45] text-hz-ink group-hover:text-hz-link">{title}</span>
      {excerpt && post.excerpt && (
        <span lang={hindiLang(post.excerpt, lang)} className="line-clamp-2 text-[15px] leading-[1.6] text-hz-body">
          {post.excerpt}
        </span>
      )}
      <span className="text-sm text-hz-caption">{formatDate(post.date, lang)}</span>
    </a>
  );
}
