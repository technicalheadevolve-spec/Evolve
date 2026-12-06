import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { initLocale, paramLocale, type LocaleParams } from "@/lib/page";
import { site } from "@/lib/site";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Pillars } from "@/components/sections/Pillars";
import { CallToAction } from "@/components/sections/CallToAction";
import { Icon } from "@/components/ui/Icon";
import { ThreeScene } from "@/components/three/ThreeScene";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const t = await getTranslations({ locale: await paramLocale(params), namespace: "About" });
  return { title: t("title"), description: t("subtitle") };
}

const framework = ["open", "applied", "ecosystem"] as const;

const highlights = [
  { key: "community", icon: "users" },
  { key: "learning", icon: "code" },
  { key: "experiences", icon: "rocket" },
] as const;

export default async function AboutPage({ params }: LocaleParams) {
  await initLocale(params);
  const t = await getTranslations("About");

  return (
    <>
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <section className="py-20">
        <div className="container-page grid items-center gap-12 md:grid-cols-2">
          <div>
            <SectionHeading title={t("whatTitle")} align="start" />
            <p className="text-lg leading-relaxed text-ink/75">
              {t("whatText", { members: site.members, committees: site.committees })}
            </p>
          </div>
          <Image
            src="/brand/logo-icon.webp"
            alt=""
            width={290}
            height={360}
            className="mx-auto w-56 dark:hidden"
          />
          <Image
            src="/brand/logo-icon-on-dark.webp"
            alt=""
            width={290}
            height={360}
            className="mx-auto hidden w-56 dark:block"
          />
        </div>
      </section>

      <section className="bg-surface py-20">
        <div className="container-page">
          <SectionHeading title={t("frameworkTitle")} />
          <div className="grid gap-6 md:grid-cols-3">
            {framework.map((key, i) => (
              <div key={key} className="rounded-2xl border border-ink/10 p-6">
                <span className="font-mono text-sm font-bold text-accent" dir="ltr">
                  0{i + 1}
                </span>
                <h3 className="mt-3 text-xl font-bold">{t(`framework.${key}.title`)}</h3>
                <p className="mt-2 text-ink/70">{t(`framework.${key}.text`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Pillars />

      <section
        aria-labelledby="who-we-are"
        className="relative overflow-hidden bg-band py-20 text-white"
      >
        <ThreeScene variant="dark" />
        <div className="relative container-page grid gap-12 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <SectionHeading id="who-we-are" title={t("team.title")} align="start" light />
            <p className="text-lg leading-relaxed text-white/80">{t("team.intro")}</p>
            <p className="mt-4 text-lg leading-relaxed text-white/80">{t("team.mission")}</p>
            <p className="mt-4 leading-relaxed text-white/60">{t("team.supervision")}</p>
          </div>
          <div>
            <h3 className="mb-5 text-sm font-bold tracking-widest text-secondary uppercase">
              {t("team.highlightsTitle")}
            </h3>
            <ul className="space-y-4">
              {highlights.map((h) => (
                <li
                  key={h.key}
                  className="flex gap-4 rounded-2xl bg-white/5 p-5 ring-1 ring-white/10"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Icon name={h.icon} className="size-5" />
                  </span>
                  <div>
                    <p className="font-bold">{t(`team.highlights.${h.key}.title`)}</p>
                    <p className="text-sm text-white/70">{t(`team.highlights.${h.key}.text`)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <CallToAction />
    </>
  );
}
