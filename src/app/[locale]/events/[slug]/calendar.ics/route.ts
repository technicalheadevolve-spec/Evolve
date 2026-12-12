import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getEntry, getSlugs, toSiteEvent } from "@/lib/content";
import { toIcs } from "@/lib/calendar";
import { toCalendarEvent } from "@/lib/events";
import { localizedSlugParams, paramLocale, type SlugParams } from "@/lib/page";

// Written as a plain file at build time: /en/events/<slug>/calendar.ics
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return localizedSlugParams(getSlugs("events"));
}

export async function GET(_request: Request, { params }: SlugParams) {
  const locale = await paramLocale(params);
  const event = getEntry("events", (await params).slug, locale);
  if (!event) notFound();
  const t = await getTranslations({ locale, namespace: "Events" });
  const body = toIcs(
    toCalendarEvent(toSiteEvent(event), locale),
    t("attend.reminder", { title: event.meta.title }),
  );
  return new Response(body, { headers: { "Content-Type": "text/calendar; charset=utf-8" } });
}
