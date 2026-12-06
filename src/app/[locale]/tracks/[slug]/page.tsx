import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getEntries, getTrack, getTracks, pick } from "@/lib/content";
import { initLocale, localizedSlugParams, type SlugParams } from "@/lib/page";
import { site } from "@/lib/site";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { EventCard } from "@/components/sections/EventCard";

export const dynamicParams = false;

export function generateStaticParams() {
  return localizedSlugParams(getTracks().map((t) => t.slug));
}

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const { locale, slug } = await params;
  const track = getTrack(slug);
  return track ? { title: pick(track.name, locale), description: pick(track.summary, locale) } : {};
}

export default async function TrackPage({ params }: SlugParams) {
  const locale = await initLocale(params);
  const track = getTrack((await params).slug);
  if (!track) notFound();
  const t = await getTranslations("Tracks");
  const events = getEntries("events", locale).filter((e) => e.meta.track === track.slug);

  return (
    <>
      <PageHeader
        eyebrow={track.code}
        title={pick(track.name, locale)}
        subtitle={pick(track.summary, locale)}
      />
      <section className="py-16">
        <div className="container-page grid gap-10 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-12">
            <div>
              <h2 className="mb-5 text-2xl font-bold">{t("topics")}</h2>
              <ul className="grid gap-4 sm:grid-cols-2">
                {track.topics.map((topic) => (
                  <li
                    key={topic.en}
                    className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-sm"
                  >
                    <Icon name={track.icon} className="size-5 shrink-0 text-secondary" />
                    {pick(topic, locale)}
                  </li>
                ))}
              </ul>
            </div>
            {events.length > 0 && (
              <div>
                <h2 className="mb-5 text-2xl font-bold">{t("events")}</h2>
                <div className="grid gap-4">
                  {events.map((e) => (
                    <EventCard key={e.slug} event={e} />
                  ))}
                </div>
              </div>
            )}
          </div>
          <aside className="h-fit space-y-6 rounded-2xl bg-white p-6 shadow-sm">
            {track.tools.length > 0 && (
              <div>
                <h2 className="mb-3 text-sm font-bold tracking-widest text-primary/60 uppercase">
                  {t("tools")}
                </h2>
                <div className="flex flex-wrap gap-2" dir="ltr">
                  {track.tools.map((tool) => (
                    <Badge key={tool} tone="gold">
                      {tool}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            <Button href={site.links.joinForm} className="w-full">
              {t("join")}
            </Button>
          </aside>
        </div>
      </section>
    </>
  );
}
