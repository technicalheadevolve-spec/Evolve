import { cn } from "@/lib/utils";

export function Badge({
  children,
  tone = "gold",
  className,
}: {
  children: React.ReactNode;
  tone?: "gold" | "red" | "navy" | "muted";
  className?: string;
}) {
  const tones = {
    gold: "bg-secondary/15 text-gold-ink",
    red: "bg-accent/10 text-red-ink",
    navy: "bg-ink text-canvas",
    muted: "bg-ink/5 text-ink/70",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
