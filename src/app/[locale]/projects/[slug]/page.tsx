import type { Metadata } from "next";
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
  return p ? { title: p.meta.title, description: p.meta.summary } : {};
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
            <Mdx source={project.body} />
          </article>
          <aside className="h-fit space-y-6 rounded-2xl bg-white p-6 shadow-sm">
            {project.meta.tech.length > 0 && (
              <div>
                <h2 className="mb-3 text-sm font-bold tracking-widest text-primary/60 uppercase">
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
                <h2 className="mb-3 text-sm font-bold tracking-widest text-primary/60 uppercase">
                  {t("Projects.members")}
                </h2>
                <ul className="space-y-1 text-primary/80">
                  {project.meta.members.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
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
