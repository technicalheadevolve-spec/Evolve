import { Suspense } from "react";
import { getEntries, getTracks, pick } from "@/lib/content";
import { initLocale, privatePageMetadata, type LocaleParams } from "@/lib/page";
import { MemberPage } from "@/components/member/MemberPage";

export const generateMetadata = ({ params }: LocaleParams) =>
  privatePageMetadata(params, "memberTitle");

/** One static page for everyone: who it shows comes from ?id=, read in the browser. */
export default async function Page({ params }: LocaleParams) {
  const locale = await initLocale(params);
  // newest first
  const events = getEntries("events", locale).map((e) => ({
    slug: e.slug,
    title: e.meta.title,
    date: e.meta.date,
    workshop: e.meta.type === "workshop",
  }));
  const tracks = getTracks().map((tr) => ({ slug: tr.slug, name: pick(tr.name, locale) }));
  return (
    <Suspense>
      <MemberPage events={events} tracks={tracks} />
    </Suspense>
  );
}
