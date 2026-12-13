"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import {
  isStudentEmail,
  normalizeEmail,
  type AllowlistEntry,
  type CommitteeLeader,
  type LeaderTitle,
  type Profile,
  type RoleChange,
  completeUniversityEmail,
} from "@/lib/accounts";
import type { LeaderPhoto } from "@/lib/content";
import { Field, Notice, inputClass } from "@/components/account/Field";
import { Badge } from "@/components/ui/Badge";
import { MemberLink, Avatar, Empty, PanelHeading, formatDay, type TrackOption } from "./shared";
import { Loading } from "@/components/brand/Loading";

type Candidate = Pick<Profile, "email" | "full_name" | "track">;
type Message = { tone: "success" | "error"; text: string };

const plain = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * A leader's photo from the Team page: by the account linked to their card there, or by the same
 * full name in the same committee. Anything less certain could show the wrong face.
 */
function photoOf(leader: CommitteeLeader, photos: LeaderPhoto[]) {
  const name = plain(leader.full_name ?? "");
  const card =
    photos.find((p) => p.account && p.account === leader.member_id) ??
    photos.find((p) => !p.account && p.track === leader.committee && plain(p.name) === name);
  return card?.photo;
}

/**
 * The head and co-heads of each committee. Leaders of every committee assign and remove them
 * and see the log of role changes; a head or co-head sees their own committee's team. The
 * database enforces both (supabase/migrations/0005_co_heads.sql).
 */
