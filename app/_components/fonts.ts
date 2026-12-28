import { Mukta, Noto_Sans_Devanagari, Tiro_Devanagari_Hindi } from "next/font/google";
import localFont from "next/font/local";

/** The site's fonts, shared by the root layout (app/[lang]/layout.tsx) and app/global-not-found.tsx. */
const avenue = localFont({
  src: "../fonts/Avenue.ttf",
  variable: "--font-avenue",
  display: "swap",
});

// Avenue has no Devanagari glyphs, so Noto Sans Devanagari is its fallback (headings).
const notoDeva = Noto_Sans_Devanagari({
  variable: "--font-noto-deva",
  subsets: ["devanagari", "latin"],
  display: "swap",
});

// Redesign: Tiro Devanagari Hindi for display headings, Mukta for text and the site chrome (both have Devanagari).
const tiro = Tiro_Devanagari_Hindi({
  variable: "--font-tiro",
  subsets: ["devanagari", "latin"],
  weight: "400",
  display: "swap",
});

const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/** The CSS variables of every font, for the <html> element (globals.css maps them to the font families). */
export const FONT_VARIABLES = `${avenue.variable} ${notoDeva.variable} ${tiro.variable} ${mukta.variable}`;
