import type { Lang } from "./english-path.ts";

/** One hand-picked article on the home page ("संपादक की पसंद"); the link is in HomeSections, the words are here. */
type Pick = { title: string; desc: string };
type Sub = { name: string; desc: string };

/**
 * Every string of the home page (app/_components/home/HomeSections.tsx), per language. Plain module, so node:test can
 * load it. Hindi is the original; English says the same in the same order.
 */
type HomeCopy = {
  trending: string;
  noArticles: string;
  mainStories: string;
  mainArticle: string;
  panchangUnavailable: string;
  upcomingTitle: string;
  upcomingAll: string;
  upcomingNone: string;
  upcomingList: (count: number) => string;
  upcomingFull: string;
  upcomingFullAside: string;
  /** Short month names, January first. */
  months: string[];
  categories: { title: string; all: string; tiles: { gods: string; stories: string; festivals: string; sacredSites: string; temples: string; vratKatha: string } };
  stories: { title: string; all: string; label: string; page: (page: number, pages: number) => string };
  picks: { title: string; more: string; items: Pick[] };
  pillars: { title: string; seeAll: string; mythology: { title: string; subs: Sub[] }; heritage: { title: string; subs: Sub[] }; culture: { title: string; subs: Sub[] } };
  news: { title: string; all: string };
  mostRead: { section: string; title: string; more: string; none: string };
  video: { title: string; all: string; none: string; play: (title: string) => string };
};

const hi: HomeCopy = {
  trending: "ट्रेंडिंग",
  noArticles: "अभी कोई लेख उपलब्ध नहीं।",
  mainStories: "मुख्य कहानियाँ",
  mainArticle: "मुख्य लेख",
  panchangUnavailable: "आज की तिथि अभी उपलब्ध नहीं।",
  upcomingTitle: "आगामी 30 दिनों की व्रत कथाएँ",
  upcomingAll: "सभी व्रत कथाएँ",
  upcomingNone: "अगले 30 दिनों की व्रत सूची अभी उपलब्ध नहीं।",
  upcomingList: (count) => `अगले 30 दिनों के ${count} व्रत`,
  upcomingFull: "आगामी व्रत कथाएँ",
  upcomingFullAside: "आगामी व्रत कथाएँ देखें",
  months: ["जन", "फ़र", "मार्च", "अप्रै", "मई", "जून", "जुला", "अग", "सितं", "अक्टू", "नवं", "दिसं"],
  categories: {
    title: "श्रेणियाँ",
    all: "सभी श्रेणियाँ",
    tiles: { temples: "मंदिर", stories: "कहानियाँ", festivals: "त्योहार", sacredSites: "पवित्र स्थल", gods: "देवी-देवता", vratKatha: "व्रत कथा" },
  },
  stories: { title: "वेब स्टोरी", all: "सभी स्टोरी", label: "वेब स्टोरी", page: (page, pages) => `वेब स्टोरी: पेज ${page} / ${pages}` },
  picks: {
    title: "संपादक की पसंद",
    more: "और पढ़ें",
    items: [
      { title: "Jawala Ji Temple: सम्पूर्ण यात्रा गाइड", desc: "नौ ज्योतियों की कथा, दर्शन का समय और पहुँचने का रास्ता।" },
      { title: "Churdhar Temple और Nohradhar Trek", desc: "इतिहास, Shirgul Maharaj की कथा और ट्रेक की पूरी जानकारी।" },
      { title: "हिमाचल देवता और पालकी", desc: "देव परंपरा, पालकी की अलौकिक ऊर्जा और मान्यताएँ।" },
      { title: "प्रदोष व्रत कथा: सातों वार", desc: "हर वार की कथा, पूजा विधि और सुनने का विकल्प।" },
    ],
  },
  pillars: {
    title: "जानें",
    seeAll: "सभी देखें",
    mythology: {
      title: "माइथोलॉजी",
      subs: [
        { name: "मंदिर", desc: "हिमाचल और देश भर के मंदिरों का इतिहास और यात्रा गाइड" },
        { name: "कहानियाँ", desc: "कहानियाँ जो मंदिरों की उत्पत्ति और माइथोलॉजी बताती हैं" },
        { name: "हिंदू देवी-देवता", desc: "देवता, उनके रूप और उनसे जुड़ी मान्यताएँ" },
      ],
    },
    heritage: {
      title: "हैरिटेज",
      subs: [
        { name: "पवित्र स्थल", desc: "तीर्थ, पर्वत और वे स्थान जिन्हें पवित्र माना जाता है" },
        { name: "लेजेंड्स", desc: "पौराणिक महानायक और आध्यात्मिक विभूतियाँ" },
        { name: "पुस्तकें", desc: "हिंदू पौराणिक कथाओं और सनातन धर्म के ग्रंथ" },
      ],
    },
    culture: {
      title: "कल्चर",
      subs: [
        { name: "त्योहार", desc: "त्योहार, उनकी परंपराएँ और उनके पीछे की कथा" },
        { name: "प्रतीक", desc: "प्रतीक, उनका आध्यात्मिक रहस्य और शक्ति" },
        { name: "रीति-रिवाज", desc: "जन्म से मृत्यु तक के रीति-रिवाज" },
      ],
    },
  },
  news: { title: "लेटेस्ट न्यूज़", all: "सभी खबरें" },
  mostRead: { section: "सबसे ज़्यादा पढ़ा गया और लेटेस्ट वीडियो", title: "सबसे ज़्यादा पढ़ा गया", more: "और देखें", none: "अभी कोई लेख उपलब्ध नहीं।" },
  video: { title: "लेटेस्ट वीडियो", all: "सभी वीडियो", none: "अभी कोई वीडियो उपलब्ध नहीं।", play: (title) => `वीडियो चलाएँ: ${title}` },
};

