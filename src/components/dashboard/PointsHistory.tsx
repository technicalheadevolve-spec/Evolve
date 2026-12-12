"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { EventOption } from "@/lib/accounts";
import { activeAwards, type PointEntry } from "@/lib/points";
import { cn } from "@/lib/utils";
import { Field, SubmitButton, inputClass } from "@/components/account/Field";
import { MemberLink, formatDay } from "./shared";

/** Ledger rows, newest first. With onReverse, awards that still count can be taken back. */
export function PointsHistory({
  entries,
  events,
  showMember = false,
  selfId,
  onReverse,
  className,
}: {
  entries: PointEntry[];
  events: EventOption[];
  showMember?: boolean;
  selfId?: string;
  onReverse?: (entry: PointEntry, reason: string) => Promise<boolean>;
  className?: string;
}) {
  const t = useTranslations("Points");
  const locale = useLocale();
  const [open, setOpen] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const active = new Set(activeAwards(entries).map((e) => e.id));

  const describe = (e: PointEntry): string => {
    if (e.reverses) {
      // a correction is described by the award it cancels
      const award = entries.find((x) => x.id === e.reverses);
      return t("history.takenBack", { what: award ? describe(award) : t(`kinds.${e.kind}`) });
    }
    const detail =
      e.kind === "event_attended"
        ? (events.find((x) => x.slug === e.source_id)?.title ?? e.source_id)
        : e.reason;
    return [t(`kinds.${e.kind}`), detail].filter(Boolean).join(": ");
  };

  async function submit(ev: React.FormEvent<HTMLFormElement>, entry: PointEntry) {
    ev.preventDefault();
    const reason = String(new FormData(ev.currentTarget).get("reason") ?? "");
    setBusy(true);
    const ok = await onReverse!(entry, reason);
    setBusy(false);
    if (ok) setOpen(null);
  }

  return (
    <ul
      className={cn(
        "divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-surface shadow-sm",
        className,
      )}
    >
      {entries.map((e) => {
        const name = e.profiles?.full_name || e.profiles?.email || "—";
        return (
          <li key={e.id} className="px-5 py-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {/* dir on the inner span keeps the sign before the number; the column stays aligned */}
              <span
                className={cn(
                  "w-14 shrink-0 font-display text-lg font-extrabold tabular-nums",
                  e.amount > 0 ? "text-gold-ink" : "text-accent",
                )}
              >
                <span dir="ltr">{e.amount > 0 ? `+${e.amount}` : `−${-e.amount}`}</span>
              </span>
              <div className="min-w-48 flex-1">
                {showMember && (
                  <p className="font-semibold">
                    <MemberLink id={e.member_id} name={name} />
                  </p>
                )}
                <p className={showMember ? "text-sm text-ink/80" : "font-medium"}>{describe(e)}</p>
                {e.reverses && e.reason && (
                  <p className="text-sm text-ink/80">{t("history.reason", { reason: e.reason })}</p>
                )}
                <p className="text-sm text-ink/70">
                  {e.created_by_name
                    ? t.rich("history.when", {
                        date: formatDay(e.created_at, locale)!,
                        name: e.created_by_name,
                        b: (chunks) => <bdi>{chunks}</bdi>,
                      })
                    : formatDay(e.created_at, locale)}
                </p>
              </div>
              {onReverse && active.has(e.id) && e.member_id !== selfId && (
                <button
                  type="button"
                  aria-expanded={open === e.id}
                  aria-label={t("history.reverseFor", { name, amount: e.amount })}
                  onClick={() => setOpen(open === e.id ? null : e.id)}
                  className="pressable rounded-full border border-accent/40 px-4 py-1.5 text-sm text-accent hover:bg-accent/10"
                >
                  {t("history.reverse")}
                </button>
              )}
            </div>
            {open === e.id && (
              <form
                onSubmit={(ev) => submit(ev, e)}
                className="mt-4 flex flex-wrap items-end gap-3 rounded-xl bg-ink/[0.03] p-4"
              >
                <Field label={t("history.reverseReason")} required className="min-w-56 flex-1">
                  {({ id }) => (
                    <input
                      id={id}
                      name="reason"
                      required
                      minLength={3}
                      maxLength={300}
                      className={inputClass}
                    />
                  )}
                </Field>
                <SubmitButton busy={busy} fullWidth={false}>
                  {t("history.reverseConfirm", { amount: e.amount })}
                </SubmitButton>
              </form>
            )}
          </li>
        );
      })}
    </ul>
  );
}
