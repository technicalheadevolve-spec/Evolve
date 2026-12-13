"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import {
  isHorusEmail,
  leaderTitles,
  normalizeEmail,
  type AllowlistEntry,
  type LeaderTitle,
  type Profile,
  completeUniversityEmail,
} from "@/lib/accounts";
import { Field, Notice, inputClass } from "@/components/account/Field";
import { MemberLink, Avatar, Empty, PanelHeading, type TrackOption } from "./shared";
import { Badge } from "@/components/ui/Badge";
import { Loading } from "@/components/brand/Loading";

/**
 * Who has a leader account. Staff emails are leaders automatically; Board members (student
 * emails) are added to the Board list here, before or after they sign up. A Board entry with a
 * committee makes a committee head, who sees only that committee. Only shown to leaders of every
 * committee (the database allows no one else).
 */
export function LeaderAccess({ selfId, tracks }: { selfId: string; tracks: TrackOption[] }) {
  const t = useTranslations("Dashboard");
  const [list, setList] = useState<AllowlistEntry[] | null>(null);
  const [leaders, setLeaders] = useState<Profile[]>([]);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [emailError, setEmailError] = useState<string>();

  const trackName = (slug: string) => tracks.find((x) => x.slug === slug)?.name ?? slug;

  const load = useCallback(async () => {
    const supabase = getSupabase()!;
    const [a, l] = await Promise.all([
      supabase.from("leader_allowlist").select("*").order("added_at"),
      supabase.from("profiles").select("*").eq("role", "leader").order("full_name"),
    ]);
    if (a.error || l.error) {
      setMessage({ tone: "error", text: t("loadFailed") });
      return;
    }
    setList((a.data ?? []) as AllowlistEntry[]);
    setLeaders((l.data ?? []) as Profile[]);
  }, [t]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const email = normalizeEmail(String(form.get("email") ?? ""));
    const title = String(form.get("title")) as LeaderTitle;
    const committee_scope = String(form.get("scope") ?? "") || null;
    if (!isHorusEmail(email)) {
      setEmailError(t("errors.email"));
      return;
    }
    setEmailError(undefined);
    const { error } = await getSupabase()!
      .from("leader_allowlist")
      .upsert({ email, title, committee_scope });
    if (error) {
      setMessage({ tone: "error", text: t("saveFailed") });
      return;
    }
    formEl.reset();
    setMessage({ tone: "success", text: t("leaderAdded", { email }) });
    await load();
  }

  async function remove(entry: AllowlistEntry) {
    if (!window.confirm(t("confirmRemoveLeader", { email: entry.email }))) return;
    const { error } = await getSupabase()!
      .from("leader_allowlist")
      .delete()
      .eq("email", entry.email);
    setMessage(
      error
        ? { tone: "error", text: t("saveFailed") }
        : { tone: "success", text: t("leaderRemoved", { email: entry.email }) },
    );
    await load();
  }

  async function setScope(entry: AllowlistEntry, scope: string) {
    const { error } = await getSupabase()!
      .from("leader_allowlist")
      .update({ committee_scope: scope || null })
      .eq("email", entry.email);
    setMessage(
      error ? { tone: "error", text: t("saveFailed") } : { tone: "success", text: t("saved") },
    );
    await load();
  }

  async function setTitle(profile: Profile, title: LeaderTitle | "") {
    const { error } = await getSupabase()!
      .from("profiles")
      .update({ title: title || null })
      .eq("id", profile.id);
    setMessage(
      error ? { tone: "error", text: t("saveFailed") } : { tone: "success", text: t("saved") },
    );
    await load();
  }

  return (
    <div className="space-y-10">
      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      <section
        aria-labelledby="board-list-title"
        className="space-y-5 rounded-2xl border border-ink/10 bg-surface p-6 shadow-sm sm:p-8"
      >
        <PanelHeading
          id="board-list-title"
          title={t("boardListTitle")}
          subtitle={t("boardListText")}
        />
        <p id="scope-hint" className="max-w-2xl text-sm text-ink/70">
          {t("scopeHint")}
        </p>
        <form
          onSubmit={add}
          noValidate
          className="flex flex-wrap items-end gap-3 rounded-2xl bg-ink/[0.03] p-4"
        >
          <Field label={t("email")} error={emailError} className="min-w-64 flex-1">
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                name="email"
                type="email"
                onInput={completeUniversityEmail}
                dir="ltr"
                placeholder="8212345@horus.edu.eg"
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={inputClass}
              />
            )}
          </Field>
          <Field label={t("titleLabel")}>
            {({ id }) => (
              <select id={id} name="title" defaultValue="board" className={inputClass}>
                {leaderTitles.map((x) => (
                  <option key={x} value={x}>
                    {t(`titles.${x}`)}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label={t("scopeLabel")}>
            {({ id }) => (
              <select
                id={id}
                name="scope"
                defaultValue=""
                aria-describedby="scope-hint"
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
          <button
            type="submit"
            className="shine pressable rounded-full bg-secondary px-5 py-3 text-sm font-semibold text-primary hover:bg-secondary-600"
          >
            {t("addLeader")}
          </button>
        </form>
        {!list ? (
          <Loading label={t("loading")} />
        ) : list.length === 0 ? (
          <Empty icon="shield">{t("boardListEmpty")}</Empty>
        ) : (
          <ul className="divide-y divide-ink/10 rounded-2xl border border-ink/10">
            {list.map((entry) => (
              <li
                key={entry.email}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
              >
                <span dir="ltr" className="font-medium">
                  {entry.email}
                </span>
                <span className="flex items-center gap-3">
                  <Badge tone="gold">{t(`titles.${entry.title}`)}</Badge>
                  <label className="flex items-center gap-2 text-sm">
                    <span className="sr-only">{t("scopeFor", { email: entry.email })}</span>
                    <select
                      value={entry.committee_scope ?? ""}
                      onChange={(e) => setScope(entry, e.target.value)}
                      className={`${inputClass} py-2`}
                    >
                      {/* a co-head always belongs to one committee */}
                      {entry.title !== "co_head" && <option value="">{t("allTracks")}</option>}
                      {tracks.map((tr) => (
                        <option key={tr.slug} value={tr.slug}>
                          {tr.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => remove(entry)}
                    aria-label={t("removeLeader", { email: entry.email })}
                    className="pressable rounded-full border border-accent/40 px-3 py-1 text-sm text-accent hover:bg-accent/10"
                  >
                    {t("remove")}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="leaders-title">
        <PanelHeading id="leaders-title" title={t("leadersTitle")} subtitle={t("leadersText")} />
        <ul className="grid gap-4 md:grid-cols-2">
          {leaders.map((p) => (
            <li
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-surface p-4 shadow-sm"
            >
              <span className="flex items-center gap-3">
                <Avatar name={p.full_name || p.email} className="size-11" />
                <span>
                  <span className="font-semibold">
                    <MemberLink id={p.id} name={p.full_name || p.email} />
                  </span>
                  {p.id === selfId && (
                    <span className="ms-2 text-xs text-ink/60">({t("you")})</span>
                  )}
                  <span dir="ltr" className="block text-sm text-ink/60">
                    {p.email}
                  </span>
                  <Badge tone={p.committee_scope ? "gold" : "navy"} className="mt-1">
                    {p.committee_scope
                      ? t(p.title === "co_head" ? "coHeadOf" : "headOf", {
                          committee: trackName(p.committee_scope),
                        })
                      : t("allTracks")}
                  </Badge>
                </span>
              </span>
              {/* heads and co-heads are managed on the Committees tab */}
              {!p.committee_scope && (
                <label className="flex items-center gap-2 text-sm">
                  <span className="sr-only">{t("titleFor", { name: p.full_name || p.email })}</span>
                  <select
                    value={p.title ?? ""}
                    onChange={(e) => setTitle(p, e.target.value as LeaderTitle | "")}
                    className={`${inputClass} py-2`}
                  >
                    <option value="">{t("titles.none")}</option>
                    {leaderTitles.map((x) => (
                      <option key={x} value={x}>
                        {t(`titles.${x}`)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
