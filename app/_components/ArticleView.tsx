import { prepareArticle } from "@/lib/article";
import type { FullPost } from "@/lib/wordpress";
import { stripTags } from "@/lib/wordpress";
import { NEWS, getCategoryRoute, routeBySlug } from "@/lib/routes";
import { ArticleBody } from "./ArticleBody";
import { AuthorBox } from "./AuthorBox";
import { BreadcrumbBar } from "./Breadcrumb";
import type { Crumb } from "./Breadcrumb";
import { DeityGrid } from "./DeityGrid";
import { PageHero } from "./PageHero";
import { Sidebar } from "./Sidebar";
import { Container } from "./SectionHeading";

/** Banner used when the item has no featured image (the live vrat katha template). */
const BANNER = NEWS.hero;

function categoryCrumb(post: FullPost): Crumb | null {
  if (!post.category) return null;
  if (post.category.slug === NEWS.slug) return { label: post.category.name, href: "/news" };
  const route = routeBySlug(post.category.slug);
  const known = route ? getCategoryRoute(route.path) : undefined;
  return { label: post.category.name, href: known ? `/${known.path}` : undefined };
}

/**
 * Single post (`kind="post"`) or vrat katha (`kind="vrat"`, Elementor body already reduced to its text widgets).
 * Same layout: hero, white article card with breadcrumb + share, and the sidebar with the TOC first.
 */
export function ArticleView({ post, body, kind }: { post: FullPost; body: string; kind: "post" | "vrat" }) {
  const { html, toc } = prepareArticle(body);
  const inContentH1 = kind === "vrat" ? html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) : null;
  const rootTitle = inContentH1 ? stripTags(inContentH1[1]) : post.title;
  const cat = categoryCrumb(post);
  const crumbs: Crumb[] = [{ label: "Home", href: "/" }, ...(cat ? [cat] : []), { label: post.title }];
  const heroImage = post.hero ?? BANNER;
  return (
    <main id="main" className="flex-1 bg-white">
      <PageHero
        image={heroImage}
        overlay={post.hero ? "black" : "none"}
        titleClassName="font-body font-bold [font-synthesis-weight:auto]"
        label={post.category?.name}
        title={post.title}
        date={post.date}
      />
      <Container className="grid grid-cols-[minmax(0,1fr)] gap-[30px] py-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] lg:py-10">
        <article id="article-top" className="min-w-0 scroll-mt-4 self-start rounded-xl bg-white px-0 py-4 shadow-[1px_3px_18.1px_0_rgba(255,200,89,0.19)] sm:p-4 md:p-5">
          <BreadcrumbBar items={crumbs} />
          {kind === "post" && (
            <h1 className="pb-4 pt-8 font-heading text-[26px] font-semibold leading-[1.4] text-bz-brown md:text-[30px]">
              {post.title}
            </h1>
          )}
          <ArticleBody html={html} className={kind === "vrat" ? "pt-6 [&>h1]:font-heading" : ""} />
          {kind === "post" && post.author && <AuthorBox author={post.author} />}
        </article>
        <Sidebar variant="article" toc={{ rootTitle, items: toc }} />
      </Container>
      {kind === "vrat" && <DeityGrid />}
    </main>
  );
}
