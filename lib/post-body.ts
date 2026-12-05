import { extractElementorArticle, extractElementorPost, prepareArticle } from "./article";
import type { TocItem } from "./article";
import { dropCoverCopy, dropEmptyBlocks, dropTitleGloss, enhancePostHtml, hindiHeadings } from "./post-html";
import type { FullPost } from "./wordpress";

/** Cover image of a post: the full-size featured image, else the card size. */
export const postCover = (post: FullPost): string | null => post.hero ?? post.image?.src ?? null;

/** Body HTML of a blog post as PostView renders it. */
export function postBody(post: FullPost): { html: string; toc: TocItem[] } {
  // The news posts are Elementor pages: keep only their article widgets, not the old page's sidebar.
  const content = post.content.includes("elementor-widget") ? extractElementorPost(post.content, post.title) : post.content;
  return prepareArticle(enhancePostHtml(dropTitleGloss(content, post.title), postCover(post)));
}

/** Body HTML of a vrat katha as VratView renders it. */
export function vratBody(post: FullPost): { html: string; toc: TocItem[] } {
  const cover = postCover(post);
  const content = dropEmptyBlocks(dropTitleGloss(extractElementorArticle(post.content), post.title));
  return prepareArticle(
    hindiHeadings(cover ? dropCoverCopy(content, cover) : content)
      // The hero shows the title; drop any in-content <h1>.
      .replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/g, "")
      // Some kathas have <p style="margin-bottom: 16px; > (unclosed quote), which swallows the next tag.
      .replace(/<p style="([^"<>]*)>/g, '<p style="$1">')
      // A paragraph that is only a spoken line (“…”) becomes the design's pull quote.
      // WordPress writes the quotes as &#8220; / &#8221; and may wrap the line in a <span>.
      .replace(
        /<p\b[^>]*>\s*(?:<span\b[^>]*>\s*)?((?:“|&#8220;)(?:(?!<\/?p\b|&#8221;|”)[\s\S]){2,400}(?:”|&#8221;)[।.!?]?)\s*(?:<\/span>\s*)?(?:<\/p>)?/g,
        "<blockquote><p>$1</p></blockquote>",
      ),
  );
}
