import { getTranslations } from "next-intl/server";
import { site } from "@/lib/site";
import { getTracks } from "@/lib/content";

export async function StatsBar() {
  const t = await getTranslations("Home.stats");
  const stats = [
    { value: site.members, label: t("members") },
    { value: String(site.committees), label: t("committees") },
    {
      value: String(getTracks().filter((tr) => tr.group === "technical").length),
      label: t("tracks"),
    },
    { value: "100%", label: t("openSource") },
  ];
  return (
    <section className="bg-band text-white">
      <dl className="container-page grid grid-cols-2 gap-6 py-10 text-center md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label}>
            <dd className="font-display text-3xl font-extrabold text-secondary sm:text-4xl">
              {s.value}
            </dd>
            <dt className="mt-1 text-sm tracking-wider text-white/70 uppercase">{s.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}
