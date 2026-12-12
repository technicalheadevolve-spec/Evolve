import { getEntries, getLeaderPhotos, getTracks, pick } from "@/lib/content";
import { initLocale, privatePageMetadata, type LocaleParams } from "@/lib/page";
import { Dashboard } from "@/components/dashboard/Dashboard";

export const generateMetadata = ({ params }: LocaleParams) =>
  privatePageMetadata(params, "dashboardTitle");

export default async function DashboardPage({ params }: LocaleParams) {
  const locale = await initLocale(params);
  const entries = getEntries("events", locale); // newest first
  const option = (e: (typeof entries)[number]) => ({
    slug: e.slug,
    title: e.meta.title,
    date: e.meta.date,
  });
  // Tasks belong to workshops: events of type "workshop" in content/events
  const workshops = entries.filter((e) => e.meta.type === "workshop").map(option);
  const tracks = getTracks().map((tr) => ({ slug: tr.slug, name: pick(tr.name, locale) }));
  return (
    <Dashboard
      workshops={workshops}
      events={entries.map(option)}
      tracks={tracks}
      photos={getLeaderPhotos()}
    />
  );
}
