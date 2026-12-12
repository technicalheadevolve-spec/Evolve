import { getEntries, getLeaderPhotos, getTracks, pick, toSiteEvent } from "@/lib/content";
import { initLocale, privatePageMetadata, type LocaleParams } from "@/lib/page";
import { Dashboard } from "@/components/dashboard/Dashboard";

export const generateMetadata = ({ params }: LocaleParams) =>
  privatePageMetadata(params, "dashboardTitle");

export default async function DashboardPage({ params }: LocaleParams) {
  const locale = await initLocale(params);
  const events = getEntries("events", locale)
    .map(toSiteEvent)
    .map(({ slug, href, title, date, type }) => ({ slug, href, title, date, type }));
  const tracks = getTracks().map((tr) => ({ slug: tr.slug, name: pick(tr.name, locale) }));
  return <Dashboard builtEvents={events} tracks={tracks} photos={getLeaderPhotos()} />;
}
