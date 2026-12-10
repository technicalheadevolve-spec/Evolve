"use client";

import { site } from "@/lib/site";

/** Absolute URL for links in Supabase emails, e.g. /Evolve/en/dashboard/ on GitHub Pages. */
export const authRedirect = (locale: string, path: string) =>
  `${window.location.origin}${site.basePath}/${locale}/${path.replace(/^\/|\/$/g, "")}/`;
