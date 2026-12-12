"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import art from "./logo-art.json";

type Part = { color: string; d: string; width?: number; caps?: string };

const paint: Record<string, string> = { gold: "#f5a623", red: "#e74c3c", ink: "currentColor" };

/** One part of the drawing. `at` is when it starts, in seconds, whenever the logo is animated. */
function Piece({ part, move, at }: { part: Part; move: string; at: number }) {
  const style = { "--at": `${at}s` } as React.CSSProperties;
  const line = part.width !== undefined;
  return (
    <path
      d={part.d}
      className={move}
      style={style}
      fill={line ? "none" : paint[part.color]}
      fillRule="evenodd"
      stroke={paint[part.color]}
      strokeWidth={part.width ?? 0.8}
      strokeLinecap={part.caps as "round" | "butt" | undefined}
      strokeLinejoin="round"
      // the line's length counts as 1, so every line is drawn the same way
      pathLength={line ? 1 : undefined}
    />
  );
}

/** The ibis: first its gold lines, then the head, the </> and, last, the spark. */
const icon = art.icon.map((part: Part, i) => {
  const line = part.width !== undefined;
  const [move, at] =
    part.color === "red"
      ? ["logo-spark", 1.15]
      : part.color === "ink"
        ? line
          ? ["logo-line", 0.85 + (i - 10) * 0.08]
          : ["logo-fade", 0.5]
        : line
          ? ["logo-line", i * 0.05]
          : ["logo-fade", 0.1];
  return <Piece key={part.d} part={part} move={move as string} at={at as number} />;
});

const words = [
  ...art.letters.map((part, i) => (
    <Piece key={part.d} part={part} move="logo-rise" at={0.6 + i * 0.07} />
  )),
  // the gold tips belong to the V and the last E
  ...art.tips.map((part, i) => (
    <Piece key={part.d} part={part} move="logo-rise" at={i ? 0.95 : 0.67} />
  )),
  ...art.community.map((part: Part) => (
    <Piece
      key={part.d}
      part={part}
      move={part.color === "gold" ? "logo-line" : "logo-fade"}
      at={1.2}
    />
  )),
];

/**
 * The bird alone. With `hover` it draws itself again when the link around it (class `group/logo`)
 * is pointed at; with `loop` it keeps drawing, while something loads. Decorative: name it on the
 * element around it.
 * The moves are in globals.css, and stay still for people who ask for less motion.
 */
export function LogoIcon({ motion, className }: { motion: "hover" | "loop"; className?: string }) {
  return (
    <svg
      viewBox="0 0 290 360"
      aria-hidden="true"
      className={cn(`logo-${motion} text-primary dark:text-white`, className)}
    >
      {icon}
    </svg>
  );
}

/** The whole logo, drawing itself once, when it is first seen. */
export function LogoIntro({ label, className }: { label: string; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  // It starts with the page. On a phone it is further down: then it waits to be scrolled to.
  const [draw, setDraw] = useState(true);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setDraw(entry.isIntersecting);
        if (entry.isIntersecting) observer.disconnect();
      },
      { threshold: 0.4 },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <svg
      ref={ref}
      viewBox="0 0 890 360"
      role="img"
      aria-label={label}
      className={cn(draw && "logo-intro", "text-primary dark:text-white", className)}
    >
      {icon}
      {words}
    </svg>
  );
}
