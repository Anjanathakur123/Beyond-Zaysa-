import type { Metadata, Viewport } from "next";
import { Mukta, Noto_Sans_Devanagari, Tiro_Devanagari_Hindi } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { UtilityBar } from "./_components/UtilityBar";
import { Header } from "./_components/Header";
import { Footer } from "./_components/Footer";
import { GoogleTranslateLoader } from "./_components/GoogleTranslateLoader";
import { CookieConsent } from "./_components/CookieConsent";
import { CONSENT_EARLY_SCRIPT } from "./_components/consent-storage";

const avenue = localFont({
  src: "./fonts/Avenue.ttf",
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

// viewport-fit=cover lets env(safe-area-inset-bottom) report the home-indicator height (the sticky listen bar uses it).
export const viewport: Viewport = {
  viewportFit: "cover",
};

export const metadata: Metadata = {
  // Canonical and Open Graph URLs resolve against the production domain (with a trailing slash, see next.config.ts).
  metadataBase: new URL("https://beyondzasya.com"),
  title: "Beyond Zasya | माइथोलॉजी, हेरिटेज और कल्चर",
  description:
    "धर्म, कथा और तथ्य: व्रत-त्योहार, मंदिर, माइथोलॉजी और ट्रेंडिंग खबरें, शोध-आधारित।",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="hi"
      className={`${avenue.variable} ${notoDeva.variable} ${tiro.variable} ${mukta.variable} antialiased`}
      // CONSENT_EARLY_SCRIPT adds a class to <html> before hydration (returning visitors: cookie bar hidden).
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: CONSENT_EARLY_SCRIPT }} />
      </head>
      {/* Extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes to <body> before hydration. Only this element's own attributes are exempt. */}
      <body className="flex min-h-screen flex-col" suppressHydrationWarning>
        <UtilityBar />
        <Header />
        {children}
        <Footer />
        <GoogleTranslateLoader />
        <CookieConsent gaId={process.env.GA_ID} />
      </body>
    </html>
  );
}
