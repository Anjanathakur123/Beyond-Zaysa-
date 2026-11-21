import Link from "next/link";
import Image from "next/image";
import { getPanchang, getPosts, getVratKatha } from "@/lib/wordpress";
import { safe } from "@/lib/safe";
import { OverlayCard } from "./PostCard";
import { ChevronRight } from "./icons";
import { LINKS } from "./links";
import { toSitePath } from "@/lib/routes";

/*
 * Hero slots, each showing the latest post of one WordPress category:
 * big card = Temples, small card 1 = Hindu Devi Devta, small card 2 = Festivals.
 */
const HERO_CATEGORY_IDS = {
  temples: 12,
  gods: 10, // "Hindu Devi Devta"
  festivals: 13,
} as const;

export async function HeroPosts() {
  const latest = (id: number) => safe(getPosts([id], 1), []).then((list) => list[0]);
  const slots = await Promise.all([
    latest(HERO_CATEGORY_IDS.temples),
    latest(HERO_CATEGORY_IDS.gods),
    latest(HERO_CATEGORY_IDS.festivals),
  ]);
  const posts = slots.filter((p): p is NonNullable<typeof p> => Boolean(p));
  if (posts.length === 0) {
    return <EmptyNote>अभी कोई लेख उपलब्ध नहीं।</EmptyNote>;
  }
  const [first, ...rest] = posts;
  return (
    <div className="flex flex-col gap-5">
      <OverlayCard
        post={first}
        priority
        excerpt
        sizes="(min-width: 1024px) 960px, 100vw"
        className="h-[360px] rounded-lg sm:h-[420px]"
      />
      {rest.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {rest.map((p) => (
            <OverlayCard
              key={p.id}
              post={p}
              sizes="(min-width: 1024px) 470px, (min-width: 640px) 50vw, 100vw"
              className="h-[183px] rounded-lg"
            />
          ))}
        </div>
      )}
    </div>
  );
}

export async function PanchangCard() {
  const p = await getPanchang();
  return (
    <section aria-labelledby="panchang-title" className="overflow-hidden rounded-lg bg-white shadow-bz-card">
      {p ? (
        <>
          <div className="flex items-center gap-[5.8%] rounded-t-lg bg-bz-brown p-3 text-white">
            {p.moonIcon && (
              <Image src={p.moonIcon} alt="" width={47} height={47} className="size-[47px] shrink-0" />
            )}
            <div className="min-w-0">
              <h2 id="panchang-title" className="mb-1 font-heading text-lg font-normal leading-none">
                {p.day} {p.month}
              </h2>
              <p className="text-xs leading-[1.4]">
                {p.paksha}
                {p.paksha && p.tithi ? ", " : ""}
                {p.tithi}
              </p>
              <p className="text-xs leading-[1.4]">{p.samvata}</p>
            </div>
          </div>
          <dl className="px-4 pb-4">
            {p.rows.map((r) => (
              <div
                key={r.label}
                className="mt-2 flex items-center justify-between gap-4 border-b-[0.5px] border-[rgba(0,109,119,0.22)] px-3 py-1.5 last:border-b-0"
              >
                <dt className="text-sm font-semibold text-bz-brown">{r.label}</dt>
                <dd className="text-right text-xs leading-[1.4] text-bz-brown">{r.value}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <div className="p-6">
          <h2 id="panchang-title" className="font-heading text-lg">पंचांग</h2>
          <p className="mt-2 text-sm text-bz-muted">पंचांग उपलब्ध नहीं</p>
        </div>
      )}
    </section>
  );
}

/*
 * The live site's "next 30 days" vrat list is empty and the vrat-katha posts carry no date
 * data (no vrat date field in the REST response), so this shows the 5 latest vrat katha
 * instead. Swap to a real upcoming-dates source once one exists.
 */
export async function UpcomingVrat() {
  const items = (await safe(getVratKatha(6), [])).slice(0, 5);
  return (
    <section aria-labelledby="vrat-side-title" className="rounded-xl bg-white p-4 shadow-bz-gold">
      <h2 id="vrat-side-title" className="font-heading text-xl font-semibold leading-snug text-bz-brown">
        आगामी 30 दिनों की व्रत कथाएँ
      </h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-bz-meta">अभी कोई व्रत कथा उपलब्ध नहीं।</p>
      ) : (
        <ul className="mt-2">
          {items.map((v) => (
            <li key={v.id} className="border-b border-bz-line last:border-b-0">
              <a
                href={toSitePath(v.link)}
                className="flex min-h-11 items-center justify-between gap-3 rounded py-2 text-sm text-bz-brown hover:underline"
              >
                <span>{v.title}</span>
                <ChevronRight className="shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      )}
      <Link
        href={LINKS.vratKatha}
        className="mt-2 inline-flex min-h-11 items-center rounded text-sm font-medium text-bz-brown underline underline-offset-4"
      >
        सभी व्रत कथाएँ
      </Link>
    </section>
  );
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg bg-white p-6 text-bz-muted shadow-bz-card">{children}</p>;
}
