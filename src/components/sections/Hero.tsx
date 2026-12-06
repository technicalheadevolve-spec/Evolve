import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { site } from "@/lib/site";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { ThreeScene } from "@/components/three/ThreeScene";

export async function Hero() {
  const t = await getTranslations("Home");
  return (
    <section className="relative overflow-hidden bg-surface">
      <ThreeScene variant="light" orb />
      <div
        aria-hidden="true"
        className="absolute -start-32 -top-32 size-96 rounded-full bg-secondary/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -end-24 bottom-0 size-80 rounded-full bg-accent/5 blur-3xl"
      />
      <div className="relative container-page grid items-center gap-12 py-16 md:grid-cols-2 md:py-24">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-canvas px-4 py-1.5 text-xs font-semibold text-ink/80">
            <span
              className="size-2 rounded-full bg-green-500 motion-safe:animate-pulse"
              aria-hidden="true"
            />
            {t("badge", { members: site.members })}
          </p>
          <h1 className="mt-6 text-4xl leading-tight font-extrabold text-ink sm:text-5xl lg:text-6xl">
            {t("title")}
          </h1>
          <span className="mt-6 block h-1 w-20 rounded-full bg-accent" aria-hidden="true" />
          <p className="mt-6 max-w-xl text-lg text-ink/70">{t("subtitle")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/join">
              {t("ctaJoin")}
              <Icon name="arrow" className="size-4 rtl:rotate-180" />
            </Button>
            <Button href={site.links.github} variant="outline">
              <Icon name="github" className="size-4" />
              {t("ctaGithub")}
            </Button>
          </div>
        </div>
        <div className="flex justify-center">
          <Image
            src="/brand/logo-primary.webp"
            alt={site.fullName}
            width={890}
            height={360}
            priority
            className="w-full max-w-lg dark:hidden"
          />
          <Image
            src="/brand/logo-primary-on-dark.webp"
            alt={site.fullName}
            width={890}
            height={360}
            className="hidden w-full max-w-lg dark:block"
          />
        </div>
      </div>
    </section>
  );
}
