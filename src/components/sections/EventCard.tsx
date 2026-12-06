import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Entry } from "@/lib/content";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";

export async function EventCard({ event }: { event: Entry<"events"> }) {
  const locale = await getLocale();
  const t = await getTranslations("Events.types");
  const d = new Date(event.meta.date);
  return (
    <Link
      href={`/events/${event.slug}`}
      className="group flex gap-5 rounded-2xl border border-primary/10 bg-white p-5 shadow-sm transition hover:border-secondary hover:shadow-md"
    >
      <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-primary py-3 text-white">
        <span className="font-display text-2xl font-extrabold text-secondary">
          {d.getUTCDate()}
        </span>
        <span className="text-xs uppercase">
          {new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en", { month: "short" }).format(d)}
        </span>
      </div>
      <div className="min-w-0">
        <Badge tone="red">{t(event.meta.type)}</Badge>
        <h3 className="mt-2 text-lg font-bold group-hover:text-secondary-600">
          {event.meta.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-primary/70">{event.meta.summary}</p>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-primary/60">
          <Icon name="pin" className="size-3.5" />
          {event.meta.location} · {formatDate(event.meta.date, locale)}
        </p>
      </div>
    </Link>
  );
}
