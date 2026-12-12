import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getCommitteeLeaders, getEntries, getTrack, getTracks, pick } from "@/lib/content";
import { Link } from "@/i18n/navigation";
import { memberHref } from "@/lib/points";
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

  const leaders = getCommitteeLeaders(track.slug);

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
                    className="flex items-center gap-3 rounded-xl bg-surface p-4 shadow-sm"
                  >
                    <Icon name={track.icon} className="size-5 shrink-0 text-gold-ink" />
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
          <aside className="h-fit space-y-6 rounded-2xl bg-surface p-6 shadow-sm">
            <div>
              <h2 className="mb-4 text-sm font-bold tracking-widest text-ink/60 uppercase">
                {t("leaders")}
              </h2>
              {leaders.length === 0 ? (
                <p className="text-sm text-ink/60">{t("leadersSoon")}</p>
              ) : (
                <ul className="space-y-4">
                  {leaders.map((m) => (
                    <li key={m.name} className="flex items-center gap-3">
                      {m.photo ? (
                        <Image
                          src={m.photo}
                          alt=""
                          width={320}
                          height={320}
                          sizes="56px"
                          className="size-14 shrink-0 rounded-full object-cover ring-2 ring-secondary"
                        />
                      ) : (
                        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-band text-secondary">
                          <Icon name="users" className="size-6" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="font-bold">
                          {m.account ? (
                            <Link
                              href={memberHref(m.account)}
                              className="underline-offset-4 hover:underline"
                            >
                              <bdi>{m.name}</bdi>
                            </Link>
                          ) : (
                            <bdi>{m.name}</bdi>
                          )}
                        </p>
                        <p className="text-sm font-semibold text-gold-ink">
                          {pick(m.role, locale)}
                        </p>
                        {(m.linkedin || m.github) && (
                          <p className="mt-1 flex gap-3 text-sm text-ink/60">
                            {m.linkedin && (
                              <a
                                href={m.linkedin}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${m.name} on LinkedIn`}
                                className="underline-offset-4 hover:text-ink hover:underline"
                              >
                                LinkedIn
                              </a>
                            )}
                            {m.github && (
                              <a
                                href={m.github}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${m.name} on GitHub`}
                                className="underline-offset-4 hover:text-ink hover:underline"
                              >
                                GitHub
                              </a>
                            )}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {track.tools.length > 0 && (
              <div>
                <h2 className="mb-3 text-sm font-bold tracking-widest text-ink/60 uppercase">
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