export function Committees({
  tracks,
  scope,
  photos,
}: {
  tracks: TrackOption[];
  scope: string | null;
  photos: LeaderPhoto[];
}) {
  const t = useTranslations("Dashboard");
  const [leaders, setLeaders] = useState<CommitteeLeader[] | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [changes, setChanges] = useState<RoleChange[]>([]);
  const [message, setMessage] = useState<Message | null>(null);
  const canManage = !scope;

  const load = useCallback(async () => {
    const supabase = getSupabase()!;
    const [l, c, r] = await Promise.all([
      supabase.rpc("committee_team"),
      canManage
        ? supabase
            .from("profiles")
            .select("email, full_name, track")
            .eq("role", "member")
            .order("full_name")
        : null,
      canManage
        ? supabase
            .from("role_changes")
            .select("*")
            .order("changed_at", { ascending: false })
            .limit(20)
        : null,
    ]);
    if (l.error || c?.error || r?.error) {
      setMessage({ tone: "error", text: t("loadFailed") });
      return;
    }
    setLeaders((l.data ?? []) as CommitteeLeader[]);
    setCandidates((c?.data ?? []) as Candidate[]);
    setChanges((r?.data ?? []) as RoleChange[]);
  }, [canManage, t]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const trackName = (slug: string | null) =>
    slug ? (tracks.find((x) => x.slug === slug)?.name ?? slug) : t("allTracks");
  const roleName = (title: string | null, committee: string | null) => {
    if (title === "co_head") return t("coHeadOf", { committee: trackName(committee) });
    if (committee) return t("headOf", { committee: trackName(committee) });
    return title ? t(`titles.${title as LeaderTitle}`) : t("titles.none");
  };

  /** Adds someone to a committee's team. Returns an error for the email field, if any. */
  async function assign(committee: string, rawEmail: string, title: LeaderTitle) {
    const email = normalizeEmail(rawEmail);
    if (!isStudentEmail(email)) return t("errors.studentEmail");
    const supabase = getSupabase()!;
    const { data, error: readError } = await supabase
      .from("leader_allowlist")
      .select("*")
      .eq("email", email)
      .maybeSingle();
    if (readError) return t("loadFailed");
    const existing = data as AllowlistEntry | null;
    if (existing) {
      // never narrow the access of someone who leads every committee from here
      if (!existing.committee_scope) return t("errors.leadsAll");
      if (
        existing.committee_scope === committee &&
        (existing.title === "co_head") === (title === "co_head")
      )
        return t("errors.alreadyLeads");
      const move = t("confirmMoveLeader", {
        email,
        from: roleName(existing.title, existing.committee_scope),
        to: roleName(title, committee),
      });
      if (!window.confirm(move)) return undefined;
    }
    const { error } = await supabase
      .from("leader_allowlist")
      .upsert({ email, title, committee_scope: committee });
    if (error) return t("saveFailed");
    setMessage({
      tone: "success",
      text: t("leaderAssigned", { email, role: roleName(title, committee) }),
    });
    await load();
    return undefined;
  }

  async function changeTitle(leader: CommitteeLeader, title: LeaderTitle) {
    const { error } = await getSupabase()!
      .from("leader_allowlist")
      .update({ title })
      .eq("email", leader.email);
    setMessage(
      error
        ? { tone: "error", text: t("saveFailed") }
        : {
            tone: "success",
            text: t("leaderAssigned", {
              email: leader.email,
              role: roleName(title, leader.committee),
            }),
          },
    );
    await load();
  }

  async function remove(leader: CommitteeLeader) {
    const question = t("confirmRemoveFromCommittee", {
      name: leader.full_name || leader.email,
      committee: trackName(leader.committee),
    });
    if (!window.confirm(question)) return;
    const { error } = await getSupabase()!
      .from("leader_allowlist")
      .delete()
      .eq("email", leader.email);
    setMessage(
      error
        ? { tone: "error", text: t("saveFailed") }
        : { tone: "success", text: t("leaderRemoved", { email: leader.email }) },
    );
    await load();
  }

  if (!leaders) {
    return message ? (
      <Notice tone={message.tone}>{message.text}</Notice>
    ) : (
      <Loading label={t("loading")} />
    );
  }
  const shown = scope ? tracks.filter((x) => x.slug === scope) : tracks;

  return (
    <div className="space-y-10">
      <section aria-labelledby="committees-title">
        <PanelHeading
          id="committees-title"
          title={t("committeesTitle")}
          subtitle={t(canManage ? "committeesText" : "committeeTeamText")}
        />
        {message && (
          <div className="mb-6">
            <Notice tone={message.tone}>{message.text}</Notice>
          </div>
        )}
        <ul className="grid gap-5 lg:grid-cols-2">
          {shown.map((track) => (
            <CommitteeCard
              key={track.slug}
              track={track}
              leaders={leaders.filter((x) => x.committee === track.slug)}
              candidates={candidates.filter((x) => x.track === track.slug)}
              photos={photos}
              canManage={canManage}
              onAssign={(email, title) => assign(track.slug, email, title)}
              onChangeTitle={changeTitle}
              onRemove={remove}
            />
          ))}
        </ul>
      </section>

      {canManage && (
        <section aria-labelledby="role-log-title">
          <PanelHeading id="role-log-title" title={t("roleLogTitle")} subtitle={t("roleLogText")} />
          {changes.length === 0 ? (
            <Empty icon="shield">{t("roleLogEmpty")}</Empty>
          ) : (
            <RoleLog changes={changes} roleName={roleName} />
          )}
        </section>
      )}
    </div>
  );
}

function CommitteeCard({
  track,
  leaders,
  candidates,
  photos,
  canManage,
  onAssign,
  onChangeTitle,
  onRemove,
}: {
  track: TrackOption;
  leaders: CommitteeLeader[];
  candidates: Candidate[];
  photos: LeaderPhoto[];
  canManage: boolean;
  onAssign: (email: string, title: LeaderTitle) => Promise<string | undefined>;
  onChangeTitle: (leader: CommitteeLeader, title: LeaderTitle) => Promise<void>;
  onRemove: (leader: CommitteeLeader) => Promise<void>;
}) {
  const t = useTranslations("Dashboard");
  const uid = useId();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    setBusy(true);
    const problem = await onAssign(
      String(form.get("email") ?? ""),
      String(form.get("title")) as LeaderTitle,
    );
    setBusy(false);
    setError(problem);
    if (problem) formEl.querySelector<HTMLElement>('[name="email"]')?.focus();
    else formEl.reset();
  }

  return (
    <li className="flex flex-col gap-5 rounded-2xl border border-t-4 border-ink/10 border-t-secondary bg-surface p-6 shadow-sm">
      <h3 className="text-xl font-bold">{track.name}</h3>

      {leaders.length === 0 ? (
        <p className="text-sm text-ink/60">{t("noCommitteeLeaders")}</p>
      ) : (
        <ul className="space-y-4">
          {leaders.map((leader) => {
            const name = leader.full_name || leader.email;
            const coHead = leader.title === "co_head";
            return (
              <li key={leader.email} className="flex flex-wrap items-center gap-3">
                <Avatar name={name} photo={photoOf(leader, photos)} className="size-12" />
                <div className="min-w-48 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {leader.member_id ? (
                      <MemberLink id={leader.member_id} name={name} />
                    ) : (
                      <span>{t("notSignedUp")}</span>
                    )}
                    <Badge tone={coHead ? "gold" : "navy"}>{t(coHead ? "coHead" : "head")}</Badge>
                  </p>
                  <a
                    href={`mailto:${leader.email}`}
                    dir="ltr"
                    className="text-sm break-all text-ink/60 underline-offset-4 hover:text-ink hover:underline"
                  >
                    {leader.email}
                  </a>
                </div>
                {canManage && (
                  <div className="flex gap-2 max-sm:ms-14">
                    <button
                      type="button"
                      onClick={() => onChangeTitle(leader, coHead ? "board" : "co_head")}
                      aria-label={t(coHead ? "makeHeadFor" : "makeCoHeadFor", { name })}
                      className="pressable rounded-full border border-ink/20 px-3 py-1 text-sm hover:bg-ink/5"
                    >
                      {t(coHead ? "makeHead" : "makeCoHead")}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(leader)}
                      aria-label={t("removeLeader", { email: leader.email })}
                      className="pressable rounded-full border border-accent/40 px-3 py-1 text-sm text-accent hover:bg-accent/10"
                    >
                      {t("remove")}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {canManage && (
        <form
          onSubmit={submit}
          onInput={() => error && setError(undefined)}
          noValidate
          aria-label={t("assignFor", { committee: track.name })}
          className="mt-auto flex flex-wrap items-start gap-3 rounded-2xl bg-ink/[0.03] p-4"
        >
          <Field label={t("memberEmail")} error={error} className="min-w-52 flex-1">
            {({ id, describedBy, invalid }) => (
              <>
                <input
                  id={id}
                  name="email"
                  type="email"
                  onInput={completeUniversityEmail}
                  dir="ltr"
                  list={`${uid}-members`}
                  autoComplete="off"
                  placeholder="8212345@horus.edu.eg"
                  aria-invalid={invalid}
                  aria-describedby={describedBy}
                  className={inputClass}
                />
                <datalist id={`${uid}-members`}>
                  {candidates.map((c) => (
                    <option key={c.email} value={c.email}>
                      {c.full_name}
                    </option>
                  ))}
                </datalist>
              </>
            )}
          </Field>
          <Field label={t("titleLabel")}>
            {({ id }) => (
              <select id={id} name="title" defaultValue="co_head" className={inputClass}>
                <option value="co_head">{t("coHead")}</option>
                <option value="board">{t("head")}</option>
              </select>
            )}
          </Field>
          <button
            type="submit"
            disabled={busy}
            className="shine mt-7 pressable rounded-full bg-secondary px-5 py-3 text-sm font-semibold text-primary hover:bg-secondary-600 disabled:opacity-70"
          >
            {t("addLeader")}
          </button>
        </form>
      )}
    </li>
  );
}

function RoleLog({
  changes,
  roleName,
}: {
  changes: RoleChange[];
  roleName: (title: string | null, committee: string | null) => string;
}) {
  const t = useTranslations("Dashboard");
  const locale = useLocale();
  return (
    <ul className="divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-surface">
      {changes.map((c) => {
        const values = {
          name: c.full_name || `⁦${c.email}⁩`,
          from: roleName(c.old_title, c.old_committee),
          to: roleName(c.new_title, c.new_committee),
        };
        return (
          <li
            key={c.id}
            className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3 text-sm"
          >
            <span className="flex-1 basis-64">{t(`roleLog.${c.action}`, values)}</span>
            <span className="text-ink/60">
              {t("roleLogBy", { name: c.changed_by_name || t("roleLogAdmin") })} ·{" "}
              {formatDay(c.changed_at, locale)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
