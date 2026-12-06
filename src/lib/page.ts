import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";

export type LocaleParams = { params: Promise<{ locale: string }> };
export type SlugParams = { params: Promise<{ locale: string; slug: string }> };

/** Validates the locale and enables static rendering for next-intl. Call first in every page. */
export async function initLocale(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return locale;
}

/** generateStaticParams helper for [slug] routes: every slug in every locale. */
export function localizedSlugParams(slugs: string[]) {
  return routing.locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

/** Typed locale for generateMetadata (falls back to the default locale). */
export async function paramLocale(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
}
