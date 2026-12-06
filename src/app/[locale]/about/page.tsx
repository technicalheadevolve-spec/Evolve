import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { initLocale, paramLocale, type LocaleParams } from "@/lib/page";
import { site } from "@/lib/site";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Pillars } from "@/components/sections/Pillars";
import { CallToAction } from "@/components/sections/CallToAction";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const t = await getTranslations({ locale: await paramLocale(params), namespace: "About" });
  return { title: t("title"), description: t("subtitle") };
}

const framework = ["open", "applied", "ecosystem"] as const;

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
            <p className="text-lg leading-relaxed text-primary/75">
              {t("whatText", { members: site.members, committees: site.committees })}
            </p>
          </div>
          <Image
            src="/brand/logo-icon.png"
            alt=""
            width={290}
            height={360}
            className="mx-auto w-56"
          />
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="container-page">
          <SectionHeading title={t("frameworkTitle")} />
          <div className="grid gap-6 md:grid-cols-3">
            {framework.map((key, i) => (
              <div key={key} className="rounded-2xl border border-primary/10 p-6">
                <span className="font-mono text-sm font-bold text-accent" dir="ltr">
                  0{i + 1}
                </span>
                <h3 className="mt-3 text-xl font-bold">{t(`framework.${key}.title`)}</h3>
                <p className="mt-2 text-primary/70">{t(`framework.${key}.text`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Pillars />

      <section className="bg-primary py-20 text-white">
        <div className="container-page grid items-center gap-10 md:grid-cols-[1fr_1.2fr]">
          <Image
            src="/brand/brand-board.jpg"
            alt=""
            width={1377}
            height={1536}
            className="w-full rounded-2xl shadow-2xl"
          />
          <div>
            <SectionHeading title={t("identityTitle")} align="start" light />
            <p className="text-lg leading-relaxed text-white/75">{t("identityText")}</p>
            <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                ["#0D1B2A", "Primary", "bg-primary border border-white/20"],
                ["#F5A623", "Secondary", "bg-secondary"],
                ["#E74C3C", "Accent", "bg-accent"],
                ["#F7F7F7", "Neutral", "bg-neutral"],
              ].map(([hex, name, cls]) => (
                <li key={hex} className="text-center text-xs">
                  <span className={`block h-14 rounded-xl ${cls}`} />
                  <span className="mt-2 block font-mono" dir="ltr">
                    {hex}
                  </span>
                  <span className="text-white/60">{name}</span>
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
