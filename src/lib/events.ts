/**
 * Events come from two places: files in content/events (built into the site) and the `events` table
 * that leaders fill from the dashboard (supabase/migrations/0011_events.sql). Both become a
 * SiteEvent, so the pages show them together.
 */
import type { CalendarEvent } from "@/lib/calendar";
import { site } from "@/lib/site";

export const eventTypes = [
  "workshop",
  "session",
  "ctf",
  "hackathon",
  "meetup",
  "competition",
  "trip",
  "other",
] as const;
export type EventType = (typeof eventTypes)[number];

/** An event as a card or page needs it, in one language. */
export type SiteEvent = {
  slug: string;
  /** the event's page, without the language */
  href: string;
  title: string;
  summary: string;
  type: EventType;
  location: string;
  /** YYYY-MM-DD */
  date: string;
  endDate?: string;
  /** HH:MM in Egypt */
  startTime?: string;
  endTime?: string;
  /** the committee's slug */
  track?: string;
  registrationUrl?: string;
  /** the poster or cover; the size is known for posters from the dashboard */
  image?: { src: string; width?: number; height?: number };
};

/** A row of the `events` table. */
export type EventRow = {
  slug: string;
  title_ar: string | null;
  title_en: string | null;
  details_ar: string | null;
  details_en: string | null;
  type: EventType;
  starts_on: string;
  ends_on: string | null;
  start_time: string | null;
  end_time: string | null;
  location: string;
  track: string | null;
  registration_url: string | null;
  /** the file's name in Storage: <uuid>-<width>x<height>.jpg */
  poster: string | null;
};
export const eventColumns =
  "slug,title_ar,title_en,details_ar,details_en,type,starts_on,ends_on,start_time,end_time,location,track,registration_url,poster";

/** Where a poster from the dashboard is, and its size. */
export function posterImage(name: string) {
  const [width, height] = name.slice(37, -4).split("x").map(Number);
  const src = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/event-posters/${name}`;
  return { src, width, height };
}

/** In the page's language, or the other one when it wasn't written. */
export function rowToEvent(row: EventRow, locale: string): SiteEvent {
  const [title, details] =
    locale === "ar"
      ? [row.title_ar ?? row.title_en, row.details_ar ?? row.details_en]
      : [row.title_en ?? row.title_ar, row.details_en ?? row.details_ar];
  return {
    slug: row.slug,
    href: `/events/view?id=${row.slug}`,
    title: title ?? "",
    summary: details ?? "",
    type: row.type,
    location: row.location,
    date: row.starts_on,
    endDate: row.ends_on ?? undefined,
    startTime: row.start_time ?? undefined,
    endTime: row.end_time ?? undefined,
    track: row.track ?? undefined,
    registrationUrl: row.registration_url ?? undefined,
    image: row.poster ? posterImage(row.poster) : undefined,
  };
}

export const lastDay = (e: Pick<SiteEvent, "date" | "endDate">) => e.endDate ?? e.date;

/** Coming events, the nearest first, and past ones, the latest first. */
export function splitEvents(events: SiteEvent[], today: string) {
  return {
    upcoming: events
      .filter((e) => lastDay(e) >= today)
      .sort((a, b) => a.date.localeCompare(b.date)),
    past: events.filter((e) => lastDay(e) < today).sort((a, b) => b.date.localeCompare(a.date)),
  };
}

/** The absolute address of an event's page, with the trailing slash the static site uses. */
function eventUrl(e: SiteEvent, locale: string) {
  const [path, query] = e.href.split("?");
  return `${site.url}/${locale}${path}/${query ? `?${query}` : ""}`;
}

export const toCalendarEvent = (e: SiteEvent, locale: string): CalendarEvent => ({
  slug: e.slug,
  title: e.title,
  summary: e.summary,
  location: e.location,
  date: e.date,
  endDate: e.endDate,
  startTime: e.startTime,
  endTime: e.endTime,
  url: eventUrl(e, locale),
});
