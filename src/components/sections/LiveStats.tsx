"use client";

import { useEffect, useRef, useState } from "react";
import { lastDay } from "@/lib/events";
import { useLiveEvents, useToday } from "@/lib/live-events";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

type Stat = { value: number; suffix?: string; label: string };
type Totals = { members: number; points_this_month: number };

/**
 * The numbers under the hero. They come with the page, then three of them are refreshed from
 * the database: the events held, the points of this month, and the members once more than the known
 * number have accounts. If that fails or nobody has earned points yet this month, the numbers from the page stay.
 */
export function LiveStats({
  members,
  committees,
  events,
  last,
  pointsLabel,
}: {
  members: Stat;
  committees: Stat;
  /** the last day of each event built into the site */
  events: { days: string[]; builtOn: string; label: string };
  /** shown until there are points this month */
  last: Stat;
  pointsLabel: string;
}) {
  const today = useToday(events.builtOn);
  const live = useLiveEvents().events;
  const held = [...events.days, ...live.map(lastDay)].filter((day) => day < today).length;
  const [totals, setTotals] = useState<Totals | null>(null);

  useEffect(() => {
    if (!url || !anonKey) return;
    const stop = new AbortController();
    (async () => {
      try {
        // a plain request, so visitors don't download the Supabase library
        const res = await fetch(`${url}/rest/v1/rpc/public_totals`, {
          method: "POST",
          headers: { apikey: anonKey, "Content-Type": "application/json" },
          body: "{}",
          signal: stop.signal,
        });
        if (res.ok) setTotals((await res.json()) as Totals);
      } catch {
        // offline or blocked: keep the numbers that came with the page
      }
    })();
    return () => stop.abort();
  }, []);

  const stats = [
    totals && totals.members > members.value
      ? { value: totals.members, label: members.label }
      : members,
    committees,
    { value: held, label: events.label },
    totals && totals.points_this_month > 0
      ? { value: totals.points_this_month, label: pointsLabel }
      : last,
  ];

  return (
    <dl className="container-page grid grid-cols-2 gap-6 py-10 text-center md:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="flex flex-col">
          <dt className="order-2 mt-1 text-sm tracking-wider text-white/70 uppercase rtl:tracking-normal">
            {s.label}
          </dt>
          <dd className="font-display text-3xl font-extrabold text-secondary sm:text-4xl">
            <CountUp key={s.value} {...s} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Counts up to the number the first time it is on screen. Screen readers get only the number. */
function CountUp({ value, suffix = "" }: Stat) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const from = performance.now();
        const tick = (now: number) => {
          const t = Math.min(Math.max((now - from) / 1200, 0), 1);
          setShown(Math.round(value * (1 - (1 - t) ** 3)));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  const text = (n: number) => `${n.toLocaleString("en-US")}${suffix}`;
  return (
    <>
      <span ref={ref} aria-hidden="true" dir="ltr" className="tabular-nums">
        {text(shown)}
      </span>
      <span className="sr-only">{text(value)}</span>
    </>
  );
}
