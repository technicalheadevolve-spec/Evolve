"use client";

import { useId } from "react";
import { MotionConfig, motion } from "motion/react";
import { cn } from "@/lib/utils";

/** The coloured shape behind the chosen tab or option; it slides there from the last one. */
export function SlidingPill({
  id,
  className,
  radius = 999,
}: {
  id: string;
  className: string;
  /** corner roundness in px; the default makes a pill */
  radius?: number;
}) {
  return (
    <motion.span
      layoutId={id}
      aria-hidden="true"
      transition={{ type: "spring", stiffness: 480, damping: 38 }}
      // motion keeps these corners round while the shape changes size
      style={{ borderRadius: radius }}
      className={cn("absolute inset-0", className)}
    />
  );
}

/** A few options side by side, one of them on. */
export function Segmented<K extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <MotionConfig reducedMotion="user">
      <div
        role="group"
        aria-label={label}
        className={cn(
          "inline-flex max-w-full flex-wrap gap-1 rounded-3xl border border-ink/10 bg-surface p-1",
          className,
        )}
      >
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            aria-pressed={o.key === value}
            onClick={() => onChange(o.key)}
            className={cn(
              "relative pressable rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap",
              o.key === value ? "text-canvas" : "text-ink/70 hover:bg-ink/5 hover:text-ink",
            )}
          >
            {o.key === value && <SlidingPill id={id} className="bg-ink" />}
            <span className="relative">{o.label}</span>
          </button>
        ))}
      </div>
    </MotionConfig>
  );
}
