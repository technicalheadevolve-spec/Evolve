import { getTranslations } from "next-intl/server";
import { getEntries, getTracks, splitEvents } from "@/lib/content";
import { initLocale, type LocaleParams } from "@/lib/page";
import { Hero } from "@/components/sections/Hero";
import { StatsBar } from "@/components/sections/StatsBar";
import { Pillars } from "@/components/sections/Pillars";
import { TracksGrid } from "@/components/sections/TracksGrid";
import { EventCard } from "@/components/sections/EventCard";
import { CallToAction } from "@/components/sections/CallToAction";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";

export default async function HomePage({ params }: LocaleParams) {
  const locale = await initLocale(params);
  const t = await getTranslations("Home");
  const common = await getTranslations("Common");
  const { upcoming } = splitEvents(getEntries("events", locale));

  return (
    <>
      <Hero />
      <StatsBar />
      <Pillars />

      <section className="bg-white py-20">
        <div className="container-page">
          <SectionHeading title={t("tracksTitle")} subtitle={t("tracksSubtitle")} />
          <TracksGrid tracks={getTracks()} />
        </div>
      </section>

      <section className="py-20">
        <div className="container-page">
          <SectionHeading title={t("eventsTitle")} subtitle={t("eventsSubtitle")} />
          {upcoming.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2">
              {upcoming.slice(0, 4).map((event) => (
                <EventCard key={event.slug} event={event} />
              ))}
            </div>
          ) : (
            <p className="text-center text-primary/60">{t("noUpcoming")}</p>
          )}
          <div className="mt-10 text-center">
            <Button href="/events" variant="outline">
              {common("viewAll")}
            </Button>
          </div>
        </div>
      </section>

      <CallToAction />
    </>
  );
}
