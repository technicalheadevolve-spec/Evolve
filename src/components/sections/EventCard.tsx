import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { SiteEvent } from "@/lib/events";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";

/** With a picture: above the text on a narrow card, beside it on a wide one. */
export function EventCard({ event, first }: { event: SiteEvent; first?: boolean }) {
  const locale = useLocale();
  const t = useTranslations("Events.types");
  const d = new Date(event.date);
  return (
    <Link
      href={event.href}
      className="group @container block rounded-2xl border border-ink/10 bg-surface p-5 shadow-sm transition hover:border-secondary hover:shadow-md motion-safe:hover:-translate-y-0.5"
    >
      <div className="flex flex-wrap gap-5 @md:flex-nowrap">
        <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-band py-3 text-white">
          <span className="font-display text-2xl font-extrabold text-secondary">
            {d.getUTCDate()}
          </span>
          <span className="text-xs uppercase">
            {new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en", { month: "short" }).format(
              d,
            )}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <Badge tone="red">{t(event.type)}</Badge>
          <h3 className="mt-2 text-lg font-bold wrap-anywhere group-hover:text-gold-ink">
            <bdi>{event.title}</bdi>
          </h3>
          {event.summary && (
            <p className="mt-1 line-clamp-2 text-sm text-ink/70">
              <bdi>{event.summary}</bdi>
            </p>
          )}
          <p className="mt-2 flex items-center gap-1.5 text-xs text-ink/60">
            <Icon name="pin" className="size-3.5 shrink-0" />
            <span>
              <bdi>{event.location}</bdi> · {formatDate(event.date, locale)}
            </span>
          </p>
        </div>
        {event.image && (
          <div className="relative order-first aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-ink/5 @md:order-none @md:aspect-square @md:size-32">
            {/* the title beside it says what it is */}
            <Image
              src={event.image.src}
              alt=""
              fill
              sizes="(min-width: 640px) 8rem, 90vw"
              // the first cards are in view at once: their pictures shouldn't wait
              loading={first ? "eager" : undefined}
              fetchPriority={first ? "high" : undefined}
              className="object-cover motion-safe:transition motion-safe:duration-300 motion-safe:group-hover:scale-105"
            />
          </div>
        )}
      </div>
    </Link>
  );
}
