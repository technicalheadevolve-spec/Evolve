"use client";

import { site } from "@/lib/site";

/** Absolute URL for links in Supabase emails, e.g. /Evolve/en/dashboard/ on GitHub Pages. */
export const authRedirect = (locale: string, path: string) =>
  `${window.location.origin}${site.basePath}/${locale}/${path.replace(/^\/|\/$/g, "")}/`;

/**
 * Where to go after signing in: back to the event the person came from (?next=/events/<slug>),
 * otherwise the dashboard. Only event pages are accepted, so a link can't send people elsewhere.
 */
export const afterSignIn = () => {
  const next = new URLSearchParams(window.location.search).get("next") ?? "";
  return /^\/events\/[a-z0-9-]+$/.test(next) ? next : "/dashboard";
};
