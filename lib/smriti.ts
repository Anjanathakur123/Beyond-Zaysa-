import { cacheLife, cacheTag } from "next/cache";
import type { Lang } from "./english-path";
import { PANCHANG_WORDS } from "./panchang-words";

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

/** Today's date in IST as YYYY-MM-DD. Call only at request time (after `connection()`). */
export function todayIst(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(now);
}

/**
 * One day's panchang. Cached per (date, city): a new date is a new cache entry, so the card rolls
 * over at IST midnight on its own; the entry is refreshed every few hours in case upstream corrects data.
 */
async function getSmritiDay(dateIso: string, city: string): Promise<SmritiDay> {
  "use cache: remote";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 2 * 86400 });
  cacheTag("panchang");
  const url = `${SMRITI_BASE}/panchang/day/${encodeURIComponent(dateIso)}?city=${encodeURIComponent(city)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`Smriti ${res.status} for ${url}`);
  return (await res.json()) as SmritiDay;
}

/* ------------------------------------------------------------------ */
/* Home page: today's tithi band and the next vrats                    */
/* ------------------------------------------------------------------ */

const DAY_MS = 86_400_000;

function addDays(dateIso: string, n: number): string {
  return new Date(Date.parse(`${dateIso}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** "Wednesday, 23 December 2026" (en-IN) or "बुधवार, 23 दिसंबर 2026" (hi-IN). */
function longDate(dateIso: string, lang: Lang): string {
  const locale = lang === "en" ? "en-IN" : "hi-IN";
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(
    new Date(`${dateIso}T12:00:00Z`),
  );
}

/** "11:42 PM" -> "रात 11:42" / "11:42 PM"; "06:15 AM, Nov 24" -> "कल सुबह 06:15" / "tomorrow 06:15 AM". */
function localTime(t: string | null | undefined, lang: Lang): string {
  if (!t) return "";
  const m = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)(,.*)?$/i);
  if (!m) return t;
  const h24 = (Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0);
  const words = PANCHANG_WORDS[lang];
  const time = words.clock(h24, m[2]);
  return m[4] ? words.tomorrow(time) : time;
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
  /** e.g. "रात 11:42" / "11:42 PM" (when the tithi ends) */
  tithiUntil: string;
  /** In Hindi: the nakshatra name, or the API's English name when unmapped. In English: the API's name. Empty when the API has none. */
  nakshatraName: string;
  nakshatraUntil: string;
  /** 24-hour "06:50" / "17:25" */
  sunrise: string;
  sunset: string;
  /** e.g. "शुक्ल चतुर्दशी" / "Shukla Chaturdashi" */
  title: string;
  /** e.g. "सोमवार, 23 नवंबर 2026 · कार्तिक, विक्रम संवत 2083" / "Monday, 23 November 2026 · Kartik, Vikram Samvat 2083" */
  dateLine: string;
  moon: { percent: number; waxing: boolean };
};

/** Today's tithi summary for the home page band, in `lang`. Null on any failure. */
export async function getTodayTithi(dateIso: string, lang: Lang, city = DEFAULT_CITY): Promise<TodayTithi | null> {
  try {
    const { day, panchang } = await getSmritiDay(dateIso, city);
    if (!day.tithi || !day.paksha) return null;
    const hindi = lang === "hi";
    const pakshaShort = (hindi ? (day.paksha.nameHindi ?? day.paksha.name) : day.paksha.name).replace(/\s*(पक्ष|paksha)$/i, "");
    const tithi = hindi ? (day.tithi.nameHindi ?? day.tithi.name) : day.tithi.name;
    const monthName = day.hinduMonth && (hindi ? (day.hinduMonth.nameHindi ?? day.hinduMonth.name) : day.hinduMonth.name);
    const samvat = day.vikramSamvat ? PANCHANG_WORDS[lang].vikramSamvat(day.vikramSamvat.year) : "";
    const dateLine = [longDate(dateIso, lang), [monthName, samvat].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
    const nakshatra = day.nakshatra && (hindi ? (NAKSHATRA_HI[nakKey(day.nakshatra.name)] ?? day.nakshatra.name) : day.nakshatra.name);
    return {
      title: `${pakshaShort} ${tithi}`,
      tithiUntil: localTime(day.tithi.endTime, lang),
      nakshatraName: nakshatra ?? "",
      nakshatraUntil: localTime(day.nakshatra?.endTime, lang),
      sunrise: clock24(panchang.sunrise),
      sunset: clock24(panchang.sunset),
      dateLine,
      moon: { percent: day.moonIllumination?.percent ?? 50, waxing: /shukla/i.test(day.paksha.name) },
    };
  } catch (error) {
    console.error("[beyond-zasya] tithi fetch failed:", error instanceof Error ? error.message : error);
    return null;
  }
}

export type UpcomingVrat = {
  /** The Hindi name. */
  name: string;
  /** The API's English name. */
  nameEn: string;
  dateIso: string;
  kathaSlug: string | null;
};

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
        nameEn: v.name,
        dateIso: d,
        kathaSlug: v.katha?.slug ?? null,
      });
    }
  });
  return out.slice(0, limit);
}
