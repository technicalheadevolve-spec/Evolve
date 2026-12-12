/** What a calendar entry needs, from an event's front matter. */
export type CalendarEvent = {
  slug: string;
  title: string;
  summary: string;
  location: string;
  /** YYYY-MM-DD */
  date: string;
  endDate?: string;
  /** HH:MM in Egypt; without it the event is all day */
  startTime?: string;
  endTime?: string;
  /** the event's page */
  url: string;
};

const TIME_ZONE = "Africa/Cairo";
const compact = (iso: string) => iso.replace(/[-:]/g, "");

/** The day after, because calendars treat the end of an all-day event as not included. */
function nextDay(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** "2027-03-10" + "18:00" in Egypt, as a UTC stamp. Follows Egypt's summer time. */
export function cairoToUtc(date: string, time: string, addHours = 0) {
  const guess = new Date(`${date}T${time}:00Z`);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
      .formatToParts(guess)
      .map((p) => [p.type, p.value]),
  );
  const local = Date.parse(
    `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:00Z`,
  );
  const utc = new Date(guess.getTime() - (local - guess.getTime()) + addHours * 3_600_000);
  return compact(utc.toISOString().slice(0, 19)) + "Z";
}

/** Start and end as calendars write them: UTC times, or plain dates for an all-day event. */
export function calendarSpan(e: CalendarEvent) {
  const lastDay = e.endDate ?? e.date;
  if (!e.startTime) {
    return { allDay: true, start: compact(e.date), end: compact(nextDay(lastDay)) };
  }
  return {
    allDay: false,
    start: cairoToUtc(e.date, e.startTime),
    // without an end time, assume two hours
    end: e.endTime ? cairoToUtc(lastDay, e.endTime) : cairoToUtc(e.date, e.startTime, 2),
  };
}

export function googleCalendarUrl(e: CalendarEvent) {
  const { start, end } = calendarSpan(e);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${start}/${end}`,
    details: `${e.summary}\n\n${e.url}`,
    location: e.location,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

const escapeText = (text: string) =>
  text.replace(/[\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");

/** Lines longer than 75 bytes must continue on the next line after a space (RFC 5545). */
function fold(line: string) {
  const out: string[] = [];
  let current = "";
  let size = 0;
  const encoder = new TextEncoder();
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 73) {
      out.push(current);
      current = "";
      size = 0;
    }
    current += char;
    size += bytes;
  }
  return [...out, current].join("\r\n ");
}

/** An .ics file for Apple Calendar, Outlook and phones, with a reminder one day before. */
export function toIcs(e: CalendarEvent, reminder: string) {
  const { allDay, start, end } = calendarSpan(e);
  const type = allDay ? ";VALUE=DATE" : "";
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//EVOLVE//Events//EN",
      "BEGIN:VEVENT",
      // the same id in both languages, so adding it twice updates the entry
      `UID:${e.slug}@evolve-hue`,
      `DTSTAMP:${compact(new Date().toISOString().slice(0, 19))}Z`,
      `DTSTART${type}:${start}`,
      `DTEND${type}:${end}`,
      `SUMMARY:${escapeText(e.title)}`,
      `DESCRIPTION:${escapeText(`${e.summary}\n\n${e.url}`)}`,
      `LOCATION:${escapeText(e.location)}`,
      `URL:${e.url}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(reminder)}`,
      "TRIGGER:-P1D",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
}
