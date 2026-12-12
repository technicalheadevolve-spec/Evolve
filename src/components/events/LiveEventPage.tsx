"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useLiveEvents } from "@/lib/live-events";
import { site } from "@/lib/site";
import { Notice } from "@/components/account/Field";
import type { TrackOption } from "@/components/dashboard/shared";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { EventAside } from "./EventAside";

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
              <p role="status">{t("Dashboard.loading")}</p>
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
          <article dir="auto" className="text-lg leading-relaxed wrap-anywhere whitespace-pre-line">
            {event.summary || <p className="text-ink/60">{t("Events.noDetails")}</p>}
          </article>
          <EventAside event={event} trackName={tracks.find((x) => x.slug === event.track)?.name} />
        </div>
      </section>
    </>
  );
}
