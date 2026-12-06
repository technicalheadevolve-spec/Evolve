import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { getTeam, pick, type Member } from "@/lib/content";
import { initLocale, paramLocale, type LocaleParams } from "@/lib/page";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Icon } from "@/components/ui/Icon";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const t = await getTranslations({ locale: await paramLocale(params), namespace: "Team" });
  return { title: t("title"), description: t("subtitle") };
}

const groups: Member["group"][] = ["leadership", "technical", "non-technical"];

export default async function TeamPage({ params }: LocaleParams) {
  const locale = await initLocale(params);
  const t = await getTranslations();
  const team = getTeam();
  const announced = team.some((m) => m.name);

  return (
    <>
      <PageHeader title={t("Team.title")} subtitle={t("Team.subtitle")} />
      <section className="py-16">
        <div className="container-page space-y-16">
          {!announced && (
            <p className="rounded-2xl border border-secondary/40 bg-secondary/10 p-5 text-center font-semibold">
              {t("Team.announcing")}
            </p>
          )}
          {groups.map((group) => (
            <div key={group}>
              <SectionHeading title={t(`Team.groups.${group}`)} align="start" />
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {team
                  .filter((m) => m.group === group)
                  .map((m) => (
                    <li
                      key={m.role.en}
                      className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm"
                    >
                      {m.photo ? (
                        <Image
                          src={m.photo}
                          alt={m.name ?? ""}
                          width={64}
                          height={64}
                          className="size-16 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary text-secondary">
                          <Icon name="users" className="size-7" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="font-bold">{m.name ?? t("Common.comingSoon")}</p>
                        <p className="text-sm text-primary/70">{pick(m.role, locale)}</p>
                        <div className="mt-1 flex gap-2 text-primary/50">
                          {m.github && (
                            <a
                              href={m.github}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="GitHub"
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
                              aria-label="LinkedIn"
                              className="hover:text-secondary"
                            >
                              <Icon name="external" className="size-4" />
                            </a>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
