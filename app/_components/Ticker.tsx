import { CATEGORY_IDS, getPosts } from "@/lib/wordpress";
import { safe } from "@/lib/safe";
import { FlameIcon } from "./icons";
import { toSitePath } from "@/lib/routes";

export async function Ticker() {
  const posts = await safe(getPosts([CATEGORY_IDS.news], 5), []);
  if (posts.length === 0) return null;

  const items = (hidden: boolean) =>
    posts.map((p) => (
      <li key={p.id} className="flex items-center gap-2">
        <span aria-hidden className="text-lg leading-none text-bz-star">
          ★
        </span>
        <a
          href={toSitePath(p.link)}
          tabIndex={hidden ? -1 : undefined}
          className="block max-w-[230px] truncate rounded text-sm leading-[1.6] text-bz-brown hover:underline"
        >
          {p.title}
        </a>
      </li>
    ));

  return (
    <section
      aria-label="Trending now"
      className="flex min-h-[46px] overflow-hidden rounded-lg bg-white shadow-bz-card"
    >
      <div className="flex shrink-0 items-center gap-2.5 rounded-l-lg bg-bz-brown px-3 py-[11.5px] sm:w-[165px]">
        <FlameIcon className="size-5 shrink-0" />
        <span className="font-heading text-base font-semibold leading-tight text-white">Trending Now</span>
      </div>
      <div className="bz-marquee min-w-0 flex-1 self-center overflow-hidden">
        <div className="bz-marquee-track flex items-center">
          <ul className="flex items-center gap-10 px-5">{items(false)}</ul>
          <ul aria-hidden className="bz-marquee-dup flex items-center gap-10 px-5">
            {items(true)}
          </ul>
        </div>
      </div>
    </section>
  );
}
