"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { MotionConfig, motion } from "motion/react";
import { accountsEnabled, getSupabase } from "@/lib/supabase";
import type { Board, BoardPeriod } from "@/lib/points";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/account/AuthProvider";
import { Field, Notice, inputClass } from "@/components/account/Field";
import { Tabs } from "@/components/dashboard/Tabs";
import { Avatar, Empty, type TrackOption } from "@/components/dashboard/shared";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { PersonName } from "./PersonName";
import { Podium } from "./Podium";

const periods: { key: BoardPeriod; icon: string }[] = [
  { key: "all", icon: "star" },
  { key: "month", icon: "calendar" },
  { key: "last_month", icon: "clock" },
];

/**
 * Students ranked by points, for signed-in people. The database decides who is on it: never
 * staff, and never someone who took their name off.
 */
export function Leaderboard({ tracks }: { tracks: TrackOption[] }) {
  const t = useTranslations("Leaderboard");
  const ta = useTranslations("Account");
  const { ready, session } = useAuth();
  const [period, setPeriod] = useState<BoardPeriod>("all");
  const [track, setTrack] = useState("");
  // the last board stays on screen while the next one loads, so rows can move to their new place
  const [loaded, setLoaded] = useState<{ key: string; board: Board | null } | null>(null);
  const key = `${period}/${track}`;
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    (async () => {
      const { data, error } = await getSupabase()!.rpc("leaderboard", {
        period,
        only_track: track || null,
      });
      if (active)
        setLoaded({ key: `${period}/${track}`, board: error ? null : (data as Board | null) });
    })();
    return () => {
      active = false;
    };
  }, [userId, period, track]);

  let body: React.ReactNode;
  if (!accountsEnabled) body = <Notice tone="info">{ta("notConfigured")}</Notice>;
  else if (!ready) body = <p role="status">{ta("loading")}</p>;
  else if (!userId)
    body = (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink/10 bg-surface p-6">
        <p className="font-medium">{t("signIn")}</p>
        <Button href="/account/signin?next=%2Fleaderboard">{ta("signInLink")}</Button>
      </div>
    );

  if (body) {
    return (
      <>
        <PageHeader title={t("title")} subtitle={t("subtitle")} />
        <section className="py-12">
          <div className="container-page">{body}</div>
        </section>
      </>
    );
  }

  const board = loaded?.board;
  const stale = loaded?.key !== key;

  return (
    <>
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <section className="pb-16">
        <div className="container-page">
          <Tabs
            label={t("periods")}
            selected={period}
            onSelect={setPeriod}
            tabs={periods.map((p) => ({ ...p, label: t(`period.${p.key}`) }))}
          >
            <Field label={t("committee")} className="mb-8 max-w-sm">
              {({ id }) => (
                <select
                  id={id}
                  value={track}
                  onChange={(e) => setTrack(e.target.value)}
                  className={inputClass}
                >
                  <option value="">{t("everyone")}</option>
                  {tracks.map((tr) => (
                    <option key={tr.slug} value={tr.slug}>
                      {tr.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            {!loaded ? (
              <p role="status">{ta("loading")}</p>
            ) : !board ? (
              <Notice tone="error">{t("failed")}</Notice>
            ) : (
              <MotionConfig reducedMotion="user">
                <div
                  aria-busy={stale}
                  className={cn("space-y-8 transition-opacity", stale && "opacity-60")}
                >
                  {board.me && <MyPlace me={board.me} />}
                  {board.people.length === 0 ? (
                    <Empty icon="star">{t(`empty.${period === "all" ? "all" : "month"}`)}</Empty>
                  ) : (
                    <>
                      {/* a new board is a new ceremony */}
                      <Podium
                        key={loaded.key}
                        people={board.people.slice(0, 3)}
                        tracks={tracks}
                        selfId={userId!}
                      />
                      <Rest people={board.people.slice(3)} tracks={tracks} selfId={userId!} />
                      <p role="status" className="text-sm text-ink/70">
                        {t("count", { shown: board.people.length, total: board.total })}
                      </p>
                    </>
                  )}
                </div>
              </MotionConfig>
            )}
          </Tabs>
        </div>
      </section>
    </>
  );
}

/** The signed-in person's own place, wherever they are in the list. */
function MyPlace({ me }: { me: NonNullable<Board["me"]> }) {
  const t = useTranslations("Leaderboard");
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border-2 border-secondary bg-secondary/10 p-5">
      <p className="font-display text-4xl font-extrabold text-gold-ink">
        <span className="sr-only">{t("yourPlace")} </span>
        {me.place}
      </p>
      <div className="min-w-48 flex-1">
        <p className="text-lg font-bold">{t("me.points", { points: me.points })}</p>
        <p className="text-sm text-ink/80">
          {!me.listed
            ? t("me.hidden")
            : me.behind
              ? t("me.behind", { points: me.behind })
              : t("me.top")}
        </p>
      </div>
      <Button href="/dashboard?tab=points" variant="outline" className="py-2">
        {t("me.open")}
      </Button>
    </div>
  );
}

/** Everyone after the podium. */
function Rest({
  people,
  tracks,
  selfId,
}: {
  people: Board["people"];
  tracks: TrackOption[];
  selfId: string;
}) {
  const t = useTranslations("Leaderboard");
  if (people.length === 0) return null;
  return (
    <ol
      aria-label={t("rest")}
      className="divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10 bg-surface"
    >
      {people.map((p) => (
        <motion.li
          key={p.id}
          layout="position"
          transition={{ type: "spring", stiffness: 400, damping: 40 }}
          className={cn(
            "flex items-center gap-4 px-4 py-3.5 sm:px-5",
            p.id === selfId && "bg-secondary/10",
          )}
        >
          <span className="w-8 shrink-0 text-center font-display text-lg font-extrabold text-ink/70 tabular-nums">
            {p.place}
          </span>
          <Avatar name={p.full_name ?? "—"} className="size-10 text-sm" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              <PersonName person={p} selfId={selfId} />
            </p>
            <p className="text-sm text-ink/70">
              {tracks.find((x) => x.slug === p.track)?.name ?? t("noCommittee")}
            </p>
          </div>
          <span className="shrink-0 font-display text-lg font-extrabold text-gold-ink tabular-nums">
            {p.points}
            <span className="sr-only"> {t("points")}</span>
          </span>
        </motion.li>
      ))}
    </ol>
  );
}
