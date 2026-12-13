import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getEntries } from "@/lib/content";
import { initLocale, paramLocale, type LocaleParams } from "@/lib/page";
import { PageHeader } from "@/components/ui/PageHeader";
import { PostCard } from "@/components/sections/PostCard";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const t = await getTranslations({ locale: await paramLocale(params), namespace: "Projects" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function ProjectsPage({ params }: LocaleParams) {
  const locale = await initLocale(params);
  const t = await getTranslations();
  const projects = getEntries("projects", locale);

  return (
    <>
      <PageHeader title={t("Projects.title")} subtitle={t("Projects.subtitle")} />
      <section className="py-16">
        <div className="container-page">
          {projects.length ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((p, i) => (
                <PostCard
                  key={p.slug}
                  href={`/projects/${p.slug}`}
                  meta={p.meta}
                  tags={p.meta.tech}
                  first={i < 3}
                />
              ))}
            </div>
          ) : (
            <p className="text-ink/60">{t("Common.empty")}</p>
          )}
        </div>
      </section>
    </>
  );
}
