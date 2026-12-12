"use client";

import { useEffect, useRef, useState } from "react";

/** Counts up to a number the first time it is on screen. Screen readers get only the number. */
export function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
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
