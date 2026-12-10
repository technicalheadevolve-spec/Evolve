"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import type { Profile, Submission, Task } from "@/lib/accounts";
import { Field, Notice, inputClass } from "@/components/account/Field";
import { Icon } from "@/components/ui/Icon";
import {
  Avatar,
  Empty,
  PanelHeading,
  ProgressBar,
  StatTiles,
  StatusBadge,
  formatDay,
  type TrackOption,
} from "./shared";

type Row = {
  profile: Profile;
  tasks: Task[];
  done: number;
  last: string | null;
  subs: Map<string, Submission>;
};

/** The tasks a member has: the ones for everyone plus the ones for their committee. */
const tasksFor = (tasks: Task[], track: string | null) =>
  tasks.filter((x) => !x.track || x.track === track);

/**
 * Members with their progress in the selected workshop. The database only returns the members a
 * leader may see, so a committee head gets their own committee only.
 */
export function LeaderMembers({
  workshop,
  tracks,
  scope,
}: {
  workshop: string;
  tracks: TrackOption[];
  scope: string | null;
}) {
  const t = useTranslations("Dashboard");
  const locale = useLocale();
  const [data, setData] = useState<{
    profiles: Profile[];
    tasks: Task[];
    subs: Submission[];
  } | null>(null);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [track, setTrack] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabase()!;
    const [p, tk] = await Promise.all([
      supabase.from("profiles").select("*").eq("role", "member").order("full_name"),
      supabase.from("tasks").select("*").eq("event_slug", workshop).order("created_at"),
    ]);
    if (p.error || tk.error) {
      setError(true);
      return;
    }
    const tasks = (tk.data ?? []) as Task[];
    const s = tasks.length
      ? await supabase
          .from("submissions")
          .select("*")
          .in(
            "task_id",
            tasks.map((x) => x.id),
          )
      : { data: [], error: null };
    if (s.error) {
      setError(true);
      return;
    }
    setError(false);
    setData({ profiles: (p.data ?? []) as Profile[], tasks, subs: (s.data ?? []) as Submission[] });
  }, [workshop]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const rows = useMemo<Row[]>(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.profiles
      .filter((p) => !track || p.track === track)
      .filter(
        (p) =>
          !q ||
          p.full_name.toLowerCase().includes(q) ||
          p.email.includes(q) ||
          (p.student_id ?? "").includes(q),
      )
      .map((profile) => {
        const tasks = tasksFor(data.tasks, profile.track);
        const ids = new Set(tasks.map((x) => x.id));
        const mine = data.subs.filter((s) => s.member_id === profile.id && ids.has(s.task_id));
        const last = mine.reduce<string | null>(
          (acc, s) => (!acc || s.updated_at > acc ? s.updated_at : acc),
          null,
        );
        return {
          profile,
          tasks,
          done: mine.filter((s) => s.status === "done").length,
          last,
          subs: new Map(mine.map((s) => [s.task_id, s])),
        };
      });
  }, [data, query, track]);

  if (error) return <Notice tone="error">{t("loadFailed")}</Notice>;
  if (!data) return <p role="status">{t("loading")}</p>;

  const trackName = (slug: string | null) => tracks.find((x) => x.slug === slug)?.name ?? "—";
  const withTasks = rows.filter((r) => r.tasks.length > 0);
  const average = withTasks.length
    ? Math.round(
        (withTasks.reduce((sum, r) => sum + r.done / r.tasks.length, 0) / withTasks.length) * 100,
      )
    : 0;

  return (
    <div className="space-y-8">
      <StatTiles
        stats={[
          { label: t("statMembers"), value: String(rows.length) },
          { label: t("statTasks"), value: String(data.tasks.length) },
          { label: t("statAverage"), value: `${average}%` },
          {
            label: t("statFinished"),
            value: String(withTasks.filter((r) => r.done === r.tasks.length).length),
          },
        ]}
      />
      <section aria-labelledby="members-title" className="space-y-5">
        <PanelHeading id="members-title" title={t("membersTitle")} subtitle={t("membersText")} />
        <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-ink/10 bg-surface p-5 shadow-sm">
          <Field label={t("search")} className="min-w-56 flex-1">
            {({ id }) => (
              <input
                id={id}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className={inputClass}
              />
            )}
          </Field>
          {!scope && (
            <Field label={t("filterTrack")} className="min-w-56">
              {({ id }) => (
                <select
                  id={id}
                  value={track}
                  onChange={(e) => setTrack(e.target.value)}
                  className={inputClass}
                >
                  <option value="">{t("allTracks")}</option>
                  {tracks.map((tr) => (
                    <option key={tr.slug} value={tr.slug}>
                      {tr.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          )}
        </div>

        <p role="status" className="text-sm text-ink/60">
          {t("membersCount", { shown: rows.length, total: data.profiles.length })}
        </p>

        {rows.length === 0 ? (
          <Empty icon="users">{t("noMembers")}</Empty>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-surface shadow-sm">
            <table className="w-full min-w-[40rem] text-start text-sm">
              <caption className="sr-only">{t("membersTitle")}</caption>
              <thead className="bg-band text-xs tracking-wider text-white/80 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 text-start">
                    {t("colName")}
                  </th>
                  <th scope="col" className="px-4 py-3 text-start">
                    {t("studentId")}
                  </th>
                  <th scope="col" className="px-4 py-3 text-start">
                    {t("colTrack")}
                  </th>
                  <th scope="col" className="px-4 py-3 text-start">
                    {t("colProgress")}
                  </th>
                  <th scope="col" className="px-4 py-3 text-start">
                    {t("colLastUpdate")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ profile, tasks, done, last, subs }) => {
                  const expanded = open === profile.id;
                  const detailsId = `member-${profile.id}`;
                  return (
                    <Fragment key={profile.id}>
                      <tr className="border-t border-ink/10 transition-colors hover:bg-secondary/5">
                        <th scope="row" className="px-4 py-3 text-start font-semibold">
                          <button
                            type="button"
                            aria-expanded={expanded}
                            aria-controls={detailsId}
                            onClick={() => setOpen(expanded ? null : profile.id)}
                            className="inline-flex items-center gap-3 text-start underline-offset-4 hover:underline"
                          >
                            <Avatar
                              name={profile.full_name || profile.email}
                              className="size-8 text-xs"
                            />
                            {profile.full_name || profile.email}
                            <Icon
                              name="arrow"
                              className={`size-4 text-ink/40 transition-transform ${expanded ? "rotate-90" : "rtl:-scale-x-100"}`}
                            />
                          </button>
                        </th>
                        <td className="px-4 py-3" dir="ltr">
                          {profile.student_id ?? "—"}
                        </td>
                        <td className="px-4 py-3">{trackName(profile.track)}</td>
                        <td className="px-4 py-3">
                          <div className="flex min-w-32 items-center gap-3">
                            <div className="flex-1">
                              <ProgressBar
                                compact
                                done={done}
                                total={tasks.length}
                                label={t("progressOf", {
                                  name: profile.full_name || profile.email,
                                })}
                              />
                            </div>
                            <span className="font-semibold tabular-nums">
                              {done}/{tasks.length}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-ink/70">{formatDay(last, locale) ?? "—"}</td>
                      </tr>
                      {expanded && (
                        <tr id={detailsId} className="bg-ink/[0.03]">
                          <td colSpan={5} className="px-4 py-4">
                            {tasks.length === 0 ? (
                              <p className="text-ink/60">{t("noTasksLeader")}</p>
                            ) : (
                              <ul className="space-y-3">
                                {tasks.map((task) => {
                                  const s = subs.get(task.id);
                                  return (
                                    <li
                                      key={task.id}
                                      className="flex flex-wrap items-start gap-x-3 gap-y-1"
                                    >
                                      <StatusBadge status={s?.status ?? "todo"} />
                                      <span className="font-medium">{task.title}</span>
                                      {s?.link && (
                                        <a
                                          href={s.link}
                                          target="_blank"
                                          rel="noopener noreferrer nofollow"
                                          className="text-gold-ink underline"
                                        >
                                          {t("openLink")}
                                        </a>
                                      )}
                                      {s?.note && (
                                        <p className="w-full whitespace-pre-line text-ink/70">
                                          {s.note}
                                        </p>
                                      )}
                                    </li>
                                  );
                                })}
                              </ul>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
