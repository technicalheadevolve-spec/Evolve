import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getTracks } from "@/lib/content";
import { initLocale, paramLocale, type LocaleParams } from "@/lib/page";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TracksGrid } from "@/components/sections/TracksGrid";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const t = await getTranslations({ locale: await paramLocale(params), namespace: "Tracks" });
  return { title: t("title") };
}

export default async function TracksPage({ params }: LocaleParams) {
  await initLocale(params);
  const t = await getTranslations("Tracks");
  const tracks = getTracks();

  return (
    <>
      <PageHeader title={t("title")} subtitle={t("subtitle", { count: tracks.length })} />
      <section className="py-20">
        <div className="container-page space-y-20">
          <div>
            <SectionHeading title={t("technical")} align="start" />
            <TracksGrid tracks={tracks.filter((tr) => tr.group === "technical")} />
          </div>
          <div>
            <SectionHeading title={t("nonTechnical")} align="start" />
            <TracksGrid tracks={tracks.filter((tr) => tr.group === "non-technical")} />
          </div>
        </div>
      </section>
    </>
  );
}
