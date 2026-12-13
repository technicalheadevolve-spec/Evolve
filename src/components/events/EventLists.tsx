"use client";

import { useTranslations } from "next-intl";
import { splitEvents, type SiteEvent } from "@/lib/events";
import { useLiveEvents, useToday } from "@/lib/live-events";
import { EventCard } from "@/components/sections/EventCard";
import { SectionHeading } from "@/components/ui/SectionHeading";

type Props = {
  /** the events built into the site; the ones from the dashboard join them in the browser */
  events: SiteEvent[];
  /** YYYY-MM-DD */
  builtOn: string;
};

function useEvents({ events, builtOn }: Props) {
  const live = useLiveEvents().events;
  return splitEvents([...events, ...live], useToday(builtOn));
}

/** Everything, on the Events page. */
export function AllEvents(props: Props) {
  const t = useTranslations("Events");
  const common = useTranslations("Common");
  const { upcoming, past } = useEvents(props);
  return (
    <div className="space-y-16">
      <div>
        <SectionHeading title={t("upcoming")} align="start" />
        {upcoming.length ? (
          <div className="grid gap-5 md:grid-cols-2">
            {upcoming.map((e, i) => (
              <EventCard key={e.slug} event={e} first={i < 2} />
            ))}
          </div>
        ) : (
          <p className="text-ink/60">{common("empty")}</p>
        )}
      </div>
      {past.length > 0 && (
        <div>
          <SectionHeading title={t("past")} align="start" />
          <div className="grid gap-5 opacity-90 md:grid-cols-2">
            {past.map((e, i) => (
              <EventCard key={e.slug} event={e} first={upcoming.length === 0 && i < 2} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** The next four, on the home page. */
export function UpcomingEvents(props: Props) {
  const t = useTranslations("Home");
  const { upcoming } = useEvents(props);
  if (upcoming.length === 0) return <p className="text-center text-ink/60">{t("noUpcoming")}</p>;
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {upcoming.slice(0, 4).map((e) => (
        <EventCard key={e.slug} event={e} />
      ))}
    </div>
  );
}

/** One committee's events, coming ones first, on its page. Nothing when there are none. */
export function CommitteeEvents({ track, ...props }: Props & { track: string }) {
  const t = useTranslations("Tracks");
  const { upcoming, past } = useEvents(props);
  const events = [...upcoming, ...past].filter((e) => e.track === track);
  if (events.length === 0) return null;
  return (
    <div>
      <h2 className="mb-5 text-2xl font-bold">{t("events")}</h2>
      <div className="grid gap-4">
        {events.map((e) => (
          <EventCard key={e.slug} event={e} />
        ))}
      </div>
    </div>
  );
}
