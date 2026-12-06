import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui/Icon";
import { SectionHeading } from "@/components/ui/SectionHeading";

const pillars = [
  { key: "learn", icon: "cap" },
  { key: "build", icon: "code" },
  { key: "create", icon: "rocket" },
  { key: "evolve", icon: "chart" },
] as const;

export async function Pillars() {
  const t = await getTranslations("Home");
  return (
    <section className="py-20">
      <div className="container-page">
        <SectionHeading title={t("pillarsTitle")} />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((p) => (
            <div key={p.key} className="rounded-2xl bg-white p-6 text-center shadow-sm">
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-secondary">
                <Icon name={p.icon} className="size-7" />
              </span>
              <h3 className="mt-5 text-lg font-bold tracking-widest uppercase">
                {t(`pillars.${p.key}.title`)}
              </h3>
              <p className="mt-2 text-primary/70">{t(`pillars.${p.key}.text`)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
