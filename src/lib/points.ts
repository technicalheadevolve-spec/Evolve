/** Points types and helpers. The rules live in supabase/migrations/0007_points.sql. */
import type { LeaderTitle, Role } from "@/lib/accounts";

export const pointKinds = ["event_attended", "task_approved", "competition", "other"] as const;
export type PointKind = (typeof pointKinds)[number];

/** What a kind is worth. With max_points, the leader picks an amount between the two. */
export type PointRule = { kind: PointKind; points: number; max_points: number | null };

/** One row of the ledger. A correction has a negative amount and names the award it undoes. */
export type PointEntry = {
  id: number;
  member_id: string;
  amount: number;
  kind: PointKind;
  /** the event's slug or the task's id */
  source_id: string | null;
  reason: string | null;
  reverses: number | null;
  created_by_name: string | null;
  created_at: string;
  /** joined in for the leaders' list */
  profiles?: { full_name: string; email: string } | null;
};

/** Someone on an event's list, from the event_roster() database function. */
export type RosterEntry = {
  member_id: string;
  full_name: string | null;
  email: string;
  student_id: string | null;
  track: string | null;
  going: boolean;
  attended: boolean;
};

/** What a person's page shows, from the member_card() database function. */
export type MemberCard = {
  id: string;
  full_name: string | null;
  track: string | null;
  role: Role;
  title: LeaderTitle | null;
  committee_scope: string | null;
  /** staff accounts don't collect points */
  student: boolean;
  hidden: boolean;
  joined: string;
  points: number;
  by_kind: Partial<Record<PointKind, number>>;
  /** event slugs */
  attended: string[];
  workshops: string[];
};

export type BoardPeriod = "all" | "month" | "last_month";

export type BoardPerson = {
  id: string;
  full_name: string | null;
  track: string | null;
  points: number;
  /** people with the same points share a place */
  place: number;
  /** false when they hid their page */
  page: boolean;
};

/** One leaderboard, from the leaderboard() database function (0009_leaderboard.sql). */
export type Board = {
  /** how many people are on it; `people` holds the first 50 */
  total: number;
  people: BoardPerson[];
  /** the caller's own place, even when hidden or further down; null without points */
  me: { points: number; listed: boolean; place: number; behind: number | null } | null;
};

/** The awards that still count: not corrections, and not taken back by one. */
export function activeAwards<T extends Pick<PointEntry, "id" | "reverses">>(entries: T[]) {
  const undone = new Set(entries.map((e) => e.reverses));
  return entries.filter((e) => e.reverses === null && !undone.has(e.id));
}

const knownErrors = [
  "own_points",
  "member_not_found",
  "already_awarded",
  "already_reversed",
  "not_done",
  "bad_amount",
  "reason_needed",
  "not_allowed",
  "unknown_event",
  "not_started",
] as const;

/** The message key (Points.errors.*) for an error raised by the points functions. */
export const pointsErrorKey = (error: { message: string }) =>
  knownErrors.find((k) => error.message.includes(k)) ?? "unknown";

/** A person's page. */
export const memberHref = (id: string) => `/member?id=${id}`;
