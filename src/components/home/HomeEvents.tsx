import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getEntries, splitEvents } from "@/lib/content";
import { Button } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** The next events, or the latest ones when nothing is scheduled. */
export async function HomeEvents() {
  const locale = await getLocale();
  const t = await getTranslations("Home");
  const common = await getTranslations("Common");
  const types = await getTranslations("Events.types");
  const { upcoming, past } = splitEvents(getEntries("events", locale));
  const hasUpcoming = upcoming.length > 0;
  const shown = hasUpcoming
    ? upcoming.slice(0, 4)
    : [...past].sort((a, b) => b.meta.date.localeCompare(a.meta.date)).slice(0, 4);
  const month = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en", {
    month: "long",
    timeZone: "UTC",
  });

  return (
    <section className="py-section">
      <div className="container-page">
        <SectionHeading
          align="start"
          title={t(hasUpcoming ? "eventsTitle" : "recentTitle")}
          subtitle={t(hasUpcoming ? "eventsSubtitle" : "recentSubtitle")}
        />
        <ul className="border-t border-ink/20">
          {shown.map((event) => {
            const date = new Date(event.meta.date);
            return (
              <li
                key={event.slug}
                className="relative grid grid-cols-[4.5rem_1fr] gap-x-6 border-b border-ink/20 py-6 transition-colors hover:bg-surface sm:grid-cols-[7rem_1fr_auto] sm:items-center"
              >
                <p className="text-ink/80">
                  <span className="block font-display text-4xl leading-none font-bold text-gold-ink sm:text-5xl">
                    {date.getUTCDate()}
                  </span>
                  <span className="mt-1 block text-sm">{month.format(date)}</span>
                </p>
                <div>
                  <h3 className="text-xl font-bold">
                    <Link
                      href={`/events/${event.slug}`}
                      className="after:absolute after:inset-0 hover:text-gold-ink"
                    >
                      {event.meta.title}
                    </Link>
                  </h3>
                  <p className="mt-1 line-clamp-2 max-w-2xl text-ink/75">{event.meta.summary}</p>
                </div>
                <p className="text-sm text-ink/75 max-sm:col-start-2 max-sm:mt-2 sm:text-end">
                  <span className="block font-medium text-turquoise">{types(event.meta.type)}</span>
                  {event.meta.location}
                </p>
              </li>
            );
          })}
        </ul>
        <div className="mt-8">
          <Button href="/events" variant="outline">
            {common("viewAll")}
          </Button>
        </div>
      </div>
    </section>
  );
}
