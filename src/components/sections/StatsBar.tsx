import { getLocale, getTranslations } from "next-intl/server";
import { site } from "@/lib/site";
import { getEntries, toSiteEvent } from "@/lib/content";
import { lastDay } from "@/lib/events";
import { cairoToday } from "@/lib/utils";
import { LiveStats } from "./LiveStats";

export async function StatsBar() {
  const t = await getTranslations("Home.stats");
  const events = getEntries("events", await getLocale()).map(toSiteEvent);
  return (
    <section className="bg-band text-white">
      <LiveStats
        // "150+" in site.ts: the community's own count, larger than the number of accounts for now
        members={{
          value: Number.parseInt(site.members, 10),
          suffix: site.members.replace(/\d/g, ""),
          label: t("members"),
        }}
        committees={{ value: site.committees, label: t("committees") }}
        events={{ days: events.map(lastDay), builtOn: cairoToday(), label: t("events") }}
        last={{ value: 100, suffix: "%", label: t("openSource") }}
        pointsLabel={t("points")}
      />
    </section>
  );
}
