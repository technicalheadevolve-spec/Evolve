"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import type { TrackRequest } from "@/lib/accounts";
import { Notice } from "@/components/account/Field";
import { Badge } from "@/components/ui/Badge";
import { MemberLink, Avatar, Empty, PanelHeading, formatDay, type TrackOption } from "./shared";
import { Loading } from "@/components/brand/Loading";

/**
 * Committee change requests a leader can see: members asking to join their committee (which they
 * approve or reject) and members asking to leave it (decided by the other committee's head).
 * The database decides who may see and decide each request.
 */
export function LeaderRequests({ tracks, scope }: { tracks: TrackOption[]; scope: string | null }) {
  const t = useTranslations("Dashboard");
  const locale = useLocale();
  const [requests, setRequests] = useState<TrackRequest[] | null>(null);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const name = (slug: string | null) =>
    slug ? (tracks.find((x) => x.slug === slug)?.name ?? slug) : t("noCommittee");
  const canDecide = (r: TrackRequest) => !scope || r.to_track === scope;

  const load = useCallback(async () => {
    const { data, error } = await getSupabase()!
      .from("track_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(60);
    if (error) setMessage({ tone: "error", text: t("loadFailed") });
    else setRequests((data ?? []) as TrackRequest[]);
  }, [t]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function decide(r: TrackRequest, approve: boolean) {
    setBusyId(r.id);
    const { error } = await getSupabase()!.rpc("decide_track_request", {
      request: r.id,
      approve,
    });
    setBusyId(null);
    const who = r.member_name || r.member_email || "";
    setMessage(
      error
        ? { tone: "error", text: t("saveFailed") }
        : approve
          ? { tone: "success", text: t("approved", { name: who, committee: name(r.to_track) }) }
          : { tone: "success", text: t("rejected") },
    );
    await load();
  }

  if (!requests) return <Loading label={t("loading")} />;
  const open = requests.filter((r) => r.status === "pending");
  const decided = requests.filter((r) => r.status !== "pending").slice(0, 10);

  return (
    <div className="space-y-8">
      <section aria-labelledby="requests-title">
        <PanelHeading id="requests-title" title={t("requestsTitle")} subtitle={t("requestsText")} />
        {message && (
          <div className="mb-4">
            <Notice tone={message.tone}>{message.text}</Notice>
          </div>
        )}
        {open.length === 0 ? (
          <Empty icon="users">{t("noRequests")}</Empty>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {open.map((r) => {
              const who = r.member_name || r.member_email || "—";
              return (
                <li
                  key={r.id}
                  className="flex flex-col gap-4 rounded-2xl border border-s-4 border-ink/10 border-s-secondary bg-surface p-5 shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <Avatar name={who} className="size-11" />
                    <div className="min-w-0">
                      <p className="font-bold">
                        <MemberLink id={r.member_id} name={who} />
                      </p>
                      <p dir="ltr" className="text-start text-sm break-all text-ink/60">
                        {[r.student_id, r.member_email].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <span className="ms-auto text-xs whitespace-nowrap text-ink/50">
                      {formatDay(r.created_at, locale)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="muted">{name(r.from_track)}</Badge>
                    <span aria-hidden="true" className="text-gold-ink">
                      <span className="rtl:hidden">→</span>
                      <span className="hidden rtl:inline">←</span>
                    </span>
                    <span className="sr-only">{t("moveTo")}</span>
                    <Badge tone="gold">{name(r.to_track)}</Badge>
                  </div>
                  {r.reason && (
                    <p className="rounded-xl bg-ink/[0.03] px-4 py-3 text-sm whitespace-pre-line text-ink/80">
                      {r.reason}
                    </p>
                  )}
                  {canDecide(r) ? (
                    <div className="mt-auto flex gap-2">
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => decide(r, true)}
                        aria-label={t("approveFor", { name: who })}
                        className="shine pressable rounded-full bg-secondary px-5 py-2 text-sm font-semibold text-primary hover:bg-secondary-600 disabled:opacity-70"
                      >
                        {t("approve")}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => decide(r, false)}
                        aria-label={t("rejectFor", { name: who })}
                        className="pressable rounded-full border border-accent/40 px-5 py-2 text-sm text-accent hover:bg-accent/10 disabled:opacity-70"
                      >
                        {t("reject")}
                      </button>
                    </div>
                  ) : (
                    <p className="mt-auto text-sm text-ink/60">
                      {t("leavingNote", { committee: name(r.to_track) })}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {decided.length > 0 && (
        <section aria-labelledby="requests-history-title">
          <h3 id="requests-history-title" className="mb-3 text-lg font-bold">
            {t("history")}
          </h3>
          <ul className="divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-surface">
            {decided.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm"
              >
                <span className="font-semibold">
                  <MemberLink id={r.member_id} name={r.member_name || r.member_email || "—"} />
                </span>
                <span className="text-ink/60">
                  {name(r.from_track)} <span className="rtl:hidden">→</span>
                  <span className="hidden rtl:inline">←</span> {name(r.to_track)}
                </span>
                <Badge tone={r.status === "approved" ? "gold" : "red"} className="ms-auto">
                  {t(r.status === "approved" ? "statusApproved" : "statusRejected")}
                </Badge>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
