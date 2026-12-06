# Contributing to the EVOLVE website

Thank you for helping EVOLVE evolve! 🎉 This guide covers everything from fixing a typo to building a new page.

## Ways to contribute

| You want to...                | Do this                                                                                    |
| ----------------------------- | ------------------------------------------------------------------------------------------ |
| Report a bug                  | [Open a bug report](../../issues/new?template=bug_report.yml)                              |
| Suggest an idea               | [Open a feature request](../../issues/new?template=feature_request.yml)                    |
| Add an event, post or project | Follow [docs/content-guide.md](docs/content-guide.md), or open the matching issue template |
| Translate                     | Edit `messages/ar.json` or add `<slug>.ar.mdx` files                                       |
| Write code                    | Pick an issue, then read on                                                                |

## Development workflow

1. **Pick or open an issue** and comment that you are working on it.
2. **Fork** the repo (or create a branch if you are a maintainer).
3. **Create a branch** from `main`, named after the work:
   `feat/events-filter`, `fix/navbar-rtl`, `content/ctf-workshop-march`, `docs/readme-setup`
4. **Install and run**: `npm install`, then `npm run dev`.
5. **Commit** using [Conventional Commits](docs/git-workflow.md#commit-messages). A git hook checks the format.
6. **Check** before pushing: `npm run check && npm run build`.
7. **Open a pull request** and fill in the template. CI must pass, and one maintainer must approve.

## Code guidelines

- **TypeScript strict**: no `any`. Types for content come from the zod schemas in `src/lib/content.ts`.
- **Server components by default**. Add `"use client"` only for interactivity (state, events).
- **No hard-coded UI text**. Put every string in `messages/en.json` **and** `messages/ar.json`.
- **RTL-safe styling**: use logical Tailwind classes (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`) instead of `ml-*`, `mr-*`, `left-*`, `right-*`. Flip directional icons with `rtl:rotate-180`.
- **Theme-aware colours**: use `text-ink`, `bg-canvas`, `bg-surface`, `bg-band` and `text-gold-ink`, so pages work in light **and** dark mode. Use the fixed brand colours (`secondary`, `accent`) only for accents. Check every change in both themes. See [docs/brand.md](docs/brand.md#dark-mode).
- **Internal links**: import `Link` from `@/i18n/navigation`, never from `next/link`, so the locale is kept.
- **Accessibility**: images need `alt` text (`alt=""` for decorative ones), interactive elements need to be reachable by keyboard, and colour contrast must stay readable.
- Keep components small and reusable. Put a new UI primitive in `components/ui`, and a page block in `components/sections`.

## Code of conduct

By participating you agree to our [Code of Conduct](CODE_OF_CONDUCT.md).
