import { getTranslations } from "next-intl/server";
import { site } from "@/lib/site";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PapyrusFrieze } from "@/components/theme/PapyrusFrieze";

/** The last word before the footer, with the papyrus marsh growing out of the footer's edge. */
export async function CallToAction() {
  const t = await getTranslations("Home");
  const join = await getTranslations("Join");
  return (
    <section className="bg-surface pt-section">
      <div className="container-page pb-14 text-center">
        <h2 className="text-title font-bold">{t("ctaTitle")}</h2>
        <p className="mx-auto mt-3 max-w-xl text-lg text-ink/80">{t("ctaText")}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button href={site.links.joinForm}>{t("ctaJoin")}</Button>
          <Button href={site.links.whatsapp} variant="outline">
            <Icon name="chat" className="size-4" />
            {join("whatsapp")}
          </Button>
        </div>
      </div>
      <PapyrusFrieze />
    </section>
  );
}
