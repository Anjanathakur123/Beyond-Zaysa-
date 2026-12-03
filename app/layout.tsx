import type { Metadata, Viewport } from "next";
import { Mukta, Noto_Sans_Devanagari, Roboto, Roboto_Slab, Tiro_Devanagari_Hindi } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { UtilityBar } from "./_components/UtilityBar";
import { Header } from "./_components/Header";
import { Footer } from "./_components/Footer";
import { GoogleTranslateLoader } from "./_components/GoogleTranslateLoader";

const avenue = localFont({
  src: "./fonts/Avenue.ttf",
  variable: "--font-avenue",
  display: "swap",
});

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

const robotoSlab = Roboto_Slab({
  variable: "--font-roboto-slab",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

// Avenue and Roboto have no Devanagari glyphs, so Noto Sans Devanagari is the fallback in both stacks.
const notoDeva = Noto_Sans_Devanagari({
  variable: "--font-noto-deva",
  subsets: ["devanagari", "latin"],
  display: "swap",
});

// Home page redesign: Tiro Devanagari Hindi for display headings, Mukta for text (both have Devanagari glyphs).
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

// viewport-fit=cover lets env(safe-area-inset-bottom) report the home-indicator height (the sticky listen bar uses it).
export const viewport: Viewport = {
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Beyond Zasya | माइथोलॉजी, हेरिटेज और कल्चर",
  description:
    "धर्म, कथा और तथ्य: व्रत-त्योहार, मंदिर, माइथोलॉजी और ट्रेंडिंग खबरें, शोध-आधारित।",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="hi"
      className={`${avenue.variable} ${roboto.variable} ${robotoSlab.variable} ${notoDeva.variable} ${tiro.variable} ${mukta.variable} antialiased`}
    >
      {/* Extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes to <body> before hydration. Only this element's own attributes are exempt. */}
      <body className="flex min-h-screen flex-col" suppressHydrationWarning><UtilityBar />
        <Header />
        {children}
        <Footer />
        <GoogleTranslateLoader />
      </body>
    </html>
  );
}
