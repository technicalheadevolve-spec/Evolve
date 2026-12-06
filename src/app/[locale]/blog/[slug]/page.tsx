import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getEntry, getSlugs } from "@/lib/content";
import { initLocale, localizedSlugParams, type SlugParams } from "@/lib/page";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/PageHeader";
import { Mdx } from "@/components/ui/Mdx";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { TranslationNotice } from "@/components/sections/TranslationNotice";

export const dynamicParams = false;

export function generateStaticParams() {
  return localizedSlugParams(getSlugs("blog"));
}

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = getEntry("blog", slug, locale);
  return p ? { title: p.meta.title, description: p.meta.summary } : {};
}

export default async function PostPage({ params }: SlugParams) {
  const locale = await initLocale(params);
  const post = getEntry("blog", (await params).slug, locale);
  if (!post) notFound();
  const t = await getTranslations("Common");

  return (
    <>
      <PageHeader
        eyebrow={`${formatDate(post.meta.date, locale)} · ${t("by")} ${post.meta.author}`}
        title={post.meta.title}
        subtitle={post.meta.summary}
      />
      <section className="py-16">
        <article className="container-page max-w-3xl">
          <TranslationNotice translated={post.translated} />
          <Mdx source={post.body} />
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-primary/10 pt-6">
            <div className="flex flex-wrap gap-2">
              {post.meta.tags.map((tag) => (
                <Badge key={tag} tone="muted">
                  {tag}
                </Badge>
              ))}
            </div>
            <Button href="/blog" variant="outline">
              {t("back")}
            </Button>
          </div>
        </article>
      </section>
    </>
  );
}
