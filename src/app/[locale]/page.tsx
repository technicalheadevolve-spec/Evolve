import { getTranslations } from "next-intl/server";
import {
  getCommitteeLeaders,
  getEntries,
  getQuiz,
  getTracks,
  pick,
  toSiteEvent,
} from "@/lib/content";
import { initLocale, type LocaleParams } from "@/lib/page";
import { site } from "@/lib/site";
import { cairoToday } from "@/lib/utils";
import { UpcomingEvents } from "@/components/events/EventLists";
import { CommitteeExplorer } from "@/components/home/CommitteeExplorer";
import { CommitteeQuiz } from "@/components/home/CommitteeQuiz";
import { Hero } from "@/components/sections/Hero";
import { StatsBar } from "@/components/sections/StatsBar";
import { Pillars } from "@/components/sections/Pillars";
import { CallToAction } from "@/components/sections/CallToAction";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";

export default async function HomePage({ params }: LocaleParams) {
  const locale = await initLocale(params);
  const t = await getTranslations("Home");
  const common = await getTranslations("Common");

  const committees = getTracks().map((track) => ({
    slug: track.slug,
    icon: track.icon,
    name: pick(track.name, locale),
    summary: pick(track.summary, locale),
    topics: track.topics.map((topic) => pick(topic, locale)),
    tools: track.tools,
    leaders: getCommitteeLeaders(track.slug).map((m) => ({
      name: m.name,
      role: pick(m.role, locale),
      photo: m.photo,
    })),
  }));
  const questions = getQuiz().map((q) => ({
    question: pick(q.question, locale),
    answers: q.answers.map((a) => ({ text: pick(a.text, locale), fits: a.fits })),
  }));

  return (
    <>
      <Hero />
      <StatsBar />
      <Pillars />

      <section className="bg-surface py-20">
        <div className="container-page">
          <SectionHeading title={t("tracksTitle")} subtitle={t("tracksSubtitle")} />
          <CommitteeExplorer committees={committees} />
        </div>
      </section>

      <section id="quiz" className="scroll-mt-16 py-20">
        <div className="container-page grid gap-x-14 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <SectionHeading align="start" title={t("quiz.title")} subtitle={t("quiz.subtitle")} />
          </div>
          <div className="min-h-[29rem] rounded-2xl border border-ink/10 bg-surface p-6 sm:p-8">
            <CommitteeQuiz
              questions={questions}
              committees={committees.map(({ leaders, ...c }) => ({
                slug: c.slug,
                icon: c.icon,
                name: c.name,
                summary: c.summary,
                topics: c.topics,
                head: leaders[0]?.name ?? null,
              }))}
              joinUrl={site.links.joinForm}
            />
          </div>
        </div>
      </section>

      <section className="bg-surface py-20">
        <div className="container-page">
          <SectionHeading title={t("eventsTitle")} subtitle={t("eventsSubtitle")} />
          <UpcomingEvents
            events={getEntries("events", locale).map(toSiteEvent)}
            builtOn={cairoToday()}
          />
          <div className="mt-10 text-center">
            <Button href="/events" variant="outline">
              {common("viewAll")}
            </Button>
          </div>
        </div>
      </section>

      <CallToAction />
    </>
  );
}
