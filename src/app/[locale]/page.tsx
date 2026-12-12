import { initLocale, type LocaleParams } from "@/lib/page";
import { Hero } from "@/components/sections/Hero";
import { StatsBar } from "@/components/sections/StatsBar";
import { Pillars } from "@/components/sections/Pillars";
import { CallToAction } from "@/components/sections/CallToAction";
import { CommitteeWall } from "@/components/home/CommitteeWall";
import { HomeEvents } from "@/components/home/HomeEvents";

export default async function HomePage({ params }: LocaleParams) {
  await initLocale(params);

  return (
    <>
      <Hero />
      <StatsBar />
      <Pillars />
      <CommitteeWall />
      <HomeEvents />
      <CallToAction />
    </>
  );
}
