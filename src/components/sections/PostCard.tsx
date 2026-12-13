import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { BlogMeta, ProjectMeta } from "@/lib/content";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";

/** Card used by the blog and projects lists. */
export async function PostCard({
  href,
  meta,
  tags,
  first,
}: {
  href: string;
  /** one of the cards in view at once: its picture loads straight away */
  first?: boolean;
  meta: BlogMeta | ProjectMeta;
  tags: string[];
}) {
  const locale = await getLocale();
  const t = await getTranslations("Common");
  return (
    <Link
      href={href}
      className="group flex h-full flex-col rounded-2xl border border-ink/10 bg-surface p-6 shadow-sm transition hover:border-secondary hover:shadow-md motion-safe:hover:-translate-y-0.5"
    >
      {meta.cover && (
        <div className="relative mb-5 aspect-video overflow-hidden rounded-xl bg-ink/5">
          {/* the title below says what it is */}
          <Image
            src={meta.cover}
            alt=""
            fill
            sizes="(min-width: 1024px) 24rem, 90vw"
            loading={first ? "eager" : undefined}
            fetchPriority={first ? "high" : undefined}
            className="object-cover motion-safe:transition motion-safe:duration-300 motion-safe:group-hover:scale-105"
          />
        </div>
      )}
      <p className="text-xs text-ink/60">
        {formatDate(meta.date, locale)}
        {"author" in meta && ` · ${t("by")} ${meta.author}`}
      </p>
      {/* the page has no other headings between its title and the cards */}
      <h2 className="mt-2 text-xl font-bold group-hover:text-gold-ink">{meta.title}</h2>
      <p className="mt-2 flex-1 text-ink/70">{meta.summary}</p>
      {tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <Badge key={tag} tone="muted">
              <bdi>{tag}</bdi>
            </Badge>
          ))}
        </div>
      )}
    </Link>
  );
}
