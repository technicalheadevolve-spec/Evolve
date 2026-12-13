"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { accountsEnabled, getSupabase } from "@/lib/supabase";
import type { EventOption } from "@/lib/accounts";
import { useLiveEvents } from "@/lib/live-events";
import { memberHref, pointKinds, type MemberCard } from "@/lib/points";
import { useAuth } from "@/components/account/AuthProvider";
import { Notice } from "@/components/account/Field";
import {
  Avatar,
  PanelHeading,
  StatTiles,
  formatDay,
  useRoleLabel,
  type TrackOption,
} from "@/components/dashboard/shared";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { Loading } from "@/components/brand/Loading";

type Loaded = { id: string; card: MemberCard | null; failed: boolean };

/**
 * A person's page, opened from their name: role, committee, points, workshops and events. For
 * signed-in people only. The database decides what comes back and never sends the person's
 * email, student ID or tasks.
 */
export function MemberPage({
  builtEvents,
  tracks,
}: {
  builtEvents: EventOption[];
  tracks: TrackOption[];
}) {
  const t = useTranslations("Points");
  const ta = useTranslations("Account");
  const locale = useLocale();
  const router = useRouter();
  const roleLabel = useRoleLabel(tracks);
  const { ready, session } = useAuth();
  const id = useSearchParams().get("id") ?? "";
  const validId = /^[0-9a-f-]{36}$/.test(id);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const userId = session?.user.id;
  const live = useLiveEvents().events;
  const events = [...builtEvents, ...live].sort((a, b) => b.date.localeCompare(a.date));

  useEffect(() => {
    if (!accountsEnabled || !ready || !validId) return;
    if (!userId) {
      router.replace(`/account/signin?next=${encodeURIComponent(memberHref(id))}`);
      return;
    }
    let active = true;
    (async () => {
      const { data, error } = await getSupabase()!.rpc("member_card", { person: id });
      if (active) setLoaded({ id, card: data as MemberCard | null, failed: Boolean(error) });
    })();
    return () => {
      active = false;
    };
  }, [ready, userId, id, validId, router]);

  const current = loaded?.id === id ? loaded : null;
  const card = current?.card;

  if (!card) {
    let notice: React.ReactNode = <Loading label={ta("loading")} />;
    if (!accountsEnabled) notice = <Notice tone="info">{ta("notConfigured")}</Notice>;
    else if (current?.failed) notice = <Notice tone="error">{t("errors.unknown")}</Notice>;
    else if (current || !validId) notice = <Notice tone="info">{t("page.notFound")}</Notice>;
    return (
      <>
        <PageHeader title={ta("memberTitle")} />
        <section className="py-12">
          <div className="container-page">{notice}</div>
        </section>
      </>
    );
  }

  const name = card.full_name ?? t("page.noName");
  // an event that was removed from the site is left out; the points for it stay in the total
  const attended = events.filter((e) => card.attended.includes(e.slug));
  const workshops = events.filter(
    (e) =>
      e.type === "workshop" && (card.workshops.includes(e.slug) || card.attended.includes(e.slug)),
  );
  const committee = tracks.find((x) => x.slug === card.track)?.name;

  return (
    <>
      <PageHeader
        eyebrow={roleLabel(card)}
        title={name}
        subtitle={committee ?? (card.student ? t("page.noCommittee") : undefined)}
      >
        <Avatar name={name} className="size-20 text-2xl ring-4 ring-white/10" />
      </PageHeader>
      <section className="py-12">
        <div className="container-page space-y-12">
          {userId === card.id && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-surface p-4">
              <p className="text-sm text-ink/80">
                {t(card.hidden ? "page.mineHidden" : "page.mine")}
              </p>
              <Button href="/dashboard" variant="outline" className="py-2">
                {ta("goToDashboard")}
              </Button>
            </div>
          )}
          <StatTiles
            stats={[
              ...(card.student ? [{ label: t("total"), value: String(card.points) }] : []),
              { label: t("page.workshops"), value: String(workshops.length) },
              { label: t("page.attended"), value: String(attended.length) },
              {
                label: t("page.since"),
                value: String(new Date(card.joined).getFullYear()),
                plain: true,
              },
            ]}
          />
          <div className="grid gap-12 lg:grid-cols-2">
            <section aria-labelledby="workshops-title">
              <PanelHeading id="workshops-title" title={t("page.workshops")} />
              <EventList events={workshops} empty={t("page.noWorkshops")} locale={locale} />
            </section>
            <section aria-labelledby="events-title">
              <PanelHeading id="events-title" title={t("page.otherEvents")} />
              <EventList
                events={attended.filter((e) => e.type !== "workshop")}
                empty={t("page.noEvents")}
                locale={locale}
              />
            </section>
          </div>
          {card.points > 0 && (
            <section aria-labelledby="sources-title">
              <PanelHeading id="sources-title" title={t("page.sources")} />
              <dl className="max-w-xl divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-surface">
                {pointKinds
                  .filter((kind) => card.by_kind[kind])
                  .map((kind) => (
                    <div key={kind} className="flex items-center justify-between gap-4 px-5 py-3.5">
                      <dt>{t(`kinds.${kind}`)}</dt>
                      <dd className="font-display text-lg font-extrabold text-gold-ink">
                        {card.by_kind[kind]}
                      </dd>
                    </div>
                  ))}
              </dl>
            </section>
          )}
        </div>
      </section>
    </>
  );
}

function EventList({
  events,
  empty,
  locale,
}: {
  events: EventOption[];
  empty: string;
  locale: string;
}) {
  if (events.length === 0) return <p className="text-ink/70">{empty}</p>;
  return (
    <ul className="divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-surface">
      {events.map((e) => (
        <li key={e.slug} className="flex items-start gap-3 px-5 py-4">
          <Icon name="calendar" className="mt-0.5 size-5 shrink-0 text-gold-ink" />
          <div>
            <Link href={e.href} className="font-semibold underline-offset-4 hover:underline">
              {e.title}
            </Link>
            <p className="text-sm text-ink/70">{formatDay(e.date, locale)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
