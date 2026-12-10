"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import { taskStatuses, type Submission, type Task, type TaskStatus } from "@/lib/accounts";
import { Field, Notice, inputClass } from "@/components/account/Field";
import { Empty, ProgressBar, formatDay } from "./shared";

/** A member's own tasks for one workshop, with status, link and note per task. */
export function MemberTasks({ workshop, userId }: { workshop: string; userId: string }) {
  const t = useTranslations("Dashboard");
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [subs, setSubs] = useState<Record<string, Submission>>({});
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
    if (e1 || e2) {
      setError(true);
      return;
    }
    setError(false);
    setTasks((taskRows ?? []) as Task[]);
    setSubs(Object.fromEntries(((subRows ?? []) as Submission[]).map((s) => [s.task_id, s])));
  }, [workshop, userId]);

  useEffect(() => {
    // fetching from Supabase on mount and whenever the workshop changes
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  if (error) return <Notice tone="error">{t("loadFailed")}</Notice>;
  if (!tasks) return <p role="status">{t("loading")}</p>;
  if (tasks.length === 0) return <Empty>{t("noTasksMember")}</Empty>;

  const done = tasks.filter((task) => subs[task.id]?.status === "done").length;

  return (
    <div className="space-y-6">
      <ProgressBar done={done} total={tasks.length} label={t("yourProgress")} />
      <ul className="space-y-4">
        {tasks.map((task) => (
          <li key={task.id}>
            <TaskCard task={task} submission={subs[task.id]} onSaved={load} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function TaskCard({
  task,
  submission,
  onSaved,
}: {
  task: Task;
  submission?: Submission;
  onSaved: () => Promise<void>;
}) {
  const t = useTranslations("Dashboard");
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
      className="space-y-4 rounded-2xl border border-ink/10 bg-surface p-5 shadow-sm"
      aria-labelledby={`task-${task.id}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 id={`task-${task.id}`} className="text-lg font-bold">
          {task.title}
        </h3>
        {due && <span className="text-sm text-ink/60">{t("due", { date: due })}</span>}
      </div>
      {task.description && <p className="whitespace-pre-line text-ink/75">{task.description}</p>}

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t("statusLabel")}</legend>
        <div className="flex flex-wrap gap-2">
          {taskStatuses.map((s) => (
            <label
              key={s}
              className="cursor-pointer rounded-full border border-ink/20 px-4 py-1.5 text-sm has-checked:border-secondary has-checked:bg-secondary/15 has-checked:font-semibold has-focus-visible:ring-2 has-focus-visible:ring-secondary"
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
          className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-canvas hover:bg-ink/85 disabled:opacity-70"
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
