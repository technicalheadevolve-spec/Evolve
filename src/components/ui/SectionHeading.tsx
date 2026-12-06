import { cn } from "@/lib/utils";

/** Centered title with the red underline used on the brand board. */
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
        className={cn("text-3xl font-extrabold sm:text-4xl", light ? "text-white" : "text-primary")}
      >
        {title}
      </h2>
      <span
        className={cn(
          "mt-4 block h-1 w-16 rounded-full bg-accent",
          align === "center" && "mx-auto",
        )}
        aria-hidden="true"
      />
      {subtitle && (
        <p
          className={cn(
            "mt-4 text-lg",
            light ? "text-white/70" : "text-primary/70",
            align === "center" && "mx-auto max-w-2xl",
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
