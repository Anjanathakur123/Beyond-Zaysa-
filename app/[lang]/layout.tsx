import type { Metadata, Viewport } from "next";
import { getLang } from "@/lib/lang";
import { LANGS } from "@/lib/english-path";
import { SITE_COPY } from "@/lib/site-copy";
import "../globals.css";
import { UtilityBar } from "../_components/UtilityBar";
import { Header } from "../_components/Header";
import { Footer } from "../_components/Footer";
import { CookieConsent } from "../_components/CookieConsent";
import { CONSENT_EARLY_SCRIPT } from "../_components/consent-storage";
import { FONT_VARIABLES } from "../_components/fonts";

// viewport-fit=cover lets env(safe-area-inset-bottom) report the home-indicator height (the sticky listen bar uses it).
export const viewport: Viewport = {
  viewportFit: "cover",
};

/** Both languages are prerendered; any other first segment never reaches here (proxy.ts) or is a 404 (getLang). */
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = SITE_COPY[await getLang()];
  return {
    // Canonical and Open Graph URLs resolve against the production domain (with a trailing slash, see next.config.ts).
    metadataBase: new URL("https://beyondzasya.com"),
    title: meta.title,
    description: meta.description,
  };
}

/**
 * The root layout of every page, in both languages: app/[lang] is "hi" for the unprefixed Hindi URLs (proxy.ts
 * rewrites them to /hi/...) and "en" for /en/.... The site chrome gets the language from here.
 */
export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const lang = await getLang();
  return (
    <html
      lang={lang}
      className={`${FONT_VARIABLES} antialiased`}
      // CONSENT_EARLY_SCRIPT adds a class to <html> before hydration (returning visitors: cookie bar hidden).
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: CONSENT_EARLY_SCRIPT }} />
      </head>
      {/* Extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes to <body> before hydration. Only this element's own attributes are exempt. */}
      <body className="flex min-h-screen flex-col" suppressHydrationWarning>
        <UtilityBar lang={lang} />
        <Header lang={lang} />
        {children}
        <Footer lang={lang} />
        <CookieConsent gaId={process.env.GA_ID} lang={lang} />
      </body>
    </html>
  );
}
