"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import { taskStatuses, type Submission, type Task, type TaskStatus } from "@/lib/accounts";
import { activeAwards, type PointEntry } from "@/lib/points";
import { Field, Notice, inputClass } from "@/components/account/Field";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import { Empty, PanelHeading, ProgressBar, StatTiles, formatDay, statusEdge } from "./shared";
import { Loading } from "@/components/brand/Loading";

/** A member's own tasks for one workshop, with status, link and note per task. */
export function MemberTasks({ workshop, userId }: { workshop: string; userId: string }) {
  const t = useTranslations("Dashboard");
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [subs, setSubs] = useState<Record<string, Submission>>({});
  /** points received per approved task */
  const [awards, setAwards] = useState<Record<string, number>>({});
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    const supabase = getSupabase()!;
    const { data: taskRows, error: e1 } = await supabase
      .from("tasks")
      .select("*")
      .eq("event_slug", workshop)
      .order("due_on", { ascending: true, nullsFirst: false })
      .order("created_at");
    const { data: subRows, error: e2 } = await supabase
      .from("submissions")
      .select("*")
      .eq("member_id", userId);
    // a badge only: if this fails, the tasks still work
    const { data: awardRows } = await supabase
      .from("points_ledger")
      .select("id, source_id, amount, reverses")
      .eq("member_id", userId)
      .eq("kind", "task_approved");
    if (e1 || e2) {
      setError(true);
      return;
    }
    setError(false);
    setTasks((taskRows ?? []) as Task[]);
    setSubs(Object.fromEntries(((subRows ?? []) as Submission[]).map((s) => [s.task_id, s])));
    setAwards(
      Object.fromEntries(
        activeAwards((awardRows ?? []) as PointEntry[]).map((a) => [a.source_id, a.amount]),
      ),
    );
  }, [workshop, userId]);

  useEffect(() => {
    // fetching from Supabase on mount and whenever the workshop changes
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  if (error) return <Notice tone="error">{t("loadFailed")}</Notice>;
  if (!tasks) return <Loading label={t("loading")} />;
  if (tasks.length === 0) return <Empty icon="form">{t("noTasksMember")}</Empty>;

  const count = (s: TaskStatus) =>
    tasks.filter((task) => (subs[task.id]?.status ?? "todo") === s).length;
  const done = count("done");

  return (
    <div className="space-y-8">
      <StatTiles
        stats={[
          { label: t("status.done"), value: String(done) },
          { label: t("status.in_progress"), value: String(count("in_progress")) },
          { label: t("status.todo"), value: String(count("todo")) },
          { label: t("statComplete"), value: `${Math.round((done / tasks.length) * 100)}%` },
        ]}
      />
      <ProgressBar done={done} total={tasks.length} label={t("yourProgress")} />
      <section aria-labelledby="my-tasks-title">
        <PanelHeading id="my-tasks-title" title={t("myTasksTitle")} subtitle={t("myTasksText")} />
        <ol className="space-y-5">
          {tasks.map((task, i) => (
            <li key={task.id}>
              <TaskCard
                index={i + 1}
                task={task}
                submission={subs[task.id]}
                points={awards[task.id]}
                onSaved={load}
              />
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function TaskCard({
  index,
  task,
  submission,
  points,
  onSaved,
}: {
  index: number;
  task: Task;
  submission?: Submission;
  /** set once the committee head approved the task */
  points?: number;
  onSaved: () => Promise<void>;
}) {
  const t = useTranslations("Dashboard");
  const tp = useTranslations("Points");
  const locale = useLocale();
  const [status, setStatus] = useState<TaskStatus>(submission?.status ?? "todo");
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [linkError, setLinkError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const due = formatDay(task.due_on, locale);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const link = String(form.get("link") ?? "").trim() || null;
    const note = String(form.get("note") ?? "").trim() || null;
    if (link && !/^https?:\/\/\S+$/.test(link)) {
      setLinkError(t("errors.link"));
      return;
    }
    setLinkError(undefined);
    setBusy(true);
    const { error } = await getSupabase()!.from("submissions").upsert(
      { task_id: task.id, member_id: submission?.member_id, status, link, note },
      {
        onConflict: "task_id,member_id",
      },
    );
    setBusy(false);
    if (error) {
      setMessage({ tone: "error", text: t("saveFailed") });
      return;
    }
    setMessage({ tone: "success", text: t("saved") });
    await onSaved();
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className={cn(
        "space-y-5 rounded-2xl border border-s-4 border-ink/10 bg-surface p-5 shadow-sm transition hover:shadow-md sm:p-6",
        statusEdge[submission?.status ?? "todo"],
      )}
      aria-labelledby={`task-${task.id}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-band font-display text-sm font-extrabold text-secondary"
          >
            {index}
          </span>
          <h3 id={`task-${task.id}`} className="pt-1 text-lg font-bold">
            {task.title}
          </h3>
        </div>
        {points && <Badge tone="gold">{tp("review.approved", { amount: points })}</Badge>}
        {due && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ink/5 px-3 py-1 text-xs font-semibold text-ink/70">
            <Icon name="calendar" className="size-3.5" />
            {t("due", { date: due })}
          </span>
        )}
      </div>
      {task.description && <p className="whitespace-pre-line text-ink/75">{task.description}</p>}

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t("statusLabel")}</legend>
        <div className="flex flex-wrap gap-2">
          {taskStatuses.map((s) => (
            <label
              key={s}
              className="shine pressable cursor-pointer rounded-full border border-ink/20 px-4 py-1.5 text-sm hover:border-secondary has-checked:border-secondary has-checked:bg-secondary has-checked:font-semibold has-checked:text-primary has-focus-visible:ring-2 has-focus-visible:ring-secondary"
            >
              <input
                type="radio"
                name={`status-${task.id}`}
                value={s}
                checked={status === s}
                onChange={() => setStatus(s)}
                className="sr-only"
              />
              {t(`status.${s}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("link")} hint={t("linkHint")} error={linkError}>
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="link"
              type="url"
              dir="ltr"
              defaultValue={submission?.link ?? ""}
              placeholder="https://"
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={inputClass}
            />
          )}
        </Field>
        <Field label={t("note")}>
          {({ id }) => (
            <textarea
              id={id}
              name="note"
              rows={2}
              maxLength={2000}
              defaultValue={submission?.note ?? ""}
              className={inputClass}
            />
          )}
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          aria-busy={busy}
          className="pressable rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-canvas hover:bg-ink/85 disabled:opacity-70"
        >
          {busy ? t("saving") : t("save")}
        </button>
        {message && (
          <span role={message.tone === "error" ? "alert" : "status"} className="text-sm">
            {message.text}
          </span>
        )}
      </div>
    </form>
  );
}
