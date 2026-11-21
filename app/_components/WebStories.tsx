import Image from "next/image";
import { getWebStories } from "@/lib/wordpress";
import { safe } from "@/lib/safe";
import { RailCarousel } from "./RailCarousel";

export async function WebStoriesRail() {
  const stories = await safe(getWebStories(10), []);
  if (stories.length === 0) {
    return <p className="text-bz-muted">अभी कोई वेब स्टोरी उपलब्ध नहीं।</p>;
  }
  return (
    <RailCarousel label="वेब स्टोरी" className="gap-8 px-1 py-1">
      {stories.map((s) => (
        <li key={s.id} className="w-40 shrink-0 snap-start">
          <a
            href={s.link}
            className="group relative block h-[243px] overflow-hidden rounded-lg bg-bz-surface-2 active:scale-[0.97] motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:ease-out-strong"
          >
            {s.poster && (
              <Image
                src={s.poster.url}
                alt={s.title}
                fill
                sizes="160px"
                className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out-strong motion-safe:group-hover:scale-[1.03]"
              />
            )}
          </a>
        </li>
      ))}
    </RailCarousel>
  );
}
