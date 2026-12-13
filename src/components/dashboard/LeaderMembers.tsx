"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import type { Profile, Submission, Task } from "@/lib/accounts";
import { activeAwards, pointsErrorKey, type PointEntry } from "@/lib/points";
import { Field, Notice, inputClass } from "@/components/account/Field";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import {
  Avatar,
  Empty,
  MemberLink,
  PanelHeading,
  ProgressBar,
  StatTiles,
  StatusBadge,
  formatDay,
  type TrackOption,
} from "./shared";
import { Loading } from "@/components/brand/Loading";

type Row = {
  profile: Profile;
  tasks: Task[];
  done: number;
  last: string | null;
  subs: Map<string, Submission>;
};

type Award = Pick<PointEntry, "id" | "member_id" | "source_id" | "amount" | "reverses">;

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
  const tp = useTranslations("Points");
  const locale = useLocale();
  const [data, setData] = useState<{
    profiles: Profile[];
    tasks: Task[];
    subs: Submission[];
    awards: Award[];
  } | null>(null);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [track, setTrack] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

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
    const ids = tasks.map((x) => x.id);
    const none = { data: [], error: null };
    const [s, a] = await Promise.all([
      ids.length ? supabase.from("submissions").select("*").in("task_id", ids) : none,
      ids.length
        ? supabase
            .from("points_ledger")
            .select("id, member_id, source_id, amount, reverses")
            .eq("kind", "task_approved")
            .in("source_id", ids)
        : none,
    ]);
    if (s.error || a.error) {
      setError(true);
      return;
    }
    setError(false);
    setData({
      profiles: (p.data ?? []) as Profile[],
      tasks,
      subs: (s.data ?? []) as Submission[],
      awards: activeAwards((a.data ?? []) as Award[]),
    });
  }, [workshop]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function review(task: string, person: string, approved: boolean) {
    setBusy(task + person);
    const { error } = await getSupabase()!.rpc("review_task", { task, person, approved });
    setProblem(error ? tp(`errors.${pointsErrorKey(error)}`) : null);
    await load();
    setBusy(null);
  }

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
  if (!data) return <Loading label={t("loading")} />;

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
          <div className="relative overflow-x-auto rounded-2xl border border-ink/10 bg-surface shadow-sm">
            <table className="w-full min-w-[46rem] text-start text-sm">
              <caption className="sr-only">{t("membersTitle")}</caption>
              <thead className="bg-band text-xs tracking-wider text-white/80 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 text-start">
                    {t("colName")}
                  </th>
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">{t("tabs.tasks")}</span>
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
                  const name = profile.full_name || profile.email;
                  return (
                    <Fragment key={profile.id}>
                      <tr className="border-t border-ink/10 transition-colors hover:bg-secondary/5">
                        <th scope="row" className="px-4 py-3 text-start font-semibold">
                          <span className="inline-flex items-center gap-3">
                            <Avatar name={name} className="size-8 text-xs" />
                            <MemberLink id={profile.id} name={name} />
                          </span>
                        </th>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            aria-expanded={expanded}
                            aria-controls={detailsId}
                            aria-label={tp("review.tasksOf", { name })}
                            onClick={() => {
                              setOpen(expanded ? null : profile.id);
                              setProblem(null);
                            }}
                            className="inline-flex pressable items-center gap-2 rounded-full border border-ink/20 px-3 py-1.5 font-semibold whitespace-nowrap hover:border-secondary hover:bg-secondary/10"
                          >
                            {t("tabs.tasks")}
                            <Icon
                              name="arrow"
                              className={`size-4 transition-transform ${expanded ? "-rotate-90" : "rotate-90"}`}
                            />
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <bdi dir="ltr">{profile.student_id ?? "—"}</bdi>
                        </td>
                        <td className="px-4 py-3">{trackName(profile.track)}</td>
                        <td className="px-4 py-3">
                          <div className="flex min-w-32 items-center gap-3">
                            <div className="flex-1">
                              <ProgressBar
                                compact
                                done={done}
                                total={tasks.length}
                                label={t("progressOf", { name })}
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
                          <td colSpan={6} className="px-4 py-4">
                            <div className="sticky start-4 w-fit max-w-[calc(100vw-5.5rem)]">
                              {problem && (
                                <div className="mb-4">
                                  <Notice tone="error">{problem}</Notice>
                                </div>
                              )}
                              {tasks.length === 0 ? (
                                <p className="text-ink/60">{t("noTasksLeader")}</p>
                              ) : (
                                <ul className="space-y-3">
                                  {tasks.map((task) => {
                                    const s = subs.get(task.id);
                                    const award = data.awards.find(
                                      (a) => a.source_id === task.id && a.member_id === profile.id,
                                    );
                                    return (
                                      <li
                                        key={task.id}
                                        className="flex flex-wrap items-center gap-x-3 gap-y-1.5"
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
                                        {award && (
                                          <Badge tone="gold">
                                            {tp("review.approved", { amount: award.amount })}
                                          </Badge>
                                        )}
                                        {(award || s?.status === "done") && (
                                          <button
                                            type="button"
                                            disabled={busy === task.id + profile.id}
                                            aria-label={tp(
                                              award ? "review.undoFor" : "review.approveFor",
                                              { task: task.title, name },
                                            )}
                                            onClick={() => review(task.id, profile.id, !award)}
                                            className={
                                              award
                                                ? "pressable rounded-full border border-accent/40 px-3 py-1 text-accent hover:bg-accent/10 disabled:opacity-70"
                                                : "shine pressable rounded-full bg-secondary px-4 py-1 font-semibold text-primary hover:bg-secondary-600 disabled:opacity-70"
                                            }
                                          >
                                            {tp(award ? "review.undo" : "review.approve")}
                                          </button>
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
                            </div>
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