const en: HomeCopy = {
  trending: "Trending",
  noArticles: "No articles are available yet.",
  mainStories: "Top stories",
  mainArticle: "Top story",
  panchangUnavailable: "Today's tithi isn't available right now.",
  upcomingTitle: "Vrat kathas for the next 30 days",
  upcomingAll: "All vrat kathas",
  upcomingNone: "The vrat list for the next 30 days isn't available right now.",
  upcomingList: (count) => `${count} vrats in the next 30 days`,
  upcomingFull: "Upcoming vrat kathas",
  upcomingFullAside: "See upcoming vrat kathas",
  months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  categories: {
    title: "Categories",
    all: "All categories",
    tiles: { temples: "Temples", stories: "Stories", festivals: "Festivals", sacredSites: "Sacred Sites", gods: "Gods and Goddesses", vratKatha: "Vrat Katha" },
  },
  stories: { title: "Web Stories", all: "All stories", label: "Web Stories", page: (page, pages) => `Web Stories: page ${page} of ${pages}` },
  picks: {
    title: "Editor's picks",
    more: "Read more",
    items: [
      { title: "Jawala Ji Temple: the complete travel guide", desc: "The story of the nine flames, darshan timings and how to get there." },
      { title: "Churdhar Temple and the Nohradhar trek", desc: "The history, the story of Shirgul Maharaj and everything about the trek." },
      { title: "The devtas of Himachal and their palanquins", desc: "The devta tradition, the unearthly energy of the palanquin and the beliefs around it." },
      { title: "Pradosh Vrat Katha: all seven days", desc: "The katha of each weekday, the puja vidhi and the option to listen." },
    ],
  },
  pillars: {
    title: "Learn",
    seeAll: "See all",
    mythology: {
      title: "Mythology",
      subs: [
        { name: "Temples", desc: "The history and travel guides of temples in Himachal and across the country" },
        { name: "Stories", desc: "Stories that tell of the origins of temples and of mythology" },
        { name: "Hindu Gods", desc: "The deities, their forms and the beliefs around them" },
      ],
    },
    heritage: {
      title: "Heritage",
      subs: [
        { name: "Sacred Sites", desc: "Pilgrimages, mountains and places held sacred" },
        { name: "Legends", desc: "Mythological heroes and spiritual luminaries" },
        { name: "Books", desc: "The texts of Hindu mythology and Sanatan Dharma" },
      ],
    },
    culture: {
      title: "Culture",
      subs: [
        { name: "Festivals", desc: "Festivals, their traditions and the stories behind them" },
        { name: "Symbols", desc: "Symbols, their spiritual secrets and their power" },
        { name: "Rituals", desc: "Customs and rituals from birth to death" },
      ],
    },
  },
  news: { title: "Latest News", all: "All news" },
  mostRead: { section: "Most read and the latest video", title: "Most read", more: "See more", none: "No articles are available yet." },
  video: { title: "Latest Video", all: "All videos", none: "No videos are available yet.", play: (title) => `Play video: ${title}` },
};

export const HOME_COPY: Record<Lang, HomeCopy> = { hi, en };
