import { getEntries, getTracks, pick } from "@/lib/content";
import { initLocale, privatePageMetadata, type LocaleParams } from "@/lib/page";
import { Dashboard } from "@/components/dashboard/Dashboard";

export const generateMetadata = ({ params }: LocaleParams) =>
  privatePageMetadata(params, "dashboardTitle");

export default async function DashboardPage({ params }: LocaleParams) {
  const locale = await initLocale(params);
  // Tasks belong to workshops: events of type "workshop" in content/events, newest first
  const workshops = getEntries("events", locale)
    .filter((e) => e.meta.type === "workshop")
    .map((e) => ({ slug: e.slug, title: e.meta.title, date: e.meta.date }));
  const tracks = getTracks().map((tr) => ({ slug: tr.slug, name: pick(tr.name, locale) }));
  return <Dashboard workshops={workshops} tracks={tracks} />;
}
