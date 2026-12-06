import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { getSlugs, getTracks } from "@/lib/content";
import { navItems, site } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "",
    ...navItems.map((n) => n.href),
    "/join",
    ...getTracks().map((t) => `/tracks/${t.slug}`),
    ...getSlugs("events").map((s) => `/events/${s}`),
    ...getSlugs("blog").map((s) => `/blog/${s}`),
    ...getSlugs("projects").map((s) => `/projects/${s}`),
  ];
  return routing.locales.flatMap((locale) =>
    paths.map((p) => ({ url: `${site.url}/${locale}${p}/` })),
  );
}
