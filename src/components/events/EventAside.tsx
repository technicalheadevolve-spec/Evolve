import { useLocale, useTranslations } from "next-intl";
import { lastDay, toCalendarEvent, type SiteEvent } from "@/lib/events";
import { formatDate, formatTime } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Attend } from "./Attend";

/** When, where, "I'm going" and the calendar links, beside an event's text. */
export function EventAside({
  event,
  trackName,
  icsPath,
}: {
  event: SiteEvent;
  trackName?: string;
  /** path of the ready .ics file, for events built into the site */
  icsPath?: string;
}) {
  const t = useTranslations("Common");
  const locale = useLocale();
  return (
    <aside className="h-fit space-y-4 rounded-2xl bg-surface p-6 shadow-sm">
      <p className="flex items-center gap-3">
        <Icon name="calendar" className="size-5 shrink-0 text-gold-ink" />
        {formatDate(event.date, locale)}
        {event.endDate && ` – ${formatDate(event.endDate, locale)}`}
      </p>
      {event.startTime && (
        <p className="flex items-center gap-3">
          <Icon name="clock" className="size-5 shrink-0 text-gold-ink" />
          {formatTime(event.startTime, locale)}
          {event.endTime && ` – ${formatTime(event.endTime, locale)}`}
        </p>
      )}
      <p className="flex items-center gap-3">
        <Icon name="pin" className="size-5 shrink-0 text-gold-ink" />
        <span className="min-w-0 wrap-anywhere">{event.location}</span>
      </p>
      {trackName && <Badge tone="navy">{trackName}</Badge>}
      <Attend
        slug={event.slug}
        href={event.href}
        lastDay={lastDay(event)}
        calendar={toCalendarEvent(event, locale)}
        icsPath={icsPath}
      />
      {event.registrationUrl && (
        <Button href={event.registrationUrl} className="w-full">
          {t("register")}
          <Icon name="external" className="size-4" />
        </Button>
      )}
      <Button href="/events" variant="outline" className="w-full">
        {t("back")}
      </Button>
    </aside>
  );
}
