"use client";

import { useEffect } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useLiveEvents } from "@/lib/live-events";
import { site } from "@/lib/site";
import { Notice } from "@/components/account/Field";
import type { TrackOption } from "@/components/dashboard/shared";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { EventAside } from "./EventAside";
import { Loading } from "@/components/brand/Loading";

/** As wide as the column allows, but never blurry and at most 700 px tall. */
const posterWidth = ({ width = 1, height = 1 }) => Math.min(width, (700 * width) / height);

/** The page of an event added from the dashboard: /events/view?id=<slug>. */
export function LiveEventPage({ tracks }: { tracks: TrackOption[] }) {
  const t = useTranslations();
  const id = useSearchParams().get("id");
  const { events, status } = useLiveEvents();
  const event = events.find((e) => e.slug === id);

  useEffect(() => {
    if (!event) return;
    // after Next.js has put the page's own title in place
    const timer = setTimeout(() => {
      document.title = `${event.title} · ${site.name}`;
    }, 300);
    return () => clearTimeout(timer);
  }, [event]);

  if (!event) {
    return (
      <>
        <PageHeader title={t("Events.title")} />
        <section className="py-16">
          <div className="container-page space-y-6">
            {status === "loading" ? (
              <Loading label={t("Dashboard.loading")} />
            ) : (
              <>
                <Notice tone={status === "failed" ? "error" : "info"}>
                  {t(status === "failed" ? "Dashboard.loadFailed" : "Events.notFound")}
                </Notice>
                <Button href="/events" variant="outline">
                  {t("Events.all")}
                </Button>
              </>
            )}
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow={t(`Events.types.${event.type}`)} title={event.title} />
      <section className="py-16">
        <div className="container-page grid gap-10 lg:grid-cols-[2fr_1fr]">
          <article className="min-w-0 space-y-8">
            {event.image && (
              <a
                href={event.image.src}
                aria-label={t("Events.openPoster", { title: event.title })}
                className="block w-fit max-w-full overflow-hidden rounded-2xl shadow-sm"
              >
                <Image
                  src={event.image.src}
                  alt=""
                  width={event.image.width}
                  height={event.image.height}
                  sizes="(min-width: 1024px) 40rem, 90vw"
                  priority
                  style={{ width: posterWidth(event.image) }}
                  className="h-auto max-w-full"
                />
              </a>
            )}
            <div dir="auto" className="text-lg leading-relaxed wrap-anywhere whitespace-pre-line">
              {event.summary || <p className="text-ink/60">{t("Events.noDetails")}</p>}
            </div>
          </article>
          <EventAside event={event} trackName={tracks.find((x) => x.slug === event.track)?.name} />
        </div>
      </section>
    </>
  );
}
