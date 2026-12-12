import { getTranslations } from "next-intl/server";
import { SectionHeading } from "@/components/ui/SectionHeading";

const steps = ["learn", "build", "create", "evolve"] as const;

/** Learn, build, create, evolve: one trace that climbs a step at each stage. */
export async function Pillars() {
  const t = await getTranslations("Home");
  return (
    <section className="py-section">
      <div className="container-page">
        <SectionHeading align="start" title={t("pillarsTitle")} />
        <ol className="lg:grid lg:grid-cols-4 lg:pt-4">
          {steps.map((key, i) => {
            const last = i === steps.length - 1;
            return (
              <li
                key={key}
                className="relative ps-12 pb-10 last:pb-0 lg:ps-0 lg:pe-8 lg:pt-12 lg:pb-0"
                style={{ "--rise": `${(steps.length - 1 - i) * 2.5}rem` } as React.CSSProperties}
              >
                <div className="lg:mt-(--rise)">
                  {/* the trace: straight down on phones, climbing to the next stage on wide screens */}
                  {!last && (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute start-[0.6875rem] top-8 bottom-0 w-0.5 bg-turquoise lg:hidden"
                      />
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 200 40"
                        preserveAspectRatio="none"
                        className="absolute start-8 top-[calc(var(--rise)-1.75rem)] hidden h-10 w-[calc(100%-2.25rem)] text-turquoise lg:block rtl:-scale-x-100"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path d="M0 39H160L199 1" vectorEffect="non-scaling-stroke" />
                      </svg>
                    </>
                  )}
                  <span
                    aria-hidden="true"
                    className={`absolute start-0 top-1 size-6 rounded-full border-2 lg:top-(--rise) ${
                      last ? "border-secondary bg-secondary" : "border-turquoise bg-canvas"
                    }`}
                  />
                  <h3 className="text-2xl font-bold">{t(`pillars.${key}.title`)}</h3>
                  <p className="mt-2 max-w-xs text-ink/80">{t(`pillars.${key}.text`)}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
