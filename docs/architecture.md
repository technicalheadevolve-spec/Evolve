# Architecture

## Overview

The site is a **Next.js App Router** project, exported as **static HTML** (`output: "export"` in
`next.config.ts`). The build turns every page × locale into a file in `out/`, which GitHub Pages serves.
There is no server at runtime.

```
content/*.mdx|json ──► src/lib/content.ts (read + zod validate) ──► pages in src/app/[locale]
messages/*.json    ──► next-intl                                 ──► components (useTranslations)
```

## Routing & i18n

- Every page lives under `src/app/[locale]/`, with `generateStaticParams` producing `en` and `ar`.
- `src/i18n/routing.ts` defines the locales. `src/i18n/request.ts` loads `messages/<locale>.json`.
- `src/app/[locale]/layout.tsx` renders `<html lang dir>`. Arabic gets `dir="rtl"` and the Cairo font.
- Static export has no middleware, so `src/app/page.tsx` is a tiny redirect page that sends `/` to
  `/ar/` for Arabic browsers and `/en/` for everyone else.
- Every page calls `initLocale(params)` from `src/lib/page.ts` first. It validates the locale and
  enables static rendering.
- Dynamic routes (`[slug]`) set `dynamicParams = false` and list their slugs with `localizedSlugParams`.

## Content layer (`src/lib/content.ts`)

- **JSON** (`tracks.json`, `team.json`): bilingual fields are `{ "en": "...", "ar": "..." }`. Use `pick(value, locale)`.
- **MDX** (`events/`, `blog/`, `projects/`): front matter parsed by `gray-matter`, validated by zod,
  and the body rendered by `next-mdx-remote/rsc` in `components/ui/Mdx.tsx`.
- `<slug>.ar.mdx` overrides `<slug>.mdx` on the Arabic site.
- To add a field: update the zod schema. TypeScript then shows every place to update.
- To add a collection: add a schema to `collections`, create `content/<name>/`, and add a route.

## Styling

- Tailwind CSS 4, configured in CSS (`src/styles/globals.css` → `@theme`). There is no `tailwind.config.js`.
- Brand colours are tokens: `bg-primary`, `text-secondary`, `border-accent`, `bg-neutral`.
- Fonts come from `next/font/google`: Montserrat (headings), Inter (body), Cairo (Arabic).

## Dark mode

- A `.dark` class on `<html>` switches the theme (`@custom-variant dark` in `globals.css`).
- `themeScript` in `src/lib/theme.ts` runs inline in `<head>` before paint: saved choice
  (localStorage `evolve-theme`) or the OS preference. No flash of the wrong theme.
- `ThemeToggle` saves the visitor's choice. `useIsDark()` lets client components react to changes
  (the three.js scene rebuilds with the new colours).
- Prefer the semantic colour tokens (`ink`, `canvas`, `surface`, `band`, `gold-ink`) over `dark:` classes.

## Components

| Folder                | Contains                                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------------------- |
| `components/ui`       | Small, generic primitives: Button, Card, Badge, Icon, SectionHeading, PageHeader, Mdx, CountUp, Segmented |
| `components/sections` | Page blocks built from primitives: Hero, StatsBar, Pillars, TracksGrid, EventCard, PostCard, CallToAction |
| `components/home`     | Interactive blocks of the home page: CommitteeExplorer, CommitteeQuiz                                     |
| `components/events`   | Attend (RSVP, add to calendar), EventLists (files + dashboard events together), LiveEventPage             |
| `components/brand`    | The animated logo: LogoIntro (home page), LogoIcon (header, loading). Its moves are in `globals.css`      |
| `components/layout`   | Header (client: mobile menu, active link), Footer, LocaleSwitcher                                         |

## Deployment

`.github/workflows/deploy.yml` builds on every push to `main` and publishes `out/` to GitHub Pages.
`public/CNAME` keeps the custom domain, and `public/.nojekyll` stops Jekyll from hiding `_next/`.

To move to Vercel or Netlify later, import the repo there. The static export works as is.
