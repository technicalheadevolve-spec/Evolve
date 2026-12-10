"use client";

import { useTranslations } from "next-intl";
import type { TaskStatus, WorkshopOption } from "@/lib/accounts";
import { cn } from "@/lib/utils";
import { Field, inputClass } from "@/components/account/Field";

export type TrackOption = { slug: string; name: string };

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
    <Field label={t("workshop")} className="max-w-md">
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
  );
}

export function ProgressBar({
  done,
  total,
  label,
}: {
  done: number;
  total: number;
  label: string;
}) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="font-semibold">{label}</span>
        <span className="text-ink/70">
          {done}/{total}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total || 1}
        aria-valuenow={done}
        aria-valuetext={`${done} / ${total}`}
        className="h-2.5 overflow-hidden rounded-full bg-ink/10"
      >
        <div
          className="h-full rounded-full bg-secondary transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

const statusTone: Record<TaskStatus, string> = {
  todo: "bg-ink/5 text-ink/70",
  in_progress: "bg-secondary/15 text-gold-ink",
  done: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  const t = useTranslations("Dashboard.status");
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
        statusTone[status],
      )}
    >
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

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-ink/20 p-8 text-center text-ink/60">
      {children}
    </p>
  );
}
