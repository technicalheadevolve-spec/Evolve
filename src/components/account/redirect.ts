"use client";

import { site } from "@/lib/site";

/** Absolute URL for links in Supabase emails, e.g. /Evolve/en/dashboard/ on GitHub Pages. */
export const authRedirect = (locale: string, path: string) =>
  `${window.location.origin}${site.basePath}/${locale}/${path.replace(/^\/|\/$/g, "")}/`;

/**
 * Where to go after signing in: back to the event, the person's page or the leaderboard they came
 * from (?next=), otherwise the dashboard. Only those pages are accepted, so a link can't send people elsewhere.
 */
export const afterSignIn = () => {
  const next = new URLSearchParams(window.location.search).get("next") ?? "";
  return /^\/(events\/[a-z0-9-]+|member\?id=[0-9a-f-]{36}|leaderboard)$/.test(next)
    ? next
    : "/dashboard";
};
