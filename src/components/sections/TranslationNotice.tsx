import { getLocale, getTranslations } from "next-intl/server";

/** Shown on the Arabic site when an MDX entry has no <slug>.ar.mdx translation yet. */
export async function TranslationNotice({ translated }: { translated: boolean }) {
  const locale = await getLocale();
  if (locale === "en" || translated) return null;
  const t = await getTranslations("Common");
  return (
    <p className="mb-8 rounded-xl border border-secondary/40 bg-secondary/10 px-4 py-3 text-sm text-primary/80">
      {t("translationPending")}
    </p>
  );
}
