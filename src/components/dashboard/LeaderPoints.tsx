"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import type { EventOption, Profile } from "@/lib/accounts";
import {
  pointKinds,
  pointsErrorKey,
  type PointEntry,
  type PointKind,
  type PointRule,
} from "@/lib/points";
import { cn } from "@/lib/utils";
import { Field, Notice, SubmitButton, inputClass } from "@/components/account/Field";
import { Empty, PanelHeading, type Message, type TrackOption } from "./shared";
import { PointsHistory } from "./PointsHistory";
import { Loading } from "@/components/brand/Loading";

type Person = Pick<Profile, "id" | "full_name" | "student_id">;

/**
 * Points for leaders. Leaders of every committee give points, take them back and set what each
 * thing is worth; a committee head reads the history of their own committee.
 */
export function LeaderPoints({
  events,
  tracks,
  scope,
  selfId,
}: {
  events: EventOption[];
  tracks: TrackOption[];
  scope: string | null;
  selfId: string;
}) {
  const t = useTranslations("Points");
  const td = useTranslations("Dashboard");
  const [data, setData] = useState<{
    entries: PointEntry[];
    rules: PointRule[];
    people: Person[];
  } | null>(null);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  const load = useCallback(async () => {
    const supabase = getSupabase()!;
    const [ledger, rules, people] = await Promise.all([
      supabase
        .from("points_ledger")
        .select("*, profiles(full_name, email)")
        .order("id", { ascending: false })
        .limit(100),
      supabase.from("point_rules").select("kind, points, max_points"),
      scope
        ? { data: [], error: null }
        : supabase
            .from("profiles")
            .select("id, full_name, student_id")
            .not("student_id", "is", null)
            .order("full_name"),
    ]);
    if (ledger.error || rules.error || people.error) {
      setFailed(true);
      return;
    }
    setFailed(false);
    setData({
      entries: (ledger.data ?? []) as PointEntry[],
      rules: (rules.data ?? []) as PointRule[],
      people: (people.data ?? []) as Person[],
    });
  }, [scope]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function reverse(entry: PointEntry, reason: string) {
    const { error } = await getSupabase()!.rpc("reverse_points", { award: entry.id, why: reason });
    setMessage(
      error
        ? { tone: "error", text: t(`errors.${pointsErrorKey(error)}`) }
        : { tone: "success", text: t("history.reversed") },
    );
    await load();
    return !error;
  }

  if (failed) return <Notice tone="error">{td("loadFailed")}</Notice>;
  if (!data) return <Loading label={td("loading")} />;

  return (
    <div className="space-y-12">
      {!scope && (
        <AwardForm
          rules={data.rules}
          people={data.people.filter((p) => p.id !== selfId)}
          onAwarded={load}
        />
      )}
      {/* side by side from tablets up; the subgrid keeps both boxes starting on the same line */}
      <div
        className={cn(
          "grid gap-x-8 gap-y-12 md:gap-y-0",
          !scope && "md:grid-cols-[minmax(0,1fr)_18rem] lg:grid-cols-[minmax(0,1fr)_22rem]",
        )}
      >
        <section
          aria-labelledby="points-history-title"
          className="md:row-span-2 md:grid md:grid-rows-subgrid md:items-start"
        >
          <PanelHeading
            id="points-history-title"
            title={t("history.title")}
            subtitle={
              scope
                ? t("history.textCommittee", {
                    committee: tracks.find((x) => x.slug === scope)?.name ?? scope,
                  })
                : t("history.text")
            }
          />
          <div>
            {message && (
              <div className="mb-4">
                <Notice tone={message.tone}>{message.text}</Notice>
              </div>
            )}
            {data.entries.length === 0 ? (
              <Empty icon="star">{t("history.empty")}</Empty>
            ) : (
              <PointsHistory
                entries={data.entries}
                events={events}
                showMember
                selfId={selfId}
                onReverse={scope ? undefined : reverse}
                className={scope ? undefined : "md:max-h-[37.75rem] md:overflow-y-auto"}
              />
            )}
          </div>
        </section>
        {!scope && <Values rules={data.rules} onSaved={load} />}
      </div>
    </div>
  );
}

function AwardForm({
  rules,
  people,
  onAwarded,
}: {
  rules: PointRule[];
  people: Person[];
  onAwarded: () => Promise<void>;
}) {
  const t = useTranslations("Points");
  const choices = pointKinds.flatMap((k) =>
    rules.filter((r) => r.kind === k && r.max_points !== null),
  );
  const [kind, setKind] = useState<PointKind>("competition");
  const [message, setMessage] = useState<Message>(null);
  const [errors, setErrors] = useState<{ student?: string; amount?: string; reason?: string }>({});
  const [busy, setBusy] = useState(false);
  const rule = choices.find((r) => r.kind === kind);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const typed = String(data.get("student") ?? "")
      .trim()
      .split("@")[0];
    const person = people.find((p) => p.student_id === typed);
    const amount = Number(data.get("amount"));
    const why = String(data.get("reason") ?? "").trim();
    const amountOk =
      rule && Number.isInteger(amount) && amount >= rule.points && amount <= rule.max_points!;

    setMessage(null);
    const next = {
      student: person ? undefined : t("errors.member_not_found"),
      amount: amountOk ? undefined : t("errors.bad_amount"),
      reason: why.length >= 3 ? undefined : t("errors.reason_needed"),
    };
    setErrors(next);
    const firstInvalid = (["student", "amount", "reason"] as const).find((k) => next[k]);
    if (firstInvalid || !person) {
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setBusy(true);
    const { error } = await getSupabase()!.rpc("award_points", {
      person: person.id,
      what: kind,
      how_many: amount,
      why,
    });
    setBusy(false);
    if (error) {
      setMessage({ tone: "error", text: t(`errors.${pointsErrorKey(error)}`) });
      return;
    }
    setMessage({
      tone: "success",
      text: t("award.done", { name: person.full_name || person.student_id!, amount }),
    });
    form.reset();
    await onAwarded();
  }

  return (
    <section aria-labelledby="award-title">
      <PanelHeading id="award-title" title={t("award.title")} subtitle={t("award.text")} />
      <form
        onSubmit={onSubmit}
        noValidate
        className="space-y-5 rounded-2xl border border-ink/10 bg-surface p-6 shadow-sm"
      >
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        <div className="grid gap-5 sm:grid-cols-3">
          <Field
            label={t("award.member")}
            hint={t("award.memberHint")}
            error={errors.student}
            required
          >
            {({ id, describedBy, invalid }) => (
              <>
                <input
                  id={id}
                  name="student"
                  list="points-members"
                  dir="ltr"
                  autoComplete="off"
                  aria-required="true"
                  aria-invalid={invalid}
                  aria-describedby={describedBy}
                  className={inputClass}
                />
                <datalist id="points-members">
                  {people.map((p) => (
                    <option key={p.id} value={p.student_id!}>
                      {p.full_name}
                    </option>
                  ))}
                </datalist>
              </>
            )}
          </Field>
          <Field label={t("award.kind")}>
            {({ id }) => (
              <select
                id={id}
                value={kind}
                onChange={(e) => setKind(e.target.value as PointKind)}
                className={inputClass}
              >
                {choices.map((r) => (
                  <option key={r.kind} value={r.kind}>
                    {t(`kinds.${r.kind}`)}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field
            label={t("award.amount")}
            hint={rule ? t("award.range", { min: rule.points, max: rule.max_points! }) : undefined}
            error={errors.amount}
            required
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                name="amount"
                type="number"
                min={rule?.points}
                max={rule?.max_points ?? undefined}
                aria-required="true"
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={inputClass}
              />
            )}
          </Field>
        </div>
        <Field
          label={t("award.reason")}
          hint={t("award.reasonHint")}
          error={errors.reason}
          required
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="reason"
              maxLength={300}
              aria-required="true"
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={inputClass}
            />
          )}
        </Field>
        <SubmitButton busy={busy} fullWidth={false}>
          {t("award.submit")}
        </SubmitButton>
      </form>
    </section>
  );
}

function Values({ rules, onSaved }: { rules: PointRule[]; onSaved: () => Promise<void> }) {
  const t = useTranslations("Points");
  const td = useTranslations("Dashboard");
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState(false);
  const ordered = pointKinds.flatMap((k) => rules.filter((r) => r.kind === k));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const next = ordered.map((r) => ({
      kind: r.kind,
      points: Number(data.get(r.kind)),
      max_points: r.max_points === null ? null : Number(data.get(`${r.kind}-max`)),
    }));
    const ok = (n: number) => Number.isInteger(n) && n >= 1 && n <= 500;
    const valid = next.every(
      (r) =>
        ok(r.points) && (r.max_points === null || (ok(r.max_points) && r.max_points >= r.points)),
    );
    if (!valid) {
      setMessage({ tone: "error", text: t("values.invalid") });
      return;
    }
    const changed = next.filter((r) => {
      const old = rules.find((x) => x.kind === r.kind)!;
      return old.points !== r.points || old.max_points !== r.max_points;
    });
    setBusy(true);
    const results = await Promise.all(
      changed.map(({ kind, ...values }) =>
        getSupabase()!.from("point_rules").update(values).eq("kind", kind),
      ),
    );
    setBusy(false);
    setMessage(
      results.some((r) => r.error)
        ? { tone: "error", text: td("saveFailed") }
        : { tone: "success", text: td("saved") },
    );
    await onSaved();
  }

  const number = (id: string, name: string, value: number) => (
    <input
      id={id}
      name={name}
      type="number"
      min={1}
      max={500}
      defaultValue={value}
      aria-required="true"
      className={inputClass}
    />
  );

  return (
    <section
      aria-labelledby="values-title"
      className="md:row-span-2 md:grid md:grid-rows-subgrid md:items-start"
    >
      <PanelHeading id="values-title" title={t("values.title")} subtitle={t("values.text")} />
      <form
        onSubmit={onSubmit}
        noValidate
        className="h-fit space-y-5 rounded-2xl border border-ink/10 bg-surface p-6 shadow-sm"
      >
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        {ordered.map((r) => (
          <fieldset key={r.kind}>
            <legend className="mb-2 font-semibold">{t(`kinds.${r.kind}`)}</legend>
            <div className="grid grid-cols-2 gap-4 sm:max-w-sm">
              <Field label={t(r.max_points === null ? "values.points" : "values.from")}>
                {({ id }) => number(id, r.kind, r.points)}
              </Field>
              {r.max_points !== null && (
                <Field label={t("values.to")}>
                  {({ id }) => number(id, `${r.kind}-max`, r.max_points!)}
                </Field>
              )}
            </div>
          </fieldset>
        ))}
        <SubmitButton busy={busy} fullWidth={false}>
          {td("save")}
        </SubmitButton>
      </form>
    </section>
  );
}
