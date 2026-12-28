import type { Lang } from "./english-path";

/**
 * The words around an article (breadcrumb, reading time, labels), per page language. The Hindi values are the strings
 * the Hindi article has always shown; the English page (/en/) uses the other column.
 */
export const ARTICLE_COPY: Record<
  Lang,
  {
    home: string;
    news: string;
    breadcrumb: string;
    readTime: (minutes: number) => string;
    share: string;
    toc: string;
    tocParts: (count: number) => string;
    copyLink: string;
    linkCopied: string;
    aside: string;
    authorLabel: string;
    authorSeeAll: string;
    /** The "see all" link of a list under an article ("सभी 12"). */
    allCount: (total: number) => string;
    listenAndRead: string;
    previousArticle: string;
    nextArticle: string;
    previousNextArticle: string;
    /** Heading of the "more of this category" list, with the category's name. */
    moreOf: (name: string) => string;
    moreNews: string;
    /** Title of a YouTube player that has no title of its own. */
    youtubeVideo: string;
  }
> = {
  hi: {
    home: "होम",
    news: "न्यूज़",
    breadcrumb: "ब्रेडक्रम्ब",
    readTime: (minutes) => `${minutes} मिनट में पढ़ें`,
    share: "यह लेख भेजें",
    toc: "इस लेख में",
    tocParts: (count) => `${count} भाग`,
    copyLink: "लिंक कॉपी करें",
    linkCopied: "लिंक कॉपी हो गया",
    aside: "इस लेख में और पंचांग",
    authorLabel: "लेखक",
    authorSeeAll: "सभी लेख देखें।",
    allCount: (total) => `सभी ${total}`,
    listenAndRead: "सुनें और पढ़ें",
    previousArticle: "पिछला लेख",
    nextArticle: "अगला लेख",
    previousNextArticle: "पिछला और अगला लेख",
    moreOf: (name) => `${name} के और लेख`,
    moreNews: "और खबरें",
    youtubeVideo: "YouTube वीडियो",
  },
  en: {
    home: "Home",
    news: "News",
    breadcrumb: "Breadcrumb",
    readTime: (minutes) => `${minutes} min read`,
    share: "Share this article",
    toc: "In this article",
    tocParts: (count) => `${count} ${count === 1 ? "part" : "parts"}`,
    copyLink: "Copy link",
    linkCopied: "Link copied",
    aside: "In this article and panchang",
    authorLabel: "AUTHOR",
    authorSeeAll: "See all articles.",
    allCount: (total) => `See all ${total}`,
    listenAndRead: "Listen and read",
    previousArticle: "Previous article",
    nextArticle: "Next article",
    previousNextArticle: "Previous and next article",
    moreOf: (name) => `More from ${name}`,
    moreNews: "More news",
    youtubeVideo: "YouTube video",
  },
};
