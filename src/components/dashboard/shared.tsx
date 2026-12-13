"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Profile, TaskStatus, WorkshopOption } from "@/lib/accounts";
import { boardRole } from "@/lib/board";
import { memberHref } from "@/lib/points";
import { cn } from "@/lib/utils";
import { Field, inputClass } from "@/components/account/Field";
import { CountUp } from "@/components/ui/CountUp";
import { Icon } from "@/components/ui/Icon";

export type TrackOption = { slug: string; name: string };
export type Message = { tone: "success" | "error"; text: string } | null;

/** A person's name that opens their page. */
export function MemberLink({ id, name }: { id: string; name: string }) {
  return (
    <Link href={memberHref(id)} className="underline-offset-4 hover:underline">
      <bdi>{name}</bdi>
    </Link>
  );
}

/** "Head of HR", "Head of Technology", "Member"… for anyone with an account. */
export function useRoleLabel(tracks: TrackOption[]) {
  const t = useTranslations("Dashboard");
  const locale = useLocale();
  return (p: Pick<Profile, "id" | "role" | "title" | "committee_scope">) => {
    if (p.role === "member") return t("roleMember");
    const board = boardRole(p.id, locale);
    if (board) return board;
    if (p.committee_scope) {
      const committee = tracks.find((x) => x.slug === p.committee_scope)?.name ?? p.committee_scope;
      return t(p.title === "co_head" ? "coHeadOf" : "headOf", { committee });
    }
    return p.title ? t(`titles.${p.title}`) : t("leader");
  };
}

/** The workshop the tab shows, in a card with the event icon. */
export function WorkshopPicker({
  workshops,
  value,
  onChange,
}: {
  workshops: WorkshopOption[];
  value: string;
  onChange: (slug: string) => void;
}) {
  const t = useTranslations("Dashboard");
  return (
    <div className="flex items-end gap-4 rounded-2xl border border-ink/10 bg-surface p-5 shadow-sm">
      <span className="hidden size-12 shrink-0 items-center justify-center rounded-xl bg-secondary/15 text-gold-ink sm:flex">
        <Icon name="calendar" className="size-6" />
      </span>
      <Field label={t("workshop")} className="max-w-xl flex-1">
        {({ id }) => (
          <select
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={inputClass}
          >
            {workshops.map((w) => (
              <option key={w.slug} value={w.slug}>
                {w.title}
              </option>
            ))}
          </select>
        )}
      </Field>
    </div>
  );
}

/** A heading with the red underline used across the site, sized for a dashboard panel. */
export function PanelHeading({
  id,
  title,
  subtitle,
  children,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 id={id} className="text-2xl font-extrabold sm:text-3xl">
          {title}
        </h2>
        <span className="mt-3 block h-1 w-12 rounded-full bg-accent" aria-hidden="true" />
        {subtitle && <p className="mt-3 max-w-2xl text-ink/70">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/**
 * Navy strip of big gold numbers, like the stats bar on the home page. Whole numbers count up;
 * `plain` shows a value as it is, for numbers that are not amounts, like a year (2026, not 2,026).
 */
export function StatTiles({
  stats,
}: {
  stats: { label: string; value: string; plain?: boolean }[];
}) {
  return (
    <dl className="relative grid grid-cols-2 gap-6 overflow-hidden rounded-2xl bg-band px-6 py-7 text-center text-white sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">
      <div
        aria-hidden="true"
        className="absolute -end-10 -top-16 size-40 rounded-full border-[14px] border-secondary/15"
      />
      {stats.map((s) => (
        <div key={s.label} className="relative">
          <dd className="font-display text-3xl font-extrabold text-secondary">
            {!s.plain && /^\d+$/.test(s.value) ? <CountUp value={Number(s.value)} /> : s.value}
          </dd>
          <dt className="mt-1 text-xs tracking-wider text-white/70 uppercase">{s.label}</dt>
        </div>
      ))}
    </dl>
  );
}

export function ProgressBar({
  done,
  total,
  label,
  compact = false,
}: {
  done: number;
  total: number;
  label: string;
  /** a slim bar without the label row, for table cells */
  compact?: boolean;
}) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  const bar = (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total || 1}
      aria-valuenow={done}
      aria-valuetext={`${done} / ${total}`}
      className={cn("overflow-hidden rounded-full bg-ink/10", compact ? "h-1.5" : "h-3")}
    >
      <div
        className="h-full rounded-full bg-linear-to-r from-secondary to-secondary-600 transition-[width] duration-500 motion-safe:animate-fill rtl:bg-linear-to-l"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
  if (compact) return bar;
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm">
        <span className="font-semibold">{label}</span>
        <span className="font-semibold text-gold-ink">{pct}%</span>
      </div>
      {bar}
    </div>
  );
}

const statusTone: Record<TaskStatus, string> = {
  todo: "bg-ink/5 text-ink/70",
  in_progress: "bg-secondary/15 text-gold-ink",
  done: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
};

/** The colour of a task card's edge for each status. */
export const statusEdge: Record<TaskStatus, string> = {
  todo: "border-s-ink/15",
  in_progress: "border-s-secondary",
  done: "border-s-emerald-500",
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  const t = useTranslations("Dashboard.status");
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        statusTone[status],
      )}
    >
      {status === "done" && <Icon name="check" className="size-3 motion-safe:animate-pop" />}
      {t(status)}
    </span>
  );
}

export function formatDay(date: string | null, locale: string) {
  if (!date) return null;
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export function Empty({ children, icon = "spark" }: { children: React.ReactNode; icon?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-ink/20 bg-surface/50 p-10 text-center text-ink/60">
      <span className="flex size-12 items-center justify-center rounded-full bg-secondary/15 text-gold-ink">
        <Icon name={icon} className="size-6" />
      </span>
      <p>{children}</p>
    </div>
  );
}

/** Initials in a gold circle. */
export function Avatar({
  name,
  photo,
  className,
}: {
  name: string;
  /** a picture in /public, shown instead of the initials */
  photo?: string;
  className?: string;
}) {
  if (photo) {
    return (
      <Image
        src={photo}
        alt=""
        width={320}
        height={320}
        sizes="48px"
        className={cn("shrink-0 rounded-full object-cover", className)}
      />
    );
  }
  const initials = name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-secondary font-display font-extrabold text-primary",
        className,
      )}
    >
      {initials}
    </span>
  );
}
