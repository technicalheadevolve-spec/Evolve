import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { getTracks, pick } from "@/lib/content";
import { initLocale, paramLocale, type LocaleParams } from "@/lib/page";
import { LiveEventPage } from "@/components/events/LiveEventPage";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const t = await getTranslations({ locale: await paramLocale(params), namespace: "Events" });
  return { title: t("title"), description: t("subtitle") };
}

/** One static page for every event from the dashboard: which one comes from ?id= in the browser. */
export default async function Page({ params }: LocaleParams) {
  const locale = await initLocale(params);
  const tracks = getTracks().map((tr) => ({ slug: tr.slug, name: pick(tr.name, locale) }));
  return (
    <Suspense>
      <LiveEventPage tracks={tracks} />
    </Suspense>
  );
}
