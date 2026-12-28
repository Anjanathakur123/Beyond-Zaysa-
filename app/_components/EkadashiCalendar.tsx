import { connection } from "next/server";
import { ekadashiInfo } from "@/lib/ekadashi";
import type { Lang } from "@/lib/english-path";
import { PANCHANG_WORDS } from "@/lib/panchang-words";
import type { HinduMonth, Paksha } from "@/lib/panchang-words";
import { hindiOnlyTitle } from "@/lib/post-html";
import { siteHref } from "@/lib/routes";
import { hindiLang } from "@/lib/text-lang";
import { VRAT_PAGE_COPY } from "@/lib/vrat-copy";
import { safe } from "@/lib/safe";
import { getUpcomingVrats, todayIst } from "@/lib/smriti";

export type EkadashiItem = { id: number; slug: string; title: string; link: string };

/** Hover lift for the katha rows (hover is gated to real pointers by Tailwind v4), press feedback on all. */
const row =
  "group flex min-h-[52px] items-center justify-between gap-2 rounded-lg px-2 py-2 no-underline md:gap-3 md:px-3 motion-safe:transition-[background-color,scale] motion-safe:duration-150 motion-safe:ease-out-strong hover:bg-hz-band active:scale-[0.98]";

function Arrow() {
  return (
    <svg
      aria-hidden
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="hidden shrink-0 text-hz-caption sm:block motion-safe:transition-transform motion-safe:duration-150 group-hover:translate-x-0.5 group-hover:text-hz-link"
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

/**
 * "सालभर की 24 एकादशियाँ": one card per Hindu month (मार्गशीर्ष to कार्तिक), each with its कृष्ण and शुक्ल
 * पक्ष Ekadashi linking to that katha. Kathas outside the 24 are listed after the months.
 */
export function EkadashiCalendar({ heading, items, lang }: { heading: string; items: EkadashiItem[]; lang: Lang }) {
  const words = PANCHANG_WORDS[lang];
  const copy = VRAT_PAGE_COPY[lang].ekadashi;
  const months: { month: HinduMonth; days: Partial<Record<Paksha, EkadashiItem>> }[] = [];
  const others: EkadashiItem[] = [];
  for (const item of items) {
    const info = ekadashiInfo(item.slug);
    if (!info) {
      others.push(item);
      continue;
    }
    let m = months.find((x) => x.month === info.month);
    if (!m) months.push((m = { month: info.month, days: {} }));
    m.days[info.paksha] = item;
  }
  if (months.length === 0 && others.length === 0) return null;

  return (
    <section aria-labelledby="ekadashi-list" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 id="ekadashi-list" className="font-hz-display text-[28px] font-normal leading-tight text-bz-brown md:text-[34px]">
          {heading}
        </h2>
        <p className="text-[15px] text-hz-body">{copy.intro}</p>
      </div>

      <ol className="grid grid-cols-2 gap-2.5 md:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] md:gap-3">
        {months.map(({ month, days }, i) => (
          <li key={month} className="flex min-w-0 flex-col rounded-xl border border-hz-rule bg-white p-1.5 pt-3 md:p-2">
            <div className="flex items-baseline justify-between gap-2 px-2 pb-1 md:px-3">
              <h3 className="text-base font-bold text-bz-brown md:text-[17px]">{words.months[month]}</h3>
              <span className="text-[13px] tabular-nums text-hz-caption">{words.monthNumber(i + 1)}</span>
            </div>
            {(["krishna", "shukla"] as const).map((paksha) => {
              const item = days[paksha];
              if (!item) return null;
              return (
                <a key={paksha} href={siteHref(item.link, lang)} className={row}>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[13px] font-medium text-bz-saffron">{words.pakshaLabel(words.paksha[paksha])}</span>
                    <span lang={hindiLang(item.title, lang)} className="text-[15px] font-semibold leading-snug text-hz-ink group-hover:text-hz-link md:text-[17px]">
                      {hindiOnlyTitle(item.title)}
                    </span>
                  </span>
                  <Arrow />
                </a>
              );
            })}
          </li>
        ))}
      </ol>

      {others.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-lg font-bold text-bz-brown">{copy.more}</h3>
          <ul className="flex flex-col rounded-xl border border-hz-rule bg-white p-2">
            {others.map((item) => (
              <li key={item.id}>
                <a href={siteHref(item.link, lang)} className={row}>
                  <span lang={hindiLang(item.title, lang)} className="text-[17px] font-semibold text-hz-ink group-hover:text-hz-link">{hindiOnlyTitle(item.title)}</span>
                  <Arrow />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

const dayName = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { timeZone: "UTC", day: "numeric", month: "long", weekday: "long" }).format(
    new Date(`${iso}T12:00:00Z`),
  );

/**
 * "अगली एकादशी" strip: the next Ekadashi in the coming 30 days (Smriti panchang), linking to its katha.
 * Read per request (IST day); the post page is a blocking route, so it resolves with the rest of the page. Nothing when the panchang is unavailable.
 */
export async function NextEkadashi({ items, lang }: { items: EkadashiItem[]; lang: Lang }) {
  await connection();
  const words = PANCHANG_WORDS[lang];
  const copy = VRAT_PAGE_COPY[lang].ekadashi;
  const today = todayIst();
  const vrats = await safe(getUpcomingVrats(today, 30), []);
  const bySlug = new Map(items.map((i) => [i.slug, i]));
  const next = vrats.find((v) => v.kathaSlug && bySlug.has(v.kathaSlug));
  const item = next?.kathaSlug ? bySlug.get(next.kathaSlug) : undefined;
  if (!next || !item) return null;
  const info = ekadashiInfo(item.slug);
  const isToday = next.dateIso === today;

  return (
    <a
      href={siteHref(item.link, lang)}
      className="group flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl border border-bz-gold/50 bg-bz-cream px-5 py-4 no-underline motion-safe:transition-[translate,box-shadow,scale] motion-safe:duration-200 motion-safe:ease-out-strong hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-12px_rgba(74,48,27,0.35)] active:scale-[0.98]"
    >
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold text-bz-saffron">
          {isToday ? copy.today : copy.next} · <time dateTime={next.dateIso}>{dayName(next.dateIso, lang)}</time>
        </span>
        <span lang={hindiLang(item.title, lang)} className="font-hz-display text-2xl text-bz-brown group-hover:text-hz-link">{hindiOnlyTitle(item.title)}</span>
        {info && (
          <span className="text-sm text-hz-body">
            {words.monthPaksha(words.months[info.month], words.paksha[info.paksha])}
          </span>
        )}
      </span>
      <span className="text-[15px] font-semibold text-hz-link underline underline-offset-4">{copy.read}</span>
    </a>
  );
}
