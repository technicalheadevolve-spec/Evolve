import { cn } from "@/lib/utils";

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-ink/10 bg-surface p-6 shadow-sm transition hover:shadow-md motion-safe:hover:-translate-y-0.5",
        className,
      )}
    >
      {children}
    </div>
  );
}
