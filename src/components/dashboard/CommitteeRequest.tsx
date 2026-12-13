"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import type { Profile, TrackRequest } from "@/lib/accounts";
import { Field, Notice, inputClass } from "@/components/account/Field";
import { Icon } from "@/components/ui/Icon";
import type { TrackOption } from "./shared";
import { Loading } from "@/components/brand/Loading";

/**
 * A member's committee is chosen once; to move they send a request here, which the head of the
 * committee they want to join approves or rejects (the database enforces both rules).
 */
export function CommitteeRequest({
  profile,
  tracks,
  onChanged,
}: {
  profile: Profile;
  tracks: TrackOption[];
  onChanged: () => Promise<void>;
}) {
  const t = useTranslations("Dashboard");
  const [latest, setLatest] = useState<TrackRequest | null | undefined>(undefined);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const name = (slug: string | null) =>
    slug ? (tracks.find((x) => x.slug === slug)?.name ?? slug) : t("noCommittee");

  const load = useCallback(async () => {
    const { data, error } = await getSupabase()!
      .from("track_requests")
      .select("*")
      .eq("member_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(1);
    if (error) {
      setMessage({ tone: "error", text: t("loadFailed") });
      return;
    }
    const row = ((data ?? []) as TrackRequest[])[0] ?? null;
    setLatest(row);
    // an approval moved this member: refresh the profile so the new committee shows
    if (row?.status === "approved" && row.to_track !== profile.track) await onChanged();
  }, [profile.id, profile.track, onChanged, t]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const to_track = String(form.get("to") ?? "");
    const reason = String(form.get("reason") ?? "").trim() || null;
    if (!to_track) return;
    setBusy(true);
    const { error } = await getSupabase()!.from("track_requests").insert({ to_track, reason });
    setBusy(false);
    setMessage(
      error
        ? { tone: "error", text: t("saveFailed") }
        : { tone: "success", text: t("requestSent") },
    );
    await load();
  }

  async function cancel(request: TrackRequest) {
    const { error } = await getSupabase()!.from("track_requests").delete().eq("id", request.id);
    setMessage(
      error
        ? { tone: "error", text: t("saveFailed") }
        : { tone: "success", text: t("requestCancelled") },
    );
    await load();
  }

  const pending = latest?.status === "pending" ? latest : null;
  const decided = latest && latest.status !== "pending" ? latest : null;

  return (
    <section
      aria-labelledby="change-committee-title"
      className="rounded-2xl border border-ink/10 bg-surface p-6 shadow-sm sm:p-8"
    >
      <h3 id="change-committee-title" className="flex items-center gap-2 text-xl font-extrabold">
        <Icon name="arrow" className="size-5 text-gold-ink rtl:-scale-x-100" />
        {t("changeTitle")}
      </h3>
      <p className="mt-2 text-sm text-ink/70">{t("changeText")}</p>

      <div className="mt-5 space-y-4">
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        {decided && !message && (
          <Notice tone={decided.status === "approved" ? "success" : "info"}>
            {t(decided.status === "approved" ? "requestApproved" : "requestRejected", {
              committee: name(decided.to_track),
            })}
          </Notice>
        )}

        {latest === undefined ? (
          <Loading label={t("loading")} />
        ) : pending ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary/10 p-4">
            <p className="font-medium">
              {t("requestPending", { committee: name(pending.to_track) })}
            </p>
            <button
              type="button"
              onClick={() => cancel(pending)}
              className="pressable rounded-full border border-ink/20 px-4 py-1.5 text-sm hover:bg-ink/5"
            >
              {t("cancelRequest")}
            </button>
          </div>
        ) : (
          <form onSubmit={send} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <Field label={t("moveTo")}>
              {({ id }) => (
                <select id={id} name="to" required className={inputClass}>
                  {tracks
                    .filter((tr) => tr.slug !== profile.track)
                    .map((tr) => (
                      <option key={tr.slug} value={tr.slug}>
                        {tr.name}
                      </option>
                    ))}
                </select>
              )}
            </Field>
            <Field label={t("reason")}>
              {({ id }) => <input id={id} name="reason" maxLength={500} className={inputClass} />}
            </Field>
            <button
              type="submit"
              disabled={busy}
              aria-busy={busy}
              className="shine pressable rounded-full bg-secondary px-6 py-3 text-sm font-semibold text-primary hover:bg-secondary-600 disabled:opacity-70"
            >
              {busy ? t("saving") : t("sendRequest")}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
