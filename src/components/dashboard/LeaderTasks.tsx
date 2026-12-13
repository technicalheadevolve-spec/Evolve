"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import type { Task } from "@/lib/accounts";
import { Field, Notice, inputClass } from "@/components/account/Field";
import { Empty, PanelHeading, formatDay, type TrackOption } from "./shared";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { Loading } from "@/components/brand/Loading";

/**
 * Leaders create, edit and delete the tasks of a workshop. A committee head sees the tasks for
 * everyone too, but manages only the ones for their committee (the database enforces this).
 */
export function LeaderTasks({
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
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [editing, setEditing] = useState<Task | null>(null);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await getSupabase()!
      .from("tasks")
      .select("*")
      .eq("event_slug", workshop)
      .order("due_on", { ascending: true, nullsFirst: false })
      .order("created_at");
    if (error) setMessage({ tone: "error", text: t("loadFailed") });
    else setTasks((data ?? []) as Task[]);
  }, [workshop, t]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const trackName = (slug: string) => tracks.find((x) => x.slug === slug)?.name ?? slug;
  const canManage = (task: Task) => !scope || task.track === scope;

  async function remove(task: Task) {
    if (!window.confirm(t("confirmDelete", { title: task.title }))) return;
    const { error } = await getSupabase()!.from("tasks").delete().eq("id", task.id);
    setMessage(
      error ? { tone: "error", text: t("saveFailed") } : { tone: "success", text: t("deleted") },
    );
    if (editing?.id === task.id) setEditing(null);
    await load();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <section aria-labelledby="task-list-title">
        <PanelHeading id="task-list-title" title={t("tasksTitle")} />
        {message && (
          <div className="mb-4">
            <Notice tone={message.tone}>{message.text}</Notice>
          </div>
        )}
        {!tasks ? (
          <Loading label={t("loading")} />
        ) : tasks.length === 0 ? (
          <Empty icon="form">{t("noTasksLeader")}</Empty>
        ) : (
          <ul className="space-y-3">
            {tasks.map((task) => (
              <li
                key={task.id}
                className="rounded-2xl border border-ink/10 bg-surface p-5 shadow-sm transition hover:shadow-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold">{task.title}</h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge tone={task.track ? "gold" : "navy"}>
                        {task.track ? trackName(task.track) : t("everyone")}
                      </Badge>
                      {task.due_on && (
                        <Badge tone="muted" className="gap-1.5">
                          <Icon name="calendar" className="size-3.5" />
                          {t("due", { date: formatDay(task.due_on, locale) ?? "" })}
                        </Badge>
                      )}
                    </div>
                  </div>
                  {canManage(task) ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditing(task)}
                        aria-label={t("editTask", { title: task.title })}
                        className="pressable rounded-full border border-ink/20 px-3 py-1 text-sm hover:bg-ink/5"
                      >
                        {t("edit")}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(task)}
                        aria-label={t("deleteTask", { title: task.title })}
                        className="pressable rounded-full border border-accent/40 px-3 py-1 text-sm text-accent hover:bg-accent/10"
                      >
                        {t("delete")}
                      </button>
                    </div>
                  ) : (
                    <span className="rounded-full bg-ink/5 px-3 py-1 text-xs text-ink/60">
                      {t("leadershipTask")}
                    </span>
                  )}
                </div>
                {task.description && (
                  <p className="mt-2 line-clamp-3 text-sm whitespace-pre-line text-ink/70">
                    {task.description}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <TaskEditor
        key={editing?.id ?? "new"}
        workshop={workshop}
        tracks={tracks}
        scope={scope}
        task={editing}
        onCancel={() => setEditing(null)}
        onSaved={async (text) => {
          setEditing(null);
          setMessage({ tone: "success", text });
          await load();
        }}
      />
    </div>
  );
}

function TaskEditor({
  workshop,
  tracks,
  scope,
  task,
  onCancel,
  onSaved,
}: {
  workshop: string;
  tracks: TrackOption[];
  scope: string | null;
  task: Task | null;
  onCancel: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const t = useTranslations("Dashboard");
  const [titleError, setTitleError] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const title = String(form.get("title") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const due_on = String(form.get("due") ?? "") || null;
    // A committee head's tasks are always for their committee.
    const track = scope ?? (String(form.get("track") ?? "") || null);
    if (title.length < 3) {
      setTitleError(t("errors.title"));
      formEl.querySelector<HTMLElement>('[name="title"]')?.focus();
      return;
    }
    setTitleError(undefined);
    setBusy(true);
    const supabase = getSupabase()!;
    const { error: err } = task
      ? await supabase.from("tasks").update({ title, description, due_on, track }).eq("id", task.id)
      : await supabase
          .from("tasks")
          .insert({ event_slug: workshop, title, description, due_on, track });
    setBusy(false);
    if (err) {
      setError(t("saveFailed"));
      return;
    }
    if (!task) formEl.reset();
    await onSaved(task ? t("taskUpdated") : t("taskCreated"));
  }

  return (
    <section
      aria-labelledby="task-editor-title"
      className="h-fit rounded-2xl border border-t-4 border-ink/10 border-t-secondary bg-surface p-6 shadow-sm lg:sticky lg:top-24"
    >
      <h2 id="task-editor-title" className="mb-5 flex items-center gap-2 text-xl font-extrabold">
        <Icon name={task ? "pen" : "form"} className="size-5 text-gold-ink" />
        {task ? t("editTaskTitle") : t("newTask")}
      </h2>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        <Field label={t("taskTitle")} error={titleError} required>
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="title"
              defaultValue={task?.title}
              maxLength={200}
              required
              aria-required="true"
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={inputClass}
            />
          )}
        </Field>
        <Field label={t("taskDescription")}>
          {({ id }) => (
            <textarea
              id={id}
              name="description"
              rows={4}
              maxLength={4000}
              defaultValue={task?.description}
              className={inputClass}
            />
          )}
        </Field>
        {scope ? (
          <p className="text-sm text-ink/70">
            {t("taskForScoped", {
              committee: tracks.find((x) => x.slug === scope)?.name ?? scope,
            })}
          </p>
        ) : (
          <Field label={t("taskFor")}>
            {({ id }) => (
              <select id={id} name="track" defaultValue={task?.track ?? ""} className={inputClass}>
                <option value="">{t("everyone")}</option>
                {tracks.map((tr) => (
                  <option key={tr.slug} value={tr.slug}>
                    {tr.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}
        <Field label={t("dueDate")}>
          {({ id }) => (
            <input
              id={id}
              name="due"
              type="date"
              defaultValue={task?.due_on ?? ""}
              className={inputClass}
            />
          )}
        </Field>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={busy}
            aria-busy={busy}
            className="shine pressable rounded-full bg-secondary px-6 py-2.5 text-sm font-semibold text-primary hover:bg-secondary-600 disabled:opacity-70"
          >
            {busy ? t("saving") : task ? t("save") : t("addTask")}
          </button>
          {task && (
            <button
              type="button"
              onClick={onCancel}
              className="pressable rounded-full border border-ink/20 px-5 py-2 text-sm hover:bg-ink/5"
            >
              {t("cancel")}
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
