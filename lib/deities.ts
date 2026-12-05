/** "देवी-देवताओं पर आधारित उपवास" cards from the live vrat katha pages. Links point to the local vrat katha pages (same paths as the live site). */
export type Deity = { name: string; sub: string; img: string; href: string | null };

export const DEITIES: Deity[] = [
  { name: "सत्यनारायण जी", sub: "सत्यनारायण व्रत कथा", img: "/images/deities/shri-stayanarayan.webp", href: "/vrat-katha/satyanarayan-vratkatha" },
  { name: "संतोषी माता", sub: "संतोषी माता व्रत कथा", img: "/images/deities/Santoshi-maa-150x150.webp", href: "/vrat-katha/shukravar-vratkatha" },
  { name: "दुर्गा माता", sub: "श्री दुर्गा नवरात्रि व्रत कथा", img: "/images/deities/Durga-maa-150x150.webp", href: "/vrat-katha/masik-durga-ashtami-vrat-katha" },
  { name: "लक्ष्मी माता", sub: "महालक्ष्मी व्रत कथा", img: "/images/deities/lakshmi-ji-150x150.webp", href: "/vrat-katha/mahalaxmi-vratkatha" },
  { name: "हनुमान जी", sub: "हनुमान व्रत कथा", img: "/images/deities/hanuman-ji-150x150.webp", href: "/vrat-katha/mangalwar-vratkatha" },
  { name: "शिव जी", sub: "शिव सोमवार व्रत कथा", img: "/images/deities/shivji-150x150.webp", href: "/vrat-katha/mahashivratri-vrat-katha" },
  { name: "ब्रह्मा जी", sub: "ब्रह्मा जी व्रत कथा", img: "/images/deities/brahmadev-150x150.webp", href: null },
  { name: "गणेश जी", sub: "सकट चौथ कथा", img: "/images/deities/ganesh-ji.webp", href: "/vrat-katha/ganesh-chaturthi-vratkatha" },
  { name: "सूर्य देव", sub: "सूर्य व्रत कथा", img: "/images/deities/suryadev-150x150.webp", href: "/vrat-katha/ravivar-vratkatha" },
  { name: "शनि देव", sub: "शनिवार व्रत कथा", img: "/images/deities/shanidev-150x150.webp", href: "/vrat-katha/shanivar-vratkatha" },
];
