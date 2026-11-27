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
    weekday: { name: string } | null;
    tithi: { name: string; nameHindi?: string; number: number; endTime?: string } | null;
    paksha: { name: string; nameHindi?: string } | null;
    hinduMonth: { name: string; nameHindi?: string; system: "purnimanta" | "amanta" } | null;
    vikramSamvat: { year: number; name: string } | null;
    moonIllumination: { percent: number } | null;
    nakshatra?: { name: string; endTime?: string } | null;
  };
  today?: {
    vrats?: { name: string; nameHindi?: string; katha?: { slug: string } | null }[];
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

/* ------------------------------------------------------------------ */
/* Home page: today's tithi band and the next vrats                    */
/* ------------------------------------------------------------------ */

const DAY_MS = 86_400_000;

function addDays(dateIso: string, n: number): string {
  return new Date(Date.parse(`${dateIso}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

function hiDate(dateIso: string, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("hi-IN", { timeZone: "UTC", ...opts }).format(new Date(`${dateIso}T12:00:00Z`));
}

/** "11:42 PM" -> "रात 11:42"; "06:15 AM, Nov 24" -> "कल सुबह 06:15". */
function hiTime(t: string | null | undefined): string {
  if (!t) return "";
  const m = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)(,.*)?$/i);
  if (!m) return t;
  const h12 = Number(m[1]);
  const h24 = (h12 % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0);
  const part = h24 < 4 ? "रात" : h24 < 12 ? "सुबह" : h24 < 16 ? "दोपहर" : h24 < 19 ? "शाम" : "रात";
  return `${m[4] ? "कल " : ""}${part} ${m[1].padStart(2, "0")}:${m[2]}`;
}

/** "06:50 AM" -> "06:50" (clock only, for sunrise / sunset). */
function clock(t: string | null | undefined): string {
  return t ? t.replace(/\s*(AM|PM).*$/i, "") : "";
}

/** "06:50 AM" -> "06:50", "05:25 PM" -> "17:25" (24-hour clock for the panchang tiles). */
function clock24(t: string | null | undefined): string {
  if (!t) return "";
  const m = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return t;
  let h = Number(m[1]);
  if (m[3]) h = (h % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0);
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

const nakKey = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

/** The 27 nakshatras in Hindi, keyed by the API's English name (case, spaces and punctuation ignored). */
const NAKSHATRA_HI: Record<string, string> = Object.fromEntries(
  Object.entries({
    Ashwini: "अश्विनी",
    Bharani: "भरणी",
    Krittika: "कृत्तिका",
    Rohini: "रोहिणी",
    Mrigashira: "मृगशिरा",
    Ardra: "आर्द्रा",
    Punarvasu: "पुनर्वसु",
    Pushya: "पुष्य",
    Ashlesha: "आश्लेषा",
    Magha: "मघा",
    "Purva Phalguni": "पूर्वाफाल्गुनी",
    "Uttara Phalguni": "उत्तराफाल्गुनी",
    Hasta: "हस्त",
    Chitra: "चित्रा",
    Swati: "स्वाति",
    Vishakha: "विशाखा",
    Anuradha: "अनुराधा",
    Jyeshtha: "ज्येष्ठा",
    Mula: "मूल",
    "Purva Ashadha": "पूर्वाषाढ़ा",
    "Uttara Ashadha": "उत्तराषाढ़ा",
    Shravana: "श्रवण",
    Dhanishta: "धनिष्ठा",
    Shatabhisha: "शतभिषा",
    "Purva Bhadrapada": "पूर्वाभाद्रपद",
    "Uttara Bhadrapada": "उत्तराभाद्रपद",
    Revati: "रेवती",
  }).map(([k, v]) => [nakKey(k), v]),
);

export type TodayTithi = {
  /** e.g. "रात 11:42" (when the tithi ends) */
  tithiUntil: string;
  /** Hindi nakshatra name, or the API's English name when unmapped. Empty when the API has none. */
  nakshatraName: string;
  nakshatraUntil: string;
  /** 24-hour "06:50" / "17:25" */
  sunrise: string;
  sunset: string;
  /** e.g. "शुक्ल चतुर्दशी" */
  title: string;
  /** e.g. "सोमवार, 23 नवंबर 2026 · कार्तिक, विक्रम संवत 2083" */
  dateLine: string;
  /** e.g. "सूर्योदय 06:50 · सूर्यास्त 05:25 · तिथि रात 11:42 तक" */
  timesLine: string;
  moon: { percent: number; waxing: boolean };
};

/** Today's tithi summary for the home page band. Null on any failure. */
export async function getTodayTithi(dateIso: string, city = DEFAULT_CITY): Promise<TodayTithi | null> {
  try {
    const { day, panchang } = await getSmritiDay(dateIso, city);
    if (!day.tithi || !day.paksha) return null;
    const pakshaShort = (day.paksha.nameHindi ?? day.paksha.name).replace(/\s*पक्ष$/, "");
    const tithi = day.tithi.nameHindi ?? day.tithi.name;
    const month = day.hinduMonth?.nameHindi ?? day.hinduMonth?.name;
    const samvat = day.vikramSamvat ? `विक्रम संवत ${day.vikramSamvat.year}` : "";
    const dateLine = [
      hiDate(dateIso, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
      [month, samvat].filter(Boolean).join(", "),
    ]
      .filter(Boolean)
      .join(" · ");
    const times = [
      panchang.sunrise && `सूर्योदय ${clock(panchang.sunrise)}`,
      panchang.sunset && `सूर्यास्त ${clock(panchang.sunset)}`,
      day.tithi.endTime && `तिथि ${hiTime(day.tithi.endTime)} तक`,
    ].filter(Boolean);
    return {
      title: `${pakshaShort} ${tithi}`,
      tithiUntil: hiTime(day.tithi.endTime),
      nakshatraName: day.nakshatra ? (NAKSHATRA_HI[nakKey(day.nakshatra.name)] ?? day.nakshatra.name) : "",
      nakshatraUntil: hiTime(day.nakshatra?.endTime),
      sunrise: clock24(panchang.sunrise),
      sunset: clock24(panchang.sunset),
      dateLine,
      timesLine: times.join(" · "),
      moon: { percent: day.moonIllumination?.percent ?? 50, waxing: /shukla/i.test(day.paksha.name) },
    };
  } catch (error) {
    console.error("[beyond-zasya] tithi fetch failed:", error instanceof Error ? error.message : error);
    return null;
  }
}

export type UpcomingVrat = {
  name: string;
  dateIso: string;
  /** "27 नवं" */
  dateLabel: string;
  kathaSlug: string | null;
};

const SHORT_MONTHS = ["जन", "फ़र", "मार्च", "अप्रै", "मई", "जून", "जुला", "अग", "सितं", "अक्टू", "नवं", "दिसं"];

/**
 * Vrats in the next `days` days (today included), in date order; all of them unless `limit` is given.
 * Each day is its own cached Smriti call, so after the first visit of a day this costs nothing; a failed
 * day is skipped.
 */
export async function getUpcomingVrats(fromIso: string, days = 30, limit = Infinity, city = DEFAULT_CITY): Promise<UpcomingVrat[]> {
  const dates = Array.from({ length: days }, (_, i) => addDays(fromIso, i));
  const results = await Promise.all(dates.map((d) => getSmritiDay(d, city).catch(() => null)));
  const out: UpcomingVrat[] = [];
  results.forEach((r, i) => {
    for (const v of r?.today?.vrats ?? []) {
      const d = dates[i];
      out.push({
        name: v.nameHindi || v.name,
        dateIso: d,
        dateLabel: `${Number(d.slice(8, 10))} ${SHORT_MONTHS[Number(d.slice(5, 7)) - 1]}`,
        kathaSlug: v.katha?.slug ?? null,
      });
    }
  });
  return out.slice(0, limit);
}
