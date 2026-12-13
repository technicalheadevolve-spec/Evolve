import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getEntry, getSlugs, getTrack, pick } from "@/lib/content";
import { initLocale, localizedSlugParams, type SlugParams } from "@/lib/page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Mdx } from "@/components/ui/Mdx";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { TranslationNotice } from "@/components/sections/TranslationNotice";

export const dynamicParams = false;

export function generateStaticParams() {
  return localizedSlugParams(getSlugs("projects"));
}

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = getEntry("projects", slug, locale);
  if (!p) return {};
  return {
    title: p.meta.title,
    description: p.meta.summary,
    // shared links (WhatsApp, Facebook) show the project's picture
    ...(p.meta.cover && { openGraph: { images: [p.meta.cover] } }),
  };
}

export default async function ProjectPage({ params }: SlugParams) {
  const locale = await initLocale(params);
  const project = getEntry("projects", (await params).slug, locale);
  if (!project) notFound();
  const t = await getTranslations();
  const track = project.meta.track ? getTrack(project.meta.track) : undefined;

  return (
    <>
      <PageHeader
        eyebrow={track ? pick(track.name, locale) : undefined}
        title={project.meta.title}
        subtitle={project.meta.summary}
      />
      <section className="py-16">
        <div className="container-page grid gap-10 lg:grid-cols-[2fr_1fr]">
          <article>
            <TranslationNotice translated={project.translated} />
            {project.meta.cover && (
              <Image
                src={project.meta.cover}
                alt={project.meta.coverAlt ?? ""}
                width={1280}
                height={720}
                preload
                sizes="(min-width: 1024px) 48rem, 90vw"
                className="mb-8 h-auto w-full rounded-2xl"
              />
            )}
            <Mdx source={project.body} />
          </article>
          <aside className="h-fit space-y-6 rounded-2xl bg-surface p-6 shadow-sm">
            {project.meta.tech.length > 0 && (
              <div>
                <h2 className="mb-3 text-sm font-bold tracking-widest text-ink/60 uppercase">
                  {t("Projects.tech")}
                </h2>
                <div className="flex flex-wrap gap-2" dir="ltr">
                  {project.meta.tech.map((x) => (
                    <Badge key={x}>{x}</Badge>
                  ))}
                </div>
              </div>
            )}
            {project.meta.members.length > 0 && (
              <div>
                <h2 className="mb-3 text-sm font-bold tracking-widest text-ink/60 uppercase">
                  {t("Projects.members")}
                </h2>
                <ul className="space-y-1 text-ink/80">
                  {project.meta.members.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
            {project.meta.supervisor && (
              <div>
                <h2 className="mb-3 text-sm font-bold tracking-widest text-ink/60 uppercase">
                  {t("Projects.supervisor")}
                </h2>
                <p className="text-ink/80">
                  <bdi>{project.meta.supervisor}</bdi>
                </p>
              </div>
            )}
            {project.meta.repo && (
              <Button href={project.meta.repo} variant="secondary" className="w-full">
                <Icon name="github" className="size-4" />
                {t("Common.viewRepo")}
              </Button>
            )}
            {project.meta.demo && (
              <Button href={project.meta.demo} className="w-full">
                {t("Common.viewDemo")}
                <Icon name="external" className="size-4" />
              </Button>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
