import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getEntries, toSiteEvent } from "@/lib/content";
import { initLocale, paramLocale, type LocaleParams } from "@/lib/page";
import { cairoToday } from "@/lib/utils";
import { AllEvents } from "@/components/events/EventLists";
import { PageHeader } from "@/components/ui/PageHeader";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const t = await getTranslations({ locale: await paramLocale(params), namespace: "Events" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function EventsPage({ params }: LocaleParams) {
  const locale = await initLocale(params);
  const t = await getTranslations("Events");

  return (
    <>
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <section className="py-16">
        <div className="container-page">
          <AllEvents
            events={getEntries("events", locale).map(toSiteEvent)}
            builtOn={cairoToday()}
          />
        </div>
      </section>
    </>
  );
}
