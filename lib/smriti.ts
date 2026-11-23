import { cacheLife, cacheTag } from "next/cache";
import type { Panchang } from "./wordpress";

/**
 * Smriti panchang API (Zasya). Replaces scraping the WordPress homepage for the panchang.
 * GET /v1/panchang/day/{YYYY-MM-DD}?city={id}; city ids come from /v1/cities (default "new-delhi",
 * which matches the timings the live site shows).
 */
const SMRITI_BASE = process.env.SMRITI_API_URL ?? "https://smriti-api.zasyasolutions.com/v1";
export const DEFAULT_CITY = "new-delhi";
const TIMEZONE = "Asia/Kolkata";

/** Only the fields we read. The response carries much more (choghadiya, muhurtas, dayLines, ...). */
type SmritiDay = {
  dateIso: string;
  panchang: {
    sunrise: string | null;
    sunset: string | null;
    tithi: string | null;
  };
  day: {
    tithi: { name: string; number: number } | null;
    paksha: { name: string } | null;
    hinduMonth: { name: string; system: "purnimanta" | "amanta" } | null;
    vikramSamvat: { year: number; name: string } | null;
    moonIllumination: { percent: number } | null;
  };
  nextVrat: {
    name: string;
    nameHindi: string;
    dateIso: string;
    katha: { slug: string; title: string } | null;
  } | null;
};

export type NextVrat = {
  name: string;
  dateIso: string;
  kathaSlug: string | null;
};

/** Today's date in IST as YYYY-MM-DD. Call only at request time (after `connection()`). */
export function todayIst(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(now);
}

/**
 * One day's panchang. Cached per (date, city): a new date is a new cache entry, so the card rolls
 * over at IST midnight on its own; the entry is refreshed every few hours in case upstream corrects data.
 */
async function getSmritiDay(dateIso: string, city: string): Promise<SmritiDay> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 2 * 86400 });
  cacheTag("panchang");
  const url = `${SMRITI_BASE}/panchang/day/${encodeURIComponent(dateIso)}?city=${encodeURIComponent(city)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`Smriti ${res.status} for ${url}`);
  return (await res.json()) as SmritiDay;
}

/** Day of the lunar month as the live card shows it (purnimanta: Krishna 1-15, then Shukla 16-30). */
function lunarDay(tithiNumber: number, paksha: string, system: string): number {
  // Smriti numbers tithis 1-30 across the month (Shukla 1-15, Krishna 16-30).
  const n = tithiNumber > 15 ? tithiNumber - 15 : tithiNumber;
  const shukla = /shukla/i.test(paksha);
  if (system === "purnimanta") return shukla ? n + 15 : n;
  return shukla ? n : n + 15;
}

function formatLongDate(dateIso: string): string {
  const d = new Date(`${dateIso}T12:00:00Z`);
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...o }).format(d);
  return `${part({ weekday: "long" })}, ${part({ day: "numeric" })} ${part({ month: "long" })} ${part({ year: "numeric" })}`;
}

/** Panchang card data for a date, in the same shape the card already renders. Null on any failure. */
export async function getPanchang(dateIso: string, city = DEFAULT_CITY): Promise<Panchang | null> {
  try {
    const { day, panchang } = await getSmritiDay(dateIso, city);
    if (!day.tithi || !day.paksha || !day.hinduMonth) return null;
    const paksha = `${day.paksha.name} Paksha`;
    const rows: Panchang["rows"] = [{ label: "Date", value: formatLongDate(dateIso) }];
    if (panchang.tithi) rows.push({ label: "Tithi", value: panchang.tithi });
    if (panchang.sunrise) rows.push({ label: "Sunrise", value: panchang.sunrise });
    if (panchang.sunset) rows.push({ label: "Sunset", value: panchang.sunset });
    return {
      day: String(lunarDay(day.tithi.number, day.paksha.name, day.hinduMonth.system)),
      month: day.hinduMonth.name,
      paksha,
      tithi: day.tithi.name,
      samvata: day.vikramSamvat ? `${day.vikramSamvat.year} ${day.vikramSamvat.name}, Vikrama Samvata` : "",
      moon: { percent: day.moonIllumination?.percent ?? 50, waxing: /shukla/i.test(day.paksha.name) },
      rows,
    };
  } catch (error) {
    console.error("[beyond-zasya] panchang fetch failed:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** The next upcoming vrat from today's panchang, or null. */
export async function getNextVrat(dateIso: string, city = DEFAULT_CITY): Promise<NextVrat | null> {
  try {
    const { nextVrat } = await getSmritiDay(dateIso, city);
    if (!nextVrat) return null;
    return {
      name: nextVrat.nameHindi || nextVrat.name,
      dateIso: nextVrat.dateIso,
      kathaSlug: nextVrat.katha?.slug ?? null,
    };
  } catch {
    return null;
  }
}
