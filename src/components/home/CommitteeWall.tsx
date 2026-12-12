import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getTracks, pick, type Track } from "@/lib/content";
import { CommitteeSymbol } from "@/components/theme/CommitteeSymbol";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** The eight committees as two rows of cartouches, each holding the committee's symbol. */
export async function CommitteeWall() {
  const t = await getTranslations("Home");
  const tracks = getTracks();
  return (
    <section className="bg-surface py-section">
      <div className="container-page">
        <SectionHeading align="start" title={t("tracksTitle")} subtitle={t("tracksSubtitle")} />
        <Row title={t("tracksTechnical")} tracks={tracks.filter((x) => x.group === "technical")} />
        <Row title={t("tracksOther")} tracks={tracks.filter((x) => x.group === "non-technical")} />
      </div>
    </section>
  );
}

async function Row({ title, tracks }: { title: string; tracks: Track[] }) {
  const locale = await getLocale();
  return (
    <div className="mt-12 first-of-type:mt-0">
      <h3 className="mb-6 text-xl font-bold text-gold-ink">{title}</h3>
      <ul className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4 lg:gap-x-8">
        {tracks.map((track) => (
          <li key={track.slug} className="relative">
            <Cartouche slug={track.slug} />
            <h4 className="mt-5 text-lg font-bold sm:text-xl">
              <Link
                href={`/tracks/${track.slug}`}
                // the whole item is the link's target
                className="peer after:absolute after:inset-0 hover:text-gold-ink"
              >
                {pick(track.name, locale)}
              </Link>
            </h4>
            <p className="mt-1 text-sm text-ink/75">{pick(track.symbol, locale)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The rope oval around a name, closed by a bar at its foot. */
function Cartouche({ slug }: { slug: string }) {
  return (
    <div className="flex w-full max-w-44 flex-col items-center">
      <div className="flex aspect-[3/4] w-full items-center justify-center rounded-cartouche border-[3px] border-secondary-600 bg-canvas p-1.5 transition-colors duration-300 [li:focus-within_&]:bg-band [li:focus-within_&]:text-secondary [li:focus-within_&]:[--turquoise:#52cfc5] [li:hover_&]:bg-band [li:hover_&]:text-secondary [li:hover_&]:[--turquoise:#52cfc5]">
        <div className="flex size-full items-center justify-center rounded-cartouche border border-secondary-600/60">
          <CommitteeSymbol slug={slug} className="w-[72%]" />
        </div>
      </div>
      <div className="mt-1 h-[3px] w-3/5 rounded-full bg-secondary-600" />
    </div>
  );
}
