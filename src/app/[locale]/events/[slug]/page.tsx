import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getEntry, getSlugs, getTrack, pick, toCalendarEvent } from "@/lib/content";
import { googleCalendarUrl } from "@/lib/calendar";
import { initLocale, localizedSlugParams, type SlugParams } from "@/lib/page";
import { formatDate, formatTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/PageHeader";
import { Mdx } from "@/components/ui/Mdx";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Attend } from "@/components/events/Attend";
import { TranslationNotice } from "@/components/sections/TranslationNotice";
import { Gallery } from "@/components/sections/Gallery";
import { Videos } from "@/components/sections/Videos";

export const dynamicParams = false;

export function generateStaticParams() {
  return localizedSlugParams(getSlugs("events"));
}

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const { locale, slug } = await params;
  const e = getEntry("events", slug, locale);
  if (!e) return {};
  return {
    title: e.meta.title,
    description: e.meta.summary,
    // shared links (WhatsApp, Facebook) show the event cover
    ...(e.meta.cover && { openGraph: { images: [e.meta.cover] } }),
  };
}

export default async function EventPage({ params }: SlugParams) {
  const locale = await initLocale(params);
  const event = getEntry("events", (await params).slug, locale);
  if (!event) notFound();
  const t = await getTranslations();
  const track = event.meta.track ? getTrack(event.meta.track) : undefined;

  return (
    <>
      <PageHeader
        eyebrow={t(`Events.types.${event.meta.type}`)}
        title={event.meta.title}
        subtitle={event.meta.summary}
      />
      <section className="py-16">
        <div className="container-page grid gap-10 lg:grid-cols-[2fr_1fr]">
          <article>
            <TranslationNotice translated={event.translated} />
            <Mdx source={event.body} />
            <Videos videos={event.meta.videos} />
            <Gallery images={event.meta.gallery} title={t("Gallery.title")} />
          </article>
          <aside className="h-fit space-y-4 rounded-2xl bg-surface p-6 shadow-sm">
            <p className="flex items-center gap-3">
              <Icon name="calendar" className="size-5 text-gold-ink" />
              {formatDate(event.meta.date, locale)}
              {event.meta.endDate && ` – ${formatDate(event.meta.endDate, locale)}`}
            </p>
            {event.meta.startTime && (
              <p className="flex items-center gap-3">
                <Icon name="clock" className="size-5 text-gold-ink" />
                {formatTime(event.meta.startTime, locale)}
                {event.meta.endTime && ` – ${formatTime(event.meta.endTime, locale)}`}
              </p>
            )}
            <p className="flex items-center gap-3">
              <Icon name="pin" className="size-5 text-gold-ink" />
              {event.meta.location}
            </p>
            {track && <Badge tone="navy">{pick(track.name, locale)}</Badge>}
            <Attend
              slug={event.slug}
              lastDay={event.meta.endDate ?? event.meta.date}
              googleUrl={googleCalendarUrl(toCalendarEvent(event, locale))}
              icsPath={`/${locale}/events/${event.slug}/calendar.ics`}
            />
            {event.meta.registrationUrl && (
              <Button href={event.meta.registrationUrl} className="w-full">
                {t("Common.register")}
                <Icon name="external" className="size-4" />
              </Button>
            )}
            <Button href="/events" variant="outline" className="w-full">
              {t("Common.back")}
            </Button>
          </aside>
        </div>
      </section>
    </>
  );
}
