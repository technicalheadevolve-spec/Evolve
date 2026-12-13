/**
 * Account rules shared by the sign-up form and the dashboard.
 * The database enforces the same rules (supabase/migrations/0001_accounts.sql): keep them in sync.
 */

import type { SiteEvent } from "@/lib/events";

export const UNIVERSITY_DOMAIN = "horus.edu.eg";

const horusEmail = /^[a-z0-9._%+-]+@horus\.edu\.eg$/;
const studentEmail = /^82[0-9]{5,6}@horus\.edu\.eg$/;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Student address: 82 followed by 5 or 6 digits. */
export const isStudentEmail = (email: string) => studentEmail.test(normalizeEmail(email));

/**
 * An address that can sign up: a student address, or a staff-style @horus.edu.eg address
 * (one with letters, like name@horus.edu.eg). A mistyped student number such as 821234@ is
 * refused instead of being treated as staff.
 */
export const isHorusEmail = (email: string) => {
  const e = normalizeEmail(email);
  return isStudentEmail(e) || (horusEmail.test(e) && /[a-z]/.test(e.split("@")[0]));
};

/**
 * The account a new sign-up gets. Staff-style addresses are leaders (Supervision, Executive
 * Board Advisors); students are members unless a leader adds them to the Board list.
 */
export const defaultRole = (email: string): Role => (isStudentEmail(email) ? "member" : "leader");

export const studentIdFromEmail = (email: string) =>
  isStudentEmail(email) ? normalizeEmail(email).split("@")[0] : null;

export const MIN_PASSWORD = 8;

export type Role = "leader" | "member";
export type LeaderTitle = "supervisor" | "advisor" | "head_of_tech" | "board" | "co_head";
export type TaskStatus = "todo" | "in_progress" | "done";
export const taskStatuses: TaskStatus[] = ["todo", "in_progress", "done"];
/** Roles set on the Leaders tab. Co-heads belong to a committee: the Committees tab assigns them. */
export const leaderTitles: LeaderTitle[] = ["supervisor", "advisor", "head_of_tech", "board"];

/** A head or co-head of one committee, from the committee_team() database function. */
export type CommitteeLeader = {
  committee: string;
  email: string;
  /** null until they sign up */
  member_id: string | null;
  full_name: string | null;
  title: LeaderTitle;
};

/** One line of the role log, written by the database on every role change. */
export type RoleChange = {
  id: number;
  email: string;
  full_name: string | null;
  action: "added" | "changed" | "removed";
  old_title: LeaderTitle | null;
  new_title: LeaderTitle | null;
  old_committee: string | null;
  new_committee: string | null;
  /** null when the change was made in the Supabase dashboard */
  changed_by_name: string | null;
  changed_at: string;
};

/** A member's request to move to another committee, decided by that committee's head. */
export type TrackRequest = {
  id: string;
  member_id: string;
  member_name: string | null;
  member_email: string | null;
  student_id: string | null;
  from_track: string | null;
  to_track: string;
  reason: string | null;
  status: "pending" | "approved" | "rejected";
  decided_at: string | null;
  created_at: string;
};

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  student_id: string | null;
  track: string | null;
  role: Role;
  title: LeaderTitle | null;
  /** For a leader: the one committee they lead, or null for every committee. */
  committee_scope: string | null;
  /** false when they hid their page from other members */
  public_profile?: boolean;
  /** false when they took their name off the leaderboard */
  on_leaderboard?: boolean;
  created_at: string;
};

export type Task = {
  id: string;
  event_slug: string;
  title: string;
  description: string;
  due_on: string | null;
  /** The committee the task is for, or null for everyone in the workshop. */
  track: string | null;
  created_by: string | null;
  created_at: string;
};

export type Submission = {
  task_id: string;
  member_id: string;
  status: TaskStatus;
  link: string | null;
  note: string | null;
  updated_at: string;
};

export type AllowlistEntry = {
  email: string;
  title: LeaderTitle;
  committee_scope: string | null;
  added_at: string;
};

/** An event of the site, for the dashboard's lists. */
export type EventOption = Pick<SiteEvent, "slug" | "href" | "title" | "date" | "type">;

/** A workshop that tasks can belong to: events of type "workshop". */
export type WorkshopOption = EventOption;

/**
 * For an email field's onInput: typing "@" fills in the university domain, so "8212345@"
 * becomes "8212345@horus.edu.eg". Only when the "@" was just typed at the end and is the
 * only one, so deleting, pasting or fixing an address later is left alone.
 */
export function completeUniversityEmail(e: React.FormEvent<HTMLInputElement>) {
  const input = e.currentTarget;
  const { inputType } = e.nativeEvent as InputEvent;
  if (!inputType?.startsWith("insert") || inputType === "insertFromPaste") return;
  const value = input.value;
  if (value.indexOf("@") !== value.length - 1 || value.length < 2) return;
  input.value = value + UNIVERSITY_DOMAIN;
}
