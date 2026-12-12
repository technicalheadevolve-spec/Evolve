import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { getTeam, getTrack, pick, teamGroups, type Member } from "@/lib/content";
import { memberHref } from "@/lib/points";
import { initLocale, paramLocale, type LocaleParams } from "@/lib/page";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Icon } from "@/components/ui/Icon";
import { Spotlight } from "@/components/sections/Spotlight";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const t = await getTranslations({ locale: await paramLocale(params), namespace: "Team" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function TeamPage({ params }: LocaleParams) {
  const locale = await initLocale(params);
  const t = await getTranslations();
  const team = getTeam();

  const MemberCard = ({ m }: { m: Member }) => {
    const track = m.track ? getTrack(m.track) : undefined;
    return (
      <li className="flex w-full flex-col items-center rounded-2xl bg-surface p-6 text-center shadow-sm ring-1 ring-ink/5 sm:w-[calc(50%-0.75rem)] lg:w-[calc(25%-1.125rem)]">
        {m.photo ? (
          <Image
            src={m.photo}
            alt=""
            width={320}
            height={320}
            sizes="112px"
            className="size-28 rounded-full object-cover ring-4 ring-secondary ring-offset-4 ring-offset-surface"
          />
        ) : (
          <span className="flex size-28 items-center justify-center rounded-full bg-band text-secondary">
            <Icon name="users" className="size-10" />
          </span>
        )}
        <h3 className="mt-5 text-lg font-bold" dir="auto">
          {m.account ? (
            <Link href={memberHref(m.account)} className="underline-offset-4 hover:underline">
              {m.name}
            </Link>
          ) : (
            m.name
          )}
        </h3>
        <p className="mt-1 text-sm font-semibold text-gold-ink">{pick(m.role, locale)}</p>
        {m.title && <p className="mt-1 text-sm text-ink/60">{pick(m.title, locale)}</p>}
        {track && (
          <Link
            href={`/tracks/${track.slug}`}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink/60 underline-offset-4 hover:text-ink hover:underline"
          >
            {t("Team.committee", { name: pick(track.name, locale) })}
            <Icon name="arrow" className="size-3 rtl:rotate-180" />
          </Link>
        )}
        {(m.github || m.linkedin) && (
          <div className="mt-3 flex gap-3 text-ink/50">
            {m.github && (
              <a
                href={m.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${m.name} on GitHub`}
                className="hover:text-secondary"
              >
                <Icon name="github" className="size-4" />
              </a>
            )}
            {m.linkedin && (
              <a
                href={m.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${m.name} on LinkedIn`}
                className="hover:text-secondary"
              >
                <Icon name="external" className="size-4" />
              </a>
            )}
          </div>
        )}
      </li>
    );
  };

  return (
    <>
      <PageHeader title={t("Team.title")} subtitle={t("Team.subtitle")} />
      <Spotlight />
      <section className="py-16">
        <div className="container-page space-y-16">
          {teamGroups.map((group) => {
            const members = team.filter((m) => m.group === group);
            if (members.length === 0) return null;
            return (
              <div key={group}>
                <SectionHeading title={t(`Team.groups.${group}`)} />
                <ul className="flex flex-wrap justify-center gap-6">
                  {members.map((m) => (
                    <MemberCard key={m.name} m={m} />
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
