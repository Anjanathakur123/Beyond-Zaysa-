import type { Metadata } from "next";
import { Noto_Sans_Devanagari, Roboto, Roboto_Slab } from "next/font/google";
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

export const metadata: Metadata = {
  title: "Beyond Zasya | माइथोलॉजी, हेरिटेज और कल्चर",
  description:
    "धर्म, कथा और तथ्य: व्रत-त्योहार, मंदिर, माइथोलॉजी और ट्रेंडिंग खबरें, शोध-आधारित।",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="hi"
      className={`${avenue.variable} ${roboto.variable} ${robotoSlab.variable} ${notoDeva.variable} antialiased`}
    >
      <body className="flex min-h-screen flex-col"><UtilityBar />
        <Header />
        {children}
        <Footer />
        <GoogleTranslateLoader />
      </body>
    </html>
  );
}
