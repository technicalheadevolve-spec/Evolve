"use client";

import { useId, useRef, useSyncExternalStore } from "react";
import { MotionConfig } from "motion/react";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";
import { SlidingPill } from "@/components/ui/Segmented";

const narrowQuery = "(max-width: 767.98px)";
function subscribeNarrow(onChange: () => void) {
  const mq = window.matchMedia(narrowQuery);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * Accessible tabs (WAI-ARIA tabs pattern): arrow keys move between tabs following the reading
 * direction, Home/End jump to the ends, and only the selected tab is in the Tab order.
 */
export function Tabs<K extends string>({
  label,
  tabs,
  selected,
  onSelect,
  children,
}: {
  label: string;
  tabs: { key: K; label: string; icon?: string }[];
  selected: K;
  onSelect: (key: K) => void;
  children: React.ReactNode;
}) {
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const index = tabs.findIndex((t) => t.key === selected);

  // On phones the tabs sit in a neat grid of four, icon above the name, instead of wrapping
  // into uneven rows. A leader's tabs only fit on one row of a wide screen without their icons.
  const many = tabs.length > 6;
  // in the phone grid the highlight is a rounded box, so long names stay inside it
  const narrow = useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(narrowQuery).matches,
    () => false,
  );

  const move = (i: number) => {
    const next = (i + tabs.length) % tabs.length;
    onSelect(tabs[next].key);
    refs.current[next]?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const rtl = document.documentElement.dir === "rtl";
    const fwd = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    if (e.key === fwd) move(index + 1);
    else if (e.key === back) move(index - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(tabs.length - 1);
    else return;
    e.preventDefault();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="relative z-10 -mt-7 grid w-full grid-cols-4 gap-1 rounded-3xl bg-surface p-1.5 shadow-lg ring-1 ring-ink/10 md:inline-flex md:w-auto md:max-w-full md:flex-wrap lg:gap-0 xl:gap-1"
      >
        {tabs.map((tab, i) => (
          <button
            key={tab.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${tab.key}`}
            aria-selected={tab.key === selected}
            aria-controls={`${base}-panel`}
            tabIndex={tab.key === selected ? 0 : -1}
            onClick={() => onSelect(tab.key)}
            className={cn(
              "relative pressable rounded-2xl px-1 py-2.5 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-secondary focus-visible:outline-none md:rounded-full md:px-4 md:text-sm md:whitespace-nowrap lg:px-2 xl:px-3",
              tab.key === selected ? "text-primary" : "text-ink/70 hover:bg-ink/5 hover:text-ink",
            )}
          >
            {tab.key === selected && (
              <SlidingPill
                id={`${base}-pill`}
                className="bg-secondary shadow-sm"
                radius={narrow ? 18 : 999}
              />
            )}
            <span className="relative flex flex-col items-center gap-1 text-center leading-tight md:inline-flex md:flex-row md:gap-2 lg:gap-1.5 xl:gap-2">
              {tab.icon && (
                <Icon name={tab.icon} className={cn("size-5 md:size-4", many && "lg:hidden")} />
              )}
              {tab.label}
            </span>
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${base}-panel`}
        aria-labelledby={`${base}-tab-${selected}`}
        tabIndex={0}
        className="pt-10 focus:outline-none"
      >
        <div key={selected} className="motion-safe:animate-enter">
          {children}
        </div>
      </div>
    </MotionConfig>
  );
}
