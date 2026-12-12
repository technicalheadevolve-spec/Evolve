"use client";

import { useTranslations } from "next-intl";
import { motion } from "motion/react";
import type { BoardPerson } from "@/lib/points";
import { cn } from "@/lib/utils";
import { Avatar, type TrackOption } from "@/components/dashboard/shared";
import { PersonName } from "./PersonName";

// First place stands in the middle; in the page's order it still comes first.
const spots = [
  { order: "order-2", step: "h-36 bg-secondary text-primary", delay: 0.5 },
  { order: "order-1", step: "h-24 bg-white/20 text-white", delay: 0.25 },
  { order: "order-3", step: "h-16 bg-white/10 text-white", delay: 0 },
];

/** The first three on a podium. The steps rise once, third place first. */
export function Podium({
  people,
  tracks,
  selfId,
}: {
  people: BoardPerson[];
  tracks: TrackOption[];
  selfId: string;
}) {
  const t = useTranslations("Leaderboard");
  return (
    <ol
      aria-label={t("podium")}
      className="flex items-end justify-center gap-2 overflow-hidden rounded-2xl bg-band px-3 pt-8 text-center text-white sm:gap-4 sm:px-8"
    >
      {people.map((p, i) => {
        const spot = spots[i];
        return (
          <li key={p.id} className={cn("max-w-56 min-w-0 flex-1", spot.order)}>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: spot.delay + 0.2, duration: 0.35, ease: "easeOut" }}
              className="pb-4"
            >
              <Avatar
                name={p.full_name ?? "—"}
                className={cn(
                  "mx-auto",
                  i === 0
                    ? "size-16 text-xl sm:size-20 sm:text-2xl"
                    : "size-12 text-base sm:size-14",
                )}
              />
              <p className="mt-3 text-sm leading-snug font-bold break-words sm:text-base">
                <PersonName person={p} selfId={selfId} />
              </p>
              <p className="mt-0.5 text-xs text-white/75 sm:text-sm">
                {tracks.find((x) => x.slug === p.track)?.name ?? t("noCommittee")}
              </p>
            </motion.div>
            <div className="overflow-hidden">
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                transition={{ delay: spot.delay, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className={cn("flex flex-col items-center justify-center rounded-t-xl", spot.step)}
              >
                <span
                  className={cn("font-display font-extrabold", i === 0 ? "text-4xl" : "text-2xl")}
                >
                  <span className="sr-only">{t("place")} </span>
                  {p.place}
                </span>
                <span className="text-sm font-bold">{t("pointsCount", { points: p.points })}</span>
              </motion.div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
