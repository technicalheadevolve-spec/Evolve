import { getTranslations } from "next-intl/server";
import { site } from "@/lib/site";
import { getEntries, splitEvents } from "@/lib/content";

export async function StatsBar() {
  const t = await getTranslations("Home.stats");
  const stats = [
    { value: site.members, label: t("members") },
    { value: String(site.committees), label: t("committees") },
    { value: String(splitEvents(getEntries("events", "en")).past.length), label: t("events") },
  ];
  return (
    <section className="bg-band text-white">
      <dl className="container-page flex flex-wrap gap-x-16 gap-y-6 py-9">
        {stats.map((s) => (
          <div key={s.label} className="flex items-baseline gap-3">
            <dt className="order-2 text-white/80">{s.label}</dt>
            <dd dir="ltr" className="font-display text-5xl font-bold text-secondary">
              {s.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
