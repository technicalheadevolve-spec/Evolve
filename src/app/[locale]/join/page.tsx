import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { initLocale, paramLocale, type LocaleParams } from "@/lib/page";
import { site } from "@/lib/site";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const t = await getTranslations({ locale: await paramLocale(params), namespace: "Join" });
  return { title: t("title"), description: t("subtitle") };
}

const steps = ["one", "two", "three"] as const;

export default async function JoinPage({ params }: LocaleParams) {
  await initLocale(params);
  const t = await getTranslations("Join");

  return (
    <>
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <section className="py-20">
        <div className="container-page">
          <SectionHeading title={t("stepsTitle")} />
          <ol className="grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s} className="relative rounded-2xl bg-white p-8 shadow-sm">
                <span className="flex size-12 items-center justify-center rounded-full bg-secondary font-display text-xl font-extrabold text-primary">
                  {i + 1}
                </span>
                <h3 className="mt-5 text-xl font-bold">{t(`steps.${s}.title`)}</h3>
                <p className="mt-2 text-primary/70">{t(`steps.${s}.text`)}</p>
              </li>
            ))}
          </ol>
          <div className="mt-12 flex flex-wrap justify-center gap-3">
            <Button href={site.links.joinForm}>
              {t("cta")}
              <Icon name="external" className="size-4" />
            </Button>
            <Button href={site.links.whatsapp} variant="outline">
              <Icon name="chat" className="size-4" />
              {t("whatsapp")}
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
