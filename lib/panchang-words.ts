import type { Lang } from "./english-path.ts";

/**
 * The words of the panchang that the Smriti API doesn't give in both languages (it gives English names and Hindi names
 * for the tithi, paksha, month and vrats, but no Vikram Samvat label, time-of-day words or tile labels), and the names
 * of the Hindu months and pakshas the static Ekadashi table (lib/ekadashi.ts) is keyed by. Plain module, so node:test
 * can load it.
 */

/** The 12 Hindu months, in the order of the year (purnimanta, as the Ekadashi table counts them). */
export type HinduMonth =
  | "margashirsha"
  | "pausha"
  | "magha"
  | "phalguna"
  | "chaitra"
  | "vaishakha"
  | "jyeshtha"
  | "ashadha"
  | "shravana"
  | "bhadrapada"
  | "ashwin"
  | "kartik";

export type Paksha = "krishna" | "shukla";

type PanchangWords = {
  title: string;
  tithi: string;
  nakshatra: string;
  sunrise: string;
  sunset: string;
  /** "<time> तक" / "until <time>" */
  until: (time: string) => string;
  /** "विक्रम संवत 2083" */
  vikramSamvat: (year: number) => string;
  /** The next day's time, e.g. "कल सुबह 06:15". */
  tomorrow: (time: string) => string;
  /** A clock time: Hindi names the part of the day ("रात 11:42"), English keeps the 12-hour clock ("11:42 PM"). */
  clock: (hour24: number, minutes: string) => string;
  moonPhase: (percent: number) => string;
  months: Record<HinduMonth, string>;
  paksha: Record<Paksha, string>;
  /** "<month> मास, <paksha> पक्ष" */
  monthPaksha: (month: string, paksha: string) => string;
  /** "<paksha> पक्ष" */
  pakshaLabel: (paksha: string) => string;
  monthNumber: (n: number) => string;
};

const pad = (n: number) => String(n).padStart(2, "0");

export const PANCHANG_WORDS: Record<Lang, PanchangWords> = {
  hi: {
    title: "आज का पंचांग",
    tithi: "तिथि",
    nakshatra: "नक्षत्र",
    sunrise: "सूर्योदय",
    sunset: "सूर्यास्त",
    until: (time) => `${time} तक`,
    vikramSamvat: (year) => `विक्रम संवत ${year}`,
    tomorrow: (time) => `कल ${time}`,
    clock: (hour24, minutes) => {
      const part = hour24 < 4 ? "रात" : hour24 < 12 ? "सुबह" : hour24 < 16 ? "दोपहर" : hour24 < 19 ? "शाम" : "रात";
      return `${part} ${pad(hour24 % 12 || 12)}:${minutes}`;
    },
    moonPhase: (percent) => `चंद्र कला ${percent}%`,
    months: {
      margashirsha: "मार्गशीर्ष",
      pausha: "पौष",
      magha: "माघ",
      phalguna: "फाल्गुन",
      chaitra: "चैत्र",
      vaishakha: "वैशाख",
      jyeshtha: "ज्येष्ठ",
      ashadha: "आषाढ़",
      shravana: "श्रावण",
      bhadrapada: "भाद्रपद",
      ashwin: "आश्विन",
      kartik: "कार्तिक",
    },
    paksha: { krishna: "कृष्ण", shukla: "शुक्ल" },
    monthPaksha: (month, paksha) => `${month} मास, ${paksha} पक्ष`,
    pakshaLabel: (paksha) => `${paksha} पक्ष`,
    monthNumber: (n) => `माह ${n}`,
  },
  en: {
    title: "Today's Panchang",
    tithi: "Tithi",
    nakshatra: "Nakshatra",
    sunrise: "Sunrise",
    sunset: "Sunset",
    until: (time) => `until ${time}`,
    vikramSamvat: (year) => `Vikram Samvat ${year}`,
    tomorrow: (time) => `tomorrow ${time}`,
    clock: (hour24, minutes) => `${pad(hour24 % 12 || 12)}:${minutes} ${hour24 < 12 ? "AM" : "PM"}`,
    moonPhase: (percent) => `Moon ${percent}% lit`,
    months: {
      margashirsha: "Margashirsha",
      pausha: "Pausha",
      magha: "Magha",
      phalguna: "Phalguna",
      chaitra: "Chaitra",
      vaishakha: "Vaishakha",
      jyeshtha: "Jyeshtha",
      ashadha: "Ashadha",
      shravana: "Shravana",
      bhadrapada: "Bhadrapada",
      ashwin: "Ashwin",
      kartik: "Kartik",
    },
    paksha: { krishna: "Krishna", shukla: "Shukla" },
    monthPaksha: (month, paksha) => `${month} month, ${paksha} Paksha`,
    pakshaLabel: (paksha) => `${paksha} Paksha`,
    monthNumber: (n) => `Month ${n}`,
  },
};
