import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pick, type Track } from "@/lib/content";
import { Icon } from "@/components/ui/Icon";

export async function TrackCard({ track }: { track: Track }) {
  const locale = await getLocale();
  const technical = track.group === "technical";
  return (
    <Link
      href={`/tracks/${track.slug}`}
      className="group flex h-full flex-col rounded-2xl border border-primary/10 bg-white p-6 shadow-sm transition hover:border-secondary hover:shadow-md motion-safe:hover:-translate-y-0.5"
    >
      <div className="flex items-center justify-between">
        <span
          className={
            technical
              ? "flex size-12 items-center justify-center rounded-xl bg-primary text-secondary"
              : "flex size-12 items-center justify-center rounded-xl bg-secondary/15 text-secondary-600"
          }
        >
          <Icon name={track.icon} className="size-6" />
        </span>
        <span className="font-mono text-xs text-primary/40" dir="ltr">
          {track.code}
        </span>
      </div>
      <h3 className="mt-5 text-xl font-bold">{pick(track.name, locale)}</h3>
      <p className="mt-2 flex-1 text-primary/70">{pick(track.summary, locale)}</p>
      <Icon
        name="arrow"
        className="mt-4 size-5 text-secondary motion-safe:transition motion-safe:group-hover:translate-x-1 rtl:rotate-180 motion-safe:rtl:group-hover:-translate-x-1"
      />
    </Link>
  );
}
