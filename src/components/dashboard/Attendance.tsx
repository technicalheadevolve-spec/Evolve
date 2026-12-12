"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import type { Attendee, EventOption } from "@/lib/accounts";
import { Field, Notice, inputClass } from "@/components/account/Field";
import { Badge } from "@/components/ui/Badge";
import { Avatar, Empty, PanelHeading, formatDay, type TrackOption } from "./shared";

/**
 * Who said "I'm going" to an event. The database decides who a leader sees: everyone for leaders
 * of all committees and the Events committee, their own committee for the other heads.
 */
export function Attendance({
  events,
  tracks,
  scope,
}: {
  events: EventOption[];
  tracks: TrackOption[];
  scope: string | null;
}) {
  const t = useTranslations("Dashboard");
  const locale = useLocale();
  const [slug, setSlug] = useState(events[0]?.slug ?? "");
  const [loaded, setLoaded] = useState<{ slug: string; people: Attendee[] | null } | null>(null);

  const load = useCallback(async () => {
    if (!slug) return;
    const { data, error } = await getSupabase()!.rpc("event_attendees", { slug });
    setLoaded({ slug, people: error ? null : ((data ?? []) as Attendee[]) });
  }, [slug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const ready = loaded?.slug === slug;
  const people = ready ? loaded.people : null;
  const limited = scope && scope !== "events" ? tracks.find((x) => x.slug === scope)?.name : null;

  return (
    <section aria-labelledby="attendance-title">
      <PanelHeading
        id="attendance-title"
        title={t("attendanceTitle")}
        subtitle={limited ? t("attendanceCommittee", { committee: limited }) : t("attendanceText")}
      />
      {events.length === 0 ? (
        <Empty icon="calendar">{t("attendanceNoEvents")}</Empty>
      ) : (
        <>
          <Field label={t("attendanceEvent")} className="mb-6 max-w-xl">
            {({ id }) => (
              <select
                id={id}
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className={inputClass}
              >
                {events.map((e) => (
                  <option key={e.slug} value={e.slug}>
                    {`${e.title} (${formatDay(e.date, locale)})`}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {!ready ? (
            <p role="status">{t("loading")}</p>
          ) : !people ? (
            <Notice tone="error">{t("loadFailed")}</Notice>
          ) : people.length === 0 ? (
            <Empty icon="users">{t("attendanceEmpty")}</Empty>
          ) : (
            <>
              <p role="status" className="mb-3 font-semibold">
                {t("attendanceCount", { count: people.length })}
              </p>
              <ul className="divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-surface">
                {people.map((p) => (
                  <li key={p.email} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
                    <Avatar name={p.full_name ?? p.email} className="size-10 text-sm" />
                    <div className="min-w-48 flex-1">
                      <p className="font-semibold">
                        <bdi>{p.full_name ?? p.email}</bdi>
                      </p>
                      <p dir="ltr" className="text-start text-sm break-all text-ink/70">
                        {p.student_id ?? p.email}
                      </p>
                    </div>
                    <Badge tone="muted">
                      {p.track
                        ? (tracks.find((x) => x.slug === p.track)?.name ?? p.track)
                        : t("noCommittee")}
                    </Badge>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}
