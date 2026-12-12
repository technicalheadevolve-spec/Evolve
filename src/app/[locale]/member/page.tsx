import { Suspense } from "react";
import { getEntries, getTracks, pick, toSiteEvent } from "@/lib/content";
import { initLocale, privatePageMetadata, type LocaleParams } from "@/lib/page";
import { MemberPage } from "@/components/member/MemberPage";

export const generateMetadata = ({ params }: LocaleParams) =>
  privatePageMetadata(params, "memberTitle");

/** One static page for everyone: who it shows comes from ?id=, read in the browser. */
export default async function Page({ params }: LocaleParams) {
  const locale = await initLocale(params);
  const events = getEntries("events", locale)
    .map(toSiteEvent)
    .map(({ slug, href, title, date, type }) => ({ slug, href, title, date, type }));
  const tracks = getTracks().map((tr) => ({ slug: tr.slug, name: pick(tr.name, locale) }));
  return (
    <Suspense>
      <MemberPage builtEvents={events} tracks={tracks} />
    </Suspense>
  );
}
