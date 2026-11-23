"use client";

import { useRef, useState } from "react";
import type { Post } from "@/lib/wordpress";
import Image from "next/image";
import { OverlayCard } from "./PostCard";
import { ChevronRight } from "./icons";
import { LINKS } from "./links";

type PillarKey = "mythology" | "heritage" | "culture";

const SITE = LINKS.site;
const UP = `${SITE}/wp-content/uploads`;

type Sub = { label: string; desc: string; icon: string; href: string };

const PILLARS: {
  key: PillarKey;
  label: string;
  href: string;
  intro: string;
  subs: Sub[];
}[] = [
  {
    key: "mythology",
    label: "माइथोलॉजी",
    href: LINKS.mythology,
    intro:
      "हिंदू माइथोलॉजी यानी हिन्दू धर्म की पौराणिक कहानियाँ और मान्यताएँ। इसमें देवी-देवताओं, राक्षसों, ऋषियों,अवतारों और ब्रह्मांड की उत्पत्ति से जुड़ी कथाएँ शामिल हैं। \nइसके मुख्य स्रोत हैं – वेद, उपनिषद, …",
    subs: [
      { label: "मंदिर", desc: "हिंदू माइथोलॉजी के अनुसार मंदिरों..", icon: `${UP}/2025/07/noto_hindu-temple.svg`, href: "/hindu-mythology/temples" },
      { label: "कहानियाँ", desc: "कहानियाँ जो मंदिरों की उत्पत्ति, माइथोलॉजी और..", icon: `${UP}/2025/07/ic_baseline-auto-stories.svg`, href: "/hindu-mythology/stories" },
      { label: "हिंदू देवी-देवता", desc: "हिंदू माइथोलॉजी के अनुसार, देवता उस एक ही परम ..", icon: `${UP}/2025/07/twemoji_om.svg`, href: "/hindu-mythology/gods" },
    ],
  },
  {
    key: "heritage",
    label: "हैरिटेज",
    href: LINKS.heritage,
    intro:
      "विरासत (Heritage) वह सांस्कृतिक, ऐतिहासिक, पारंपरिक या प्राकृतिक धरोहर है, जो हमें हमारे पूर्वजों से प्राप्त हुई है और जिसे हम आने वाली पीढ़ियों के लिए संरक्षित करते हैं। इसमें हमारे प्राचीन मंदिर, किले, स्मारक, …",
    subs: [
      { label: "पवित्र स्थल", desc: "पवित्र स्थल (Sacred sites) यानि पवित्र स्थल वे ..", icon: `${UP}/2025/09/temple-of-heaven-china-svgrepo-com-1.png`, href: "/heritage/sacred-sites" },
      { label: "लेजेंड्स", desc: "पौराणिक महानायकों, आध्यात्मिक विभूतियों और ..", icon: `${UP}/2025/09/hinduism-god-svgrepo-com-1.png`, href: "/heritage/legends" },
      { label: "पुस्तकें", desc: "पुस्तकें हमें हिंदू पौराणिक कथाओं, सनातन धर्म और ..", icon: `${UP}/2025/09/books-svgrepo-com-1.png`, href: "/heritage/books" },
    ],
  },
  {
    key: "culture",
    label: "कल्चर",
    href: LINKS.culture,
    intro:
      "भारतीय संस्कृति दुनिया की सबसे प्राचीन और व्यापक संस्कृतियों में से एक है। यहाँ जन्म से लेकर जीवन के हर चरण तक के लिए कोई न कोई संस्कार, रीति या परंपरा मौजूद है। भारत की संस्कृति इतनी समृद्ध है कि इसमें भाषा, पहनावा, भोजन, कला, नृत्य, संगीत, वास्तुकला और जीवनशैली जैसी विविधताएं भी धार्मिक और आध्यात्मिक गहराई से जुड़ी होती हैं।",
    subs: [
      { label: "त्योहार", desc: "हिंदू धर्म में त्योहार परंपराओं को निभाने और भगवान..", icon: `${UP}/2025/09/kumbh-kalash-svgrepo-com-1.png`, href: "/culture/festivals" },
      { label: "प्रतीक", desc: "प्रतीक (Symbols) – आध्यात्मिक रहस्य और शक्ति के..", icon: `${UP}/2025/09/atom-symbol-svgrepo-com-1.png`, href: "/culture/symbols" },
      { label: "रीति-रिवाज", desc: "हिंदू धर्म में जन्म से मृत्यु तक अनेक रीति-रिवाज..", icon: `${UP}/2025/09/yagna-ritual-svgrepo-com-1.png`, href: "/culture/rituals" },
    ],
  },
];

export function JaaneTabs({ featured }: { featured: Record<PillarKey, Post | null> }) {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    const last = PILLARS.length - 1;
    let next = index;
    if (e.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (e.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    else return;
    e.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="mt-6">
      <div role="tablist" aria-label="जानें" className="flex">
        {PILLARS.map((p, i) => {
          const selected = i === active;
          return (
            <button
              key={p.key}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              role="tab"
              type="button"
              id={`jaane-tab-${p.key}`}
              aria-selected={selected}
              aria-controls={`jaane-panel-${p.key}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`min-h-12 min-w-0 flex-1 px-2 py-3 sm:min-w-[116px] sm:flex-none font-heading text-base font-semibold active:scale-[0.97] motion-safe:transition-[scale,background-color,color] motion-safe:duration-150 motion-safe:ease-out-strong sm:px-7 ${
                selected ? "bg-bz-brown text-white" : "text-bz-brown hover:bg-bz-brown/10"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {PILLARS.map((p, i) => {
        const post = featured[p.key];
        return (
          <div
            key={p.key}
            role="tabpanel"
            id={`jaane-panel-${p.key}`}
            aria-labelledby={`jaane-tab-${p.key}`}
            hidden={i !== active}
            className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 rounded-lg border border-bz-brown p-4 sm:p-8 lg:grid-cols-2 lg:gap-20 motion-safe:animate-[bz-fade_150ms_ease-out]"
          >
            <div className="min-w-0">
              <h3 className="font-heading text-[32px] font-bold leading-tight text-bz-brown">{p.label}</h3>
              <p className="mt-3 line-clamp-3 whitespace-pre-line text-base leading-normal text-bz-intro">{p.intro}</p>
              <a href={p.href} className="mt-1 inline-flex min-h-11 items-center gap-2 rounded text-base text-bz-brown hover:underline">
                और पढ़ें <ChevronRight />
              </a>
              <ul className="mt-3 flex flex-col gap-3">
                {p.subs.map((s) => (
                  <li key={s.href}>
                    <a
                      href={s.href}
                      className="group flex min-h-[66px] items-center gap-3 rounded border border-bz-brown bg-white/40 px-2 py-2 active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
                    >
                      <Image src={s.icon} alt="" width={39} height={39} unoptimized className="size-[39px] shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-heading text-xl font-medium leading-tight text-bz-brown">{s.label}</span>
                        <span className="block truncate text-base leading-snug text-bz-intro">{s.desc}</span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-2 pr-2 text-base text-bz-brown group-hover:underline">
                        <span className="hidden sm:inline">और पढ़ें</span>
                        <ChevronRight />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mx-auto w-full max-w-[525px]">
              {post ? (
                <OverlayCard
                  post={post}
                  sizes="(min-width: 1024px) 525px, 100vw"
                  className="aspect-square w-full rounded-xl"
                />
              ) : (
                <p className="rounded-xl bg-white p-6 text-bz-muted">अभी कोई लेख उपलब्ध नहीं।</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
