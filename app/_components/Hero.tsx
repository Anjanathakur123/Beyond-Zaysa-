import Link from "next/link";
import { connection } from "next/server";
import { getPosts, getVratBySlug, getVratKatha } from "@/lib/wordpress";
import { getNextVrat, getPanchang, todayIst } from "@/lib/smriti";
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

/** Moon phase disc: lit fraction from the API's illumination %, lit from the right while waxing. */
function MoonPhase({ percent, waxing }: { percent: number; waxing: boolean }) {
  const lit = Math.min(1, Math.max(0, percent / 100));
  // Terminator ellipse x-radius: 1 at new/full moon, 0 at half.
  const rx = Math.abs(1 - 2 * lit) * 20;
  const litSide = waxing ? 1 : 0; // sweep flag for the outer arc
  const bulge = lit > 0.5 ? litSide : 1 - litSide;
  const d = `M24 4 A20 20 0 0 ${litSide} 24 44 A${rx} 20 0 0 ${bulge} 24 4Z`;
  return (
    <svg viewBox="0 0 48 48" className="size-[47px] shrink-0" aria-hidden>
      <circle cx="24" cy="24" r="20" fill="#2e1d10" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
      <path d={d} fill="#fbe7b5" />
    </svg>
  );
}

export async function PanchangCard() {
  // Read the date at request time so the card follows the IST calendar day; the fetch itself is cached per date.
  await connection();
  const p = await getPanchang(todayIst());
  return (
    <section aria-labelledby="panchang-title" className="overflow-hidden rounded-lg bg-white shadow-bz-card">
      {p ? (
        <>
          <div className="flex items-center gap-[5.8%] rounded-t-lg bg-bz-brown p-3 text-white">
            <MoonPhase percent={p.moon.percent} waxing={p.moon.waxing} />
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

function formatHindiDate(dateIso: string): string {
  return new Intl.DateTimeFormat("hi-IN", { timeZone: "UTC", day: "numeric", month: "long", weekday: "long" }).format(
    new Date(`${dateIso}T12:00:00Z`),
  );
}

/*
 * The next vrat (date + name) comes from the Smriti panchang API. The list below it is still the
 * 5 latest vrat katha: Smriti has no "next 30 days" endpoint yet.
 */
export async function UpcomingVrat() {
  await connection();
  const [next, items] = await Promise.all([getNextVrat(todayIst()), safe(getVratKatha(6), []).then((v) => v.slice(0, 5))]);
  // Only link the katha when it actually exists on WordPress.
  const katha = next?.kathaSlug ? await safe(getVratBySlug(next.kathaSlug), null) : null;
  return (
    <section aria-labelledby="vrat-side-title" className="rounded-xl bg-white p-4 shadow-bz-gold">
      <h2 id="vrat-side-title" className="font-heading text-xl font-semibold leading-snug text-bz-brown">
        आगामी 30 दिनों की व्रत कथाएँ
      </h2>
      {next && (
        <div className="relative mt-3 rounded-lg border border-bz-gold/40 bg-bz-cream px-3 py-2.5">
          <p className="text-xs font-medium text-bz-saffron">अगला व्रत · {formatHindiDate(next.dateIso)}</p>
          <p className="mt-0.5 font-semibold text-bz-brown">
            {katha ? (
              <Link
                href={toSitePath(katha.link)}
                className="after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none"
              >
                {next.name}
              </Link>
            ) : (
              next.name
            )}
          </p>
          {katha && <p className="text-xs text-bz-meta">कथा पढ़ें →</p>}
        </div>
      )}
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
