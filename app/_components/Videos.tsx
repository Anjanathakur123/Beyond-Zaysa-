import Image from "next/image";
import { getLatestVideos } from "@/lib/youtube";
import { safe } from "@/lib/safe";
import { RailCarousel } from "./RailCarousel";
import { Band, SectionHeading } from "./SectionHeading";
import { LINKS } from "./links";

/** Whole section so it disappears when the YouTube feed fails or is empty. */
export async function LatestVideos() {
  const videos = await safe(getLatestVideos(8), []);
  if (videos.length === 0) return null;
  return (
    <Band aria-labelledby="videos-title" className="bg-white">
      <SectionHeading id="videos-title" title="लेटेस्ट वीडियो" href={LINKS.videos} />
      <div className="mt-10">
        <RailCarousel label="लेटेस्ट वीडियो" className="gap-5">
          {videos.map((v) => (
            <li key={v.id} className="w-[80%] shrink-0 snap-start sm:w-[calc((100%-20px)/2)] lg:w-[calc((100%-60px)/4)]">
              <a
                href={v.url}
                target="_blank"
                rel="noopener"
                className="group relative block aspect-video overflow-hidden rounded-lg bg-black active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
              >
                <Image
                  src={v.thumbnail}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 310px, (min-width: 640px) 50vw, 80vw"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out-strong motion-safe:group-hover:scale-[1.03]"
                />
                <span aria-hidden className="absolute inset-x-0 top-0 h-16 bg-linear-to-b from-black/75 to-transparent" />
                <span className="absolute inset-x-0 top-0 line-clamp-1 px-4 pt-3 text-base font-medium leading-snug text-white">
                  {v.title}
                  <span className="sr-only"> (opens on YouTube in a new tab)</span>
                </span>
                <span
                  aria-hidden
                  className="absolute left-1/2 top-1/2 flex h-12 w-[68px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl bg-[#f03] group-hover:bg-[#e00]"
                >
                  <svg viewBox="0 0 24 24" width={22} height={22} fill="#fff">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </a>
            </li>
          ))}
        </RailCarousel>
      </div>
    </Band>
  );
}
