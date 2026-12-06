import Image from "next/image";
import { getTranslations, getLocale } from "next-intl/server";
import { getSpotlight, pick } from "@/lib/content";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { ThreeScene } from "@/components/three/ThreeScene";

/**
 * "Best member" hero on the Team page, filled from content/spotlight.json.
 * While no member is chosen (name: null) it shows an inviting placeholder instead.
 */
export async function Spotlight() {
  const t = await getTranslations();
  const locale = await getLocale();
  const s = getSpotlight();
  const chosen = s.name !== null;

  return (
    <section aria-labelledby="spotlight-title" className="container-page pt-16">
      <div className="relative overflow-hidden rounded-3xl bg-band px-6 py-12 text-white shadow-xl ring-1 ring-secondary/30 sm:px-12 sm:py-14">
        <ThreeScene variant="dark" />
        <div className="relative grid items-center gap-10 md:grid-cols-[auto_1fr] md:gap-14">
          <div className="relative mx-auto size-48 sm:size-56">
            {chosen && s.photo ? (
              <Image
                src={s.photo}
                alt=""
                width={320}
                height={320}
                priority
                className="size-full rounded-full object-cover ring-4 ring-secondary ring-offset-4 ring-offset-band"
              />
            ) : (
              <span className="flex size-full items-center justify-center rounded-full border-4 border-dashed border-secondary/70 bg-white/5">
                <Icon name="star" className="size-20 text-secondary" />
              </span>
            )}
            <span
              aria-hidden="true"
              className="absolute -end-1 top-3 flex size-12 items-center justify-center rounded-full bg-secondary text-primary shadow-lg"
            >
              <Icon name="star" className="size-6" />
            </span>
          </div>

          <div className="text-center md:text-start">
            <p className="text-sm font-bold tracking-widest text-secondary uppercase">
              {t("Team.spotlight.eyebrow")}
            </p>
            <h2 id="spotlight-title" className="mt-2 text-3xl font-extrabold sm:text-4xl">
              {t("Team.spotlight.title")}
              {chosen && s.period && (
                <span className="text-secondary"> · {pick(s.period, locale)}</span>
              )}
            </h2>

            {chosen ? (
              <>
                <p className="mt-6 font-display text-2xl font-bold">{s.name}</p>
                {s.role && <p className="mt-1 text-secondary">{pick(s.role, locale)}</p>}
                {s.reason && (
                  <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-white/80 md:mx-0">
                    {pick(s.reason, locale)}
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="mt-6 text-xl font-bold">{t("Team.spotlight.emptyTitle")}</p>
                <p className="mx-auto mt-3 max-w-2xl text-lg leading-relaxed text-white/75 md:mx-0">
                  {t("Team.spotlight.emptyText")}
                </p>
                <div className="mt-6">
                  <Button href="/join">{t("Nav.join")}</Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
