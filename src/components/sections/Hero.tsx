import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { site } from "@/lib/site";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { StarCeiling } from "@/components/theme/StarCeiling";

/** The ibis of the logo under a painted star ceiling. data-clear keeps the stars off the text. */
export async function Hero() {
  const t = await getTranslations("Home");
  return (
    <section className="relative overflow-hidden bg-canvas">
      <StarCeiling />
      <div className="relative container-page grid items-center gap-x-12 gap-y-10 pt-12 pb-16 md:min-h-[38rem] md:grid-cols-[1.35fr_1fr] md:py-20">
        <div data-clear="" className="max-md:order-2">
          <h1 className="text-hero font-bold text-balance text-ink">{t("title")}</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/80">{t("subtitle")}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button href="/join">{t("ctaJoin")}</Button>
            <Button href={site.links.github} variant="outline">
              <Icon name="github" className="size-4" />
              {t("ctaGithub")}
            </Button>
          </div>
        </div>
        <div data-clear="" className="mx-auto w-40 sm:w-52 md:w-full md:max-w-72">
          <Image
            src="/brand/logo-icon.webp"
            alt={site.fullName}
            width={290}
            height={360}
            priority
            className="h-auto w-full dark:hidden"
          />
          <Image
            src="/brand/logo-icon-on-dark.webp"
            alt={site.fullName}
            width={290}
            height={360}
            className="hidden h-auto w-full dark:block"
          />
        </div>
      </div>
    </section>
  );
}
