import type { Metadata, Viewport } from "next";
import { El_Messiri, Readex_Pro } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing, isRtl } from "@/i18n/routing";
import { initLocale, paramLocale, type LocaleParams } from "@/lib/page";
import { site } from "@/lib/site";
import { themeScript } from "@/lib/theme";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

const messiri = El_Messiri({
  subsets: ["arabic", "latin"],
  variable: "--font-messiri",
  display: "swap",
});
const readex = Readex_Pro({
  subsets: ["arabic", "latin"],
  variable: "--font-readex",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f1e1" },
    { media: "(prefers-color-scheme: dark)", color: "#07111b" },
  ],
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = await paramLocale(params);
  const t = await getTranslations({ locale, namespace: "Meta" });
  return {
    metadataBase: new URL(site.url),
    title: { default: t("title"), template: `%s · ${site.name}` },
    description: t("description"),
    openGraph: {
      type: "website",
      siteName: site.fullName,
      title: t("title"),
      description: t("description"),
      images: ["/brand/logo-primary.png"],
      locale: locale === "ar" ? "ar_EG" : "en_US",
    },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const locale = await initLocale(params);

  return (
    <html
      lang={locale}
      dir={isRtl(locale) ? "rtl" : "ltr"}
      className={`${messiri.variable} ${readex.variable}`}
      // the theme script adds "dark" before React hydrates
      suppressHydrationWarning
    >
      <head>
        {/*
          Must be a plain inline script so it runs before first paint (next/script queues
          beforeInteractive until the runtime loads, which flashes the light theme).
          React logs a dev-only warning for script tags here; it is harmless.
        */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <NextIntlClientProvider>
          <Header />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
