import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getEntry, getSlugs, getTrack, pick, toSiteEvent } from "@/lib/content";
import { initLocale, localizedSlugParams, type SlugParams } from "@/lib/page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Mdx } from "@/components/ui/Mdx";
import { EventAside } from "@/components/events/EventAside";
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
          <EventAside
            event={toSiteEvent(event)}
            trackName={track && pick(track.name, locale)}
            icsPath={`/${locale}/events/${event.slug}/calendar.ics`}
          />
        </div>
      </section>
    </>
  );
}
