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
    gold: "bg-secondary/15 text-secondary-600",
    red: "bg-accent/10 text-accent",
    navy: "bg-primary text-white",
    muted: "bg-primary/5 text-primary/70",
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
