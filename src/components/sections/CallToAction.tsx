import { getTranslations } from "next-intl/server";
import { site } from "@/lib/site";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export async function CallToAction() {
  const t = await getTranslations("Home");
  const join = await getTranslations("Join");
  return (
    <section className="py-20">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-3xl bg-primary px-8 py-14 text-center text-white sm:px-16">
          <div
            aria-hidden="true"
            className="absolute -end-16 -top-16 size-56 rounded-full border-[16px] border-secondary/25"
          />
          <div
            aria-hidden="true"
            className="absolute -start-10 -bottom-20 size-48 rounded-full border-[12px] border-accent/20"
          />
          <h2 className="relative text-3xl font-extrabold sm:text-4xl">{t("ctaTitle")}</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-white/75">{t("ctaText")}</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Button href={site.links.joinForm}>
              {t("ctaJoin")}
              <Icon name="external" className="size-4" />
            </Button>
            <Button href={site.links.whatsapp} variant="ghost-light">
              <Icon name="chat" className="size-4" />
              {join("whatsapp")}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
