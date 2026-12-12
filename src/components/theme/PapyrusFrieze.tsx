/**
 * A marsh of papyrus whose stems are circuit traces: they rise, step 45° and end in an open
 * flower or a node. Repeats across the full width and stands on the edge below it.
 */
const stems: { d: string; flower?: [number, number]; node?: [number, number] }[] = [
  { d: "M24 120V52", flower: [24, 52] },
  { d: "M44 120V92l12-12V66", node: [56, 62] },
  { d: "M84 120V36", flower: [84, 36] },
  { d: "M108 120V98l14-14V74", node: [122, 70] },
  { d: "M124 120v-14l22-22V60", flower: [146, 60] },
  { d: "M172 120V86", node: [172, 82] },
  { d: "M192 120V70l12-12V28", flower: [204, 28] },
  { d: "M222 120V84", node: [222, 80] },
  { d: "M262 120V96l-14-14V58", flower: [248, 58] },
  { d: "M282 120V78", node: [282, 74] },
  { d: "M304 120V62", flower: [304, 62] },
];

export function PapyrusFrieze({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={`block h-24 w-full sm:h-30 ${className ?? ""}`}
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <pattern id="papyrus" width="328" height="140" patternUnits="userSpaceOnUse">
          {stems.map(({ d, flower, node }) => (
            <g key={d} stroke="var(--lapis)">
              <path d={d} />
              {node && <circle cx={node[0]} cy={node[1]} r={4} stroke="var(--turquoise)" />}
              {flower && (
                <path
                  stroke="var(--gold-ink)"
                  d={`M${flower[0]} ${flower[1]}c-3-9-9-14-17-17 10-4 24-4 34 0-8 3-14 8-17 17Zm0-4v-13m-5 6-3-5m13 5 3-5`}
                />
              )}
            </g>
          ))}
        </pattern>
      </defs>
      {/* the drawing is 120 high; on small screens the svg shows its lower part */}
      <rect width="100%" height="120" fill="url(#papyrus)" className="max-sm:-translate-y-6" />
    </svg>
  );
}
