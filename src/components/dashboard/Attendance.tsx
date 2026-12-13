"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import type { EventOption } from "@/lib/accounts";
import { pointsErrorKey, type RosterEntry } from "@/lib/points";
import { cairoToday, cn } from "@/lib/utils";
import { Field, Notice, SubmitButton, inputClass } from "@/components/account/Field";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import {
  Avatar,
  Empty,
  MemberLink,
  PanelHeading,
  formatDay,
  type Message,
  type TrackOption,
} from "./shared";
import { Loading } from "@/components/brand/Loading";

/**
 * Who said "I'm going" to an event and who really came. Confirming someone gives them points.
 * Only the head and co-heads of HR and the leaders of all committees confirm. The Events committee
 * sees everyone too, and other heads their own committee. The database enforces this (0011).
 */
export function Attendance({
  events,
  initialSlug,
  tracks,
  scope,
  selfId,
}: {
  /** newest first */
  events: EventOption[];
  initialSlug?: string;
  tracks: TrackOption[];
  scope: string | null;
  selfId: string;
}) {
  const t = useTranslations("Dashboard");
  const tp = useTranslations("Points");
  const locale = useLocale();
  // the latest event that has started is the one people are taking attendance for
  const [picked, setSlug] = useState(initialSlug);
  const slug = picked ?? (events.find((e) => e.date <= cairoToday()) ?? events.at(-1))?.slug ?? "";
  const [loaded, setLoaded] = useState<{ slug: string; people: RosterEntry[] | null } | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!slug) return;
    const { data, error } = await getSupabase()!.rpc("event_roster", { slug });
    setLoaded({ slug, people: error ? null : ((data ?? []) as RosterEntry[]) });
  }, [slug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const ready = loaded?.slug === slug;
  const people = ready ? loaded.people : null;
  const confirms = !scope || scope === "hr";
  const date = events.find((e) => e.slug === slug)?.date ?? "";
  const started = date <= cairoToday();
  // Once the day is over and attendance was taken, whoever said they're going and isn't confirmed
  // was absent. Nothing is recorded for that: confirming them later just removes the mark.
  const taken = date < cairoToday() && Boolean(people?.some((p) => p.attended));
  const absent = (p: RosterEntry) => taken && p.going && !p.attended;
  const canConfirm = confirms && started;

  async function toggle(p: RosterEntry) {
    setBusy(p.member_id);
    const { error } = await getSupabase()!.rpc("set_attendance", {
      slug,
      person: p.member_id,
      attended: !p.attended,
    });
    setMessage(error ? { tone: "error", text: tp(`errors.${pointsErrorKey(error)}`) } : null);
    await load();
    setBusy(null);
  }

  async function addPerson(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const student = String(new FormData(form).get("student") ?? "").trim();
    if (!student) return;
    setBusy("add");
    const { data, error } = await getSupabase()!.rpc("add_attendee", { slug, student });
    setMessage(
      error
        ? { tone: "error", text: tp(`errors.${pointsErrorKey(error)}`) }
        : { tone: "success", text: tp("attendance.added", { name: String(data) }) },
    );
    if (!error) form.reset();
    await load();
    setBusy(null);
  }

  return (
    <section aria-labelledby="attendance-title">
      <PanelHeading
        id="attendance-title"
        title={tp("attendance.title")}
        subtitle={
          confirms
            ? tp("attendance.text")
            : scope === "events"
              ? tp("attendance.textEvents")
              : tp("attendance.textCommittee", {
                  committee: tracks.find((x) => x.slug === scope)?.name ?? scope,
                })
        }
      />
      {events.length === 0 ? (
        <Empty icon="calendar">{t("attendanceNoEvents")}</Empty>
      ) : (
        <div className="space-y-6">
          <Field label={t("attendanceEvent")} className="max-w-xl">
            {({ id }) => (
              <select
                id={id}
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setMessage(null);
                }}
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
          {confirms && !started && <Notice tone="info">{tp("attendance.notYet")}</Notice>}
          {canConfirm && (
            <form onSubmit={addPerson} className="flex max-w-xl flex-wrap items-start gap-3">
              <Field
                label={tp("attendance.addLabel")}
                hint={tp("attendance.addHint")}
                className="min-w-56 flex-1"
              >
                {({ id, describedBy }) => (
                  <input
                    id={id}
                    name="student"
                    dir="ltr"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="8212345"
                    aria-describedby={describedBy}
                    className={inputClass}
                  />
                )}
              </Field>
              <SubmitButton busy={busy === "add"} fullWidth={false} className="mt-6.5">
                {tp("attendance.add")}
              </SubmitButton>
            </form>
          )}
          {message && <Notice tone={message.tone}>{message.text}</Notice>}
          {!ready ? (
            <Loading label={t("loading")} />
          ) : !people ? (
            <Notice tone="error">{t("loadFailed")}</Notice>
          ) : people.length === 0 ? (
            <Empty icon="users">{t("attendanceEmpty")}</Empty>
          ) : (
            <div>
              <p role="status" className="mb-3 font-semibold">
                {tp(taken ? "attendance.summaryAbsent" : "attendance.summary", {
                  going: people.filter((p) => p.going).length,
                  attended: people.filter((p) => p.attended).length,
                  absent: people.filter(absent).length,
                })}
              </p>
              <ul className="divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-surface">
                {people.map((p) => {
                  const name = p.full_name ?? p.email;
                  return (
                    <li
                      key={p.member_id}
                      className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4"
                    >
                      <Avatar name={name} className="size-10 text-sm" />
                      <div className="min-w-48 flex-1">
                        <p className="font-semibold">
                          <MemberLink id={p.member_id} name={name} />
                        </p>
                        <p className="text-sm break-all text-ink/70">
                          <bdi dir="ltr">{p.student_id ?? p.email}</bdi>
                        </p>
                      </div>
                      {absent(p) && <Badge tone="red">{tp("attendance.absent")}</Badge>}
                      {!p.going && <Badge tone="muted">{tp("attendance.walkIn")}</Badge>}
                      <Badge tone="muted">
                        {p.track
                          ? (tracks.find((x) => x.slug === p.track)?.name ?? p.track)
                          : t("noCommittee")}
                      </Badge>
                      {canConfirm && p.student_id && p.member_id !== selfId ? (
                        <button
                          type="button"
                          aria-pressed={p.attended}
                          aria-label={tp("attendance.cameFor", { name })}
                          disabled={busy === p.member_id}
                          onClick={() => toggle(p)}
                          className={cn(
                            "inline-flex min-w-28 pressable items-center justify-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-semibold disabled:opacity-70",
                            p.attended
                              ? "border-secondary bg-secondary text-primary"
                              : "border-ink/20 hover:border-secondary hover:bg-secondary/10",
                          )}
                        >
                          {p.attended && (
                            <Icon name="check" className="size-4 motion-safe:animate-pop" />
                          )}
                          {tp("attendance.came")}
                        </button>
                      ) : (
                        p.attended && <Badge tone="gold">{tp("attendance.came")}</Badge>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
