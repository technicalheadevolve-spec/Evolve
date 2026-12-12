import { cn } from "@/lib/utils";

/** A section's title, with an optional line of text under it. */
export function SectionHeading({
  id,
  title,
  subtitle,
  align = "center",
  light = false,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  align?: "center" | "start";
  light?: boolean;
}) {
  return (
    <div className={cn("mb-10", align === "center" ? "text-center" : "text-start")}>
      <h2
        id={id}
        className={cn("text-title font-bold text-balance", light ? "text-white" : "text-ink")}
      >
        {title}
      </h2>
      {subtitle && (
        <p
          className={cn(
            "mt-3 max-w-2xl text-lg",
            light ? "text-white/70" : "text-ink/70",
            align === "center" && "mx-auto",
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
