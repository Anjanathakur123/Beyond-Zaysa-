import { extractElementorArticle, extractElementorPost, prepareArticle } from "./article";
import type { TocItem } from "./article";
import { closeStyleQuotes } from "./html-text";
import { dropCoverCopy, dropEmptyBlocks, dropTitleGloss, enhancePostHtml, hindiHeadings, hindiOnlyTitle } from "./post-html";
import type { Lang } from "./english-path";
import type { ItemType } from "./revalidate";
import type { TranslationSource } from "./english-content";
import type { FullPost, Post } from "./wordpress";

/** Cover image of a post: the full-size featured image, else the card size. */
export const postCover = (post: FullPost): string | null => post.hero ?? post.image?.src ?? null;

/**
 * The article's own HTML before it is reshaped for the page: an Elementor post (the news posts) keeps only its article
 * widgets, not the old page's sidebar, and the title's romanized repeat is dropped. This is what gets translated for
 * the English version (lib/english-job.ts), so the translator never sees page chrome.
 */
function articleSource(post: FullPost): string {
  const content = post.content.includes("elementor-widget") ? extractElementorPost(post.content, post.title) : post.content;
  return dropTitleGloss(content, post.title);
}

/** Body HTML of a blog post as PostView renders it, its links made for `lang`. */
export function postBody(post: FullPost, lang: Lang = "hi"): { html: string; toc: TocItem[] } {
  // The page's title is the only <h1>, so a section heading set as Heading 1 in the editor goes one level down. Done here
  // and not in articleSource, whose text is hashed to find the stored translation (a change there would lose it).
  const body = articleSource(post).replace(/<(\/?)h1\b/gi, "<$1h2");
  return prepareArticle(enhancePostHtml(body, postCover(post)), lang);
}

/**
 * A vrat katha's own HTML before it is reshaped for the page (see articleSource). Its unclosed style quotes are closed
 * here, so the page and the translator (which would otherwise read a story paragraph as part of a tag) see the same text.
 */
function vratSource(post: FullPost): string {
  return dropEmptyBlocks(dropTitleGloss(closeStyleQuotes(extractElementorArticle(post.content)), post.title));
}

/**
 * Body HTML of a vrat katha as VratView renders it, its links made for `lang`. An English katha's content is already
 * its extracted source translated (lib/english-job.ts), so only the Hindi one is taken out of the Elementor markup.
 */
export function vratBody(post: FullPost, lang: Lang = "hi"): { html: string; toc: TocItem[] } {
  const cover = postCover(post);
  const content = lang === "en" ? post.content : vratSource(post);
  return prepareArticle(
    hindiHeadings(cover ? dropCoverCopy(content, cover) : content)
      // The hero shows the title; drop any in-content <h1>.
      .replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/g, "")
      // A paragraph that is only a spoken line (“…”) becomes the design's pull quote.
      // WordPress writes the quotes as &#8220; / &#8221; and may wrap the line in a <span>.
      .replace(
        /<p\b[^>]*>\s*(?:<span\b[^>]*>\s*)?((?:“|&#8220;)(?:(?!<\/?p\b|&#8221;|”)[\s\S]){2,400}(?:”|&#8221;)[।.!?]?)\s*(?:<\/span>\s*)?(?:<\/p>)?/g,
        "<blockquote><p>$1</p></blockquote>",
      ),
    lang,
  );
}

/** What a list card shows of an item, as it is translated and hashed: the title without its romanized repeat, and the excerpt without it. */
export function cardSource(post: Post): Pick<TranslationSource, "title" | "excerpt"> {
  return { title: hindiOnlyTitle(post.title), excerpt: dropTitleGloss(post.excerpt, post.title) };
}

/** The Hindi text of an item as the English version is made from it: the card text and the body before the page reshapes it. */
export function translationSource(item: FullPost, type: ItemType): TranslationSource {
  const html = type === "posts" ? articleSource(item) : type === "vrat-katha" ? vratSource(item) : item.content;
  return { ...cardSource(item), html };
}
