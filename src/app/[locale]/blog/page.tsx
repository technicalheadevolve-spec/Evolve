import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getEntries } from "@/lib/content";
import { initLocale, paramLocale, type LocaleParams } from "@/lib/page";
import { PageHeader } from "@/components/ui/PageHeader";
import { PostCard } from "@/components/sections/PostCard";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const t = await getTranslations({ locale: await paramLocale(params), namespace: "Blog" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function BlogPage({ params }: LocaleParams) {
  const locale = await initLocale(params);
  const t = await getTranslations();
  const posts = getEntries("blog", locale);

  return (
    <>
      <PageHeader title={t("Blog.title")} subtitle={t("Blog.subtitle")} />
      <section className="py-16">
        <div className="container-page">
          {posts.length ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <PostCard key={p.slug} href={`/blog/${p.slug}`} meta={p.meta} tags={p.meta.tags} />
              ))}
            </div>
          ) : (
            <p className="text-primary/60">{t("Common.empty")}</p>
          )}
        </div>
      </section>
    </>
  );
}
