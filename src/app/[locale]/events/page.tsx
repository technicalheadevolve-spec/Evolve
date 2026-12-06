import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getEntries, splitEvents } from "@/lib/content";
import { initLocale, paramLocale, type LocaleParams } from "@/lib/page";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { EventCard } from "@/components/sections/EventCard";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const t = await getTranslations({ locale: await paramLocale(params), namespace: "Events" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function EventsPage({ params }: LocaleParams) {
  const locale = await initLocale(params);
  const t = await getTranslations("Events");
  const common = await getTranslations("Common");
  const { upcoming, past } = splitEvents(getEntries("events", locale));

  return (
    <>
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <section className="py-16">
        <div className="container-page space-y-16">
          <div>
            <SectionHeading title={t("upcoming")} align="start" />
            {upcoming.length ? (
              <div className="grid gap-5 md:grid-cols-2">
                {upcoming.map((e) => (
                  <EventCard key={e.slug} event={e} />
                ))}
              </div>
            ) : (
              <p className="text-primary/60">{common("empty")}</p>
            )}
          </div>
          {past.length > 0 && (
            <div>
              <SectionHeading title={t("past")} align="start" />
              <div className="grid gap-5 opacity-90 md:grid-cols-2">
                {past.map((e) => (
                  <EventCard key={e.slug} event={e} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
