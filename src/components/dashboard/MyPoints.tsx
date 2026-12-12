"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import type { EventOption, Profile } from "@/lib/accounts";
import { memberHref, pointKinds, type PointEntry, type PointRule } from "@/lib/points";
import { Notice } from "@/components/account/Field";
import { Button } from "@/components/ui/Button";
import { Empty, PanelHeading } from "./shared";
import { PointsHistory } from "./PointsHistory";

/** The signed-in person's points: total, how to earn them, every award, and who sees their page. */
export function MyPoints({
  profile,
  events,
  onSaved,
}: {
  profile: Profile;
  events: EventOption[];
  onSaved: () => Promise<void>;
}) {
  const t = useTranslations("Points");
  const td = useTranslations("Dashboard");
  const [data, setData] = useState<{
    total: number;
    entries: PointEntry[];
    rules: PointRule[];
  } | null>(null);
  const [failed, setFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const load = useCallback(async () => {
    const supabase = getSupabase()!;
    const [ledger, sum, rules] = await Promise.all([
      supabase
        .from("points_ledger")
        .select("*")
        .eq("member_id", profile.id)
        .order("id", { ascending: false })
        .limit(200),
      supabase.from("member_points").select("total").eq("member_id", profile.id).maybeSingle(),
      supabase.from("point_rules").select("kind, points, max_points"),
    ]);
    if (ledger.error || sum.error || rules.error) {
      setFailed(true);
      return;
    }
    setFailed(false);
    setData({
      total: (sum.data as { total: number } | null)?.total ?? 0,
      entries: (ledger.data ?? []) as PointEntry[],
      rules: (rules.data ?? []) as PointRule[],
    });
  }, [profile.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function save(choice: Pick<Profile, "public_profile" | "on_leaderboard">) {
    const { error } = await getSupabase()!.from("profiles").update(choice).eq("id", profile.id);
    setSaveFailed(Boolean(error));
    await onSaved();
  }

  if (failed) return <Notice tone="error">{td("loadFailed")}</Notice>;
  if (!data) return <p role="status">{td("loading")}</p>;

  return (
    <div className="space-y-12">
      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <div className="flex flex-col items-center justify-center rounded-2xl bg-band p-8 text-center text-white">
          <p className="font-display text-6xl font-extrabold text-secondary">{data.total}</p>
          <p className="mt-1 text-white/80">{t("total")}</p>
          <Button href={memberHref(profile.id)} variant="ghost-light" className="mt-6">
            {t("mine.openPage")}
          </Button>
        </div>
        <section
          aria-labelledby="earn-title"
          className="rounded-2xl border border-ink/10 bg-surface p-6 shadow-sm"
        >
          <h2 id="earn-title" className="text-xl font-bold">
            {t("mine.earn")}
          </h2>
          <dl className="mt-4 divide-y divide-ink/10">
            {pointKinds.map((kind) => {
              const rule = data.rules.find((r) => r.kind === kind);
              // "other" has no fixed meaning, so it isn't something to aim for
              if (!rule || kind === "other") return null;
              return (
                <div key={kind} className="flex items-baseline justify-between gap-4 py-3">
                  <dt>{t(`mine.how.${kind}`)}</dt>
                  <dd
                    dir="ltr"
                    className="shrink-0 font-display text-lg font-extrabold text-gold-ink"
                  >
                    {rule.max_points === null ? rule.points : `${rule.points}–${rule.max_points}`}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      </div>

      <section aria-labelledby="my-points-title">
        <PanelHeading id="my-points-title" title={t("mine.history")} />
        {data.entries.length === 0 ? (
          <Empty icon="star">{t("mine.empty")}</Empty>
        ) : (
          <PointsHistory entries={data.entries} events={events} />
        )}
      </section>

      {/* supervisors and advisors are never shown to members, so they have nothing to choose */}
      {profile.title !== "supervisor" && profile.title !== "advisor" && (
        <section aria-labelledby="privacy-title">
          <PanelHeading id="privacy-title" title={t("mine.privacy")} />
          {saveFailed && (
            <div className="mb-4">
              <Notice tone="error">{td("saveFailed")}</Notice>
            </div>
          )}
          <div className="max-w-2xl divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-surface">
            <Switch
              label={t("mine.visible")}
              hint={t("mine.visibleHint")}
              checked={profile.public_profile ?? true}
              onChange={(on) => save({ public_profile: on })}
            />
            <Switch
              label={t("mine.listed")}
              hint={t("mine.listedHint")}
              checked={profile.on_leaderboard ?? true}
              onChange={(on) => save({ on_leaderboard: on })}
            />
          </div>
        </section>
      )}
    </div>
  );
}

function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3 p-5">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-describedby={`${id}-hint`}
        className="mt-1 size-5 shrink-0 accent-secondary"
      />
      <div>
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <p id={`${id}-hint`} className="mt-1 text-sm text-ink/70">
          {hint}
        </p>
      </div>
    </div>
  );
}
