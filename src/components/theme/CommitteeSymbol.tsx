import type { SVGProps } from "react";

/**
 * The symbol of each committee: an ancient Egyptian sign drawn with the line of the EVOLVE logo,
 * where one stroke runs on into a circuit trace and ends in a node. `lines` are stroked,
 * `nodes` are the trace ends [x, y].
 */
const symbols: Record<string, { lines: string[]; nodes: [number, number][] }> = {
  // the ibis: knowledge and writing
  "ai-ml": {
    lines: [
      "M8 38C14 25 24 14 35 12c7-1 12 3 12 9 0 5-4 9-9 9-4 0-6-2-7-5-8 1-16 6-23 13Z",
      "M39.5 19.5h.01",
      "M46 26c4 7 2 13-3 18-4 4-5 8-5 12",
      "M38 30c1 5-1 8-4 11-4 4-5 9-5 15",
      "M47 56v-7l6-6",
    ],
    nodes: [[55.5, 40.5]],
  },
  // the jackal: the guardian at the gate
  cybersecurity: {
    lines: [
      "M28 26 27 7l9 14 5-14 4 19c3 9 4 19 4 30",
      "M28 26 9 34c-3 1-2 5 1 5l16 1c3 5 3 10 2 16",
      "M32 29.5h.01",
      "M28 48h13",
    ],
    nodes: [[44, 48]],
  },
  // the djed pillar: what stands and holds
  software: {
    lines: [
      "M25 9V6h14v3",
      "M15 12h34M15 18h34M15 24h34M15 30h34",
      "M26 30v26M38 30v26",
      "M20 57h24",
      "M38 43h8l4-4",
    ],
    nodes: [[52.5, 36.5]],
  },
  // the eye of Horus: the falcon's sight
  "game-dev": {
    lines: [
      "M7 18c14-8 34-8 50 1",
      "M7 30c12-11 33-12 50-1-15 10-36 11-50 1Z",
      "M31 23.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Z",
      "M26 38v13",
      "M34 38c2 9 9 15 16 13 5-1 5-8 1-8-3 0-3 3-1 4",
    ],
    nodes: [[26, 54]],
  },
  // the ankh: life, and the people who give it
  hr: {
    lines: ["M32 33c-9-7-11-12-11-17a11 11 0 0 1 22 0c0 5-2 10-11 17Z", "M17 33h30", "M32 33v25"],
    nodes: [
      [14, 33],
      [50, 33],
    ],
  },
  // the river boat: carrying word between two banks
  pr: {
    lines: [
      "M7 25c-1 6 1 9 3 13 4 8 12 11 22 11s18-3 22-11c2-4 4-7 3-13",
      "M11 39h42",
      "M32 39V27",
      "M32 10a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17Z",
      "M18 57h22",
    ],
    nodes: [[43, 57]],
  },
  // the horizon: the sun rising between two hills
  events: {
    lines: [
      "M6 47c2-13 7-20 13-20 5 0 8 7 13 7s8-7 13-7c6 0 11 7 13 20Z",
      "M32 9a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17Z",
      "M14 56h28",
    ],
    nodes: [[45, 56]],
  },
  // the scribe's palette and reed pen: telling the story
  media: {
    lines: [
      "M19 7h14a3 3 0 0 1 3 3v44a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3Z",
      "M26 13.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM26 23.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z",
      "M26 36v14",
      "M45 7h5v37l-2.5 7-2.5-7Z",
    ],
    nodes: [[47.5, 55]],
  },
};

export function CommitteeSymbol({ slug, ...props }: { slug: string } & SVGProps<SVGSVGElement>) {
  const symbol = symbols[slug];
  if (!symbol) return null;
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {symbol.lines.map((d) => (
        <path key={d} d={d} />
      ))}
      {symbol.nodes.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={2.75} className="text-turquoise" />
      ))}
    </svg>
  );
}
