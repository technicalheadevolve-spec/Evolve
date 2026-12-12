"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";

export const inputClass =
  "w-full rounded-xl border border-ink/20 bg-canvas px-4 py-3 text-ink placeholder:text-ink/40 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/40 aria-[invalid=true]:border-accent";

type FieldProps = {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  /** receives the ids to put on the control so the label, hint and error are connected */
  children: (ids: { id: string; describedBy?: string; invalid: boolean }) => React.ReactNode;
};

/** Label + control + hint + error, wired together for screen readers. */
export function Field({ label, error, hint, required, className, children }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
        {required && (
          <span aria-hidden="true" className="ms-0.5 text-accent">
            *
          </span>
        )}
      </label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && (
        <p id={hintId} className="text-xs text-ink/60">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm font-medium text-accent">
          {error}
        </p>
      )}
    </div>
  );
}

export function SubmitButton({
  busy,
  children,
  className,
  fullWidth = true,
}: {
  busy?: boolean;
  children: React.ReactNode;
  className?: string;
  /** stretch across the form (sign-in style); false for a normal-size button */
  fullWidth?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={busy}
      aria-busy={busy}
      className={cn(
        "shine inline-flex pressable items-center justify-center gap-2 rounded-full bg-secondary px-6 py-3 text-sm font-semibold text-primary hover:bg-secondary-600 disabled:cursor-wait disabled:opacity-70",
        fullWidth && "w-full",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** A message box announced to screen readers when it appears. */
export function Notice({
  tone,
  children,
}: {
  tone: "error" | "success" | "info";
  children: React.ReactNode;
}) {
  const tones = {
    error: "border-accent/40 bg-accent/10 text-ink",
    success: "border-emerald-500/40 bg-emerald-500/10 text-ink",
    info: "border-secondary/40 bg-secondary/10 text-ink",
  };
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("rounded-xl border px-4 py-3 text-sm motion-safe:animate-enter", tones[tone])}
    >
      {children}
    </div>
  );
}

/** A password input with a button that shows or hides what was typed. */
export function PasswordInput(props: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">) {
  const t = useTranslations("Account");
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} className={cn(inputClass, "pe-12")} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={t("showPassword")}
        aria-pressed={visible}
        aria-controls={props.id}
        className="absolute inset-y-0 end-0 flex w-12 items-center justify-center rounded-e-xl text-ink/60 hover:text-ink focus-visible:ring-2 focus-visible:ring-secondary/40 focus-visible:outline-none"
      >
        <Icon name={visible ? "eye-off" : "eye"} aria-hidden="true" className="size-5" />
      </button>
    </div>
  );
}
