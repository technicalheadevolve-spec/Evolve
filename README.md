<div align="center">
  <img src="public/brand/logo-primary.png" alt="EVOLVE · AISU HUE Community" width="420" />

  <h3>Evolve to create impact</h3>
  <p>Knowledge. Technology. Community.</p>

  <p>
    The official website of <strong>EVOLVE</strong>, the open-source student community at
    <strong>Horus University Egypt</strong>.
  </p>

  <p>
    <a href="https://evolve-hue.me">evolve-hue.me</a> ·
    <a href="https://www.instagram.com/evolve_hue">Instagram</a> ·
    <a href="https://forms.gle/Sh9GVM1qyrJsX6cZ8">Join us</a>
  </p>
</div>

---

## ✨ Features

- **Bilingual**: English and Arabic, with a full right-to-left layout for Arabic
- **Content as files**: events, blog posts and projects are Markdown (MDX). Team and committees are JSON. No code needed to add content.
- **Validated content**: front matter is checked at build time, so a typo fails CI instead of breaking the site
- **Static & fast**: exported to plain HTML, hosted free on GitHub Pages
- **On brand**: colours, typography and logo from the EVOLVE visual identity ([docs/brand.md](docs/brand.md))

## 🧱 Tech stack

|           |                                                              |
| --------- | ------------------------------------------------------------ |
| Framework | [Next.js 16](https://nextjs.org) (App Router, static export) |
| Language  | TypeScript (strict)                                          |
| Styling   | [Tailwind CSS 4](https://tailwindcss.com)                    |
| i18n      | [next-intl](https://next-intl.dev)                           |
| Content   | MDX + JSON, validated with [zod](https://zod.dev)            |
| Quality   | ESLint, Prettier, Husky, lint-staged, commitlint             |
| Hosting   | GitHub Pages via GitHub Actions                              |

## 🚀 Getting started

Requirements: **Node.js 20.9+** and npm.

```bash
git clone https://github.com/technicalheadevolve-spec/Evolve.git
cd Evolve
npm install
npm run dev
```

Open <http://localhost:3000>. You will be sent to `/en/` (or `/ar/` if your browser is in Arabic).

| Script              | What it does                                   |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Start the dev server with hot reload           |
| `npm run build`     | Build the static site into `out/`              |
| `npm run start`     | Serve the built `out/` folder locally          |
| `npm run lint`      | ESLint                                         |
| `npm run typecheck` | Generate route types and run TypeScript        |
| `npm run format`    | Format everything with Prettier                |
| `npm run check`     | Lint + typecheck + format check (what CI runs) |

## 📁 Project structure

```
.
├── .github/            # CI/CD workflows, issue & PR templates, CODEOWNERS
├── content/            # ✏️ All site content. Most contributions happen here.
│   ├── events/         #   one .mdx per event   (+ optional .ar.mdx translation)
│   ├── blog/           #   one .mdx per post
│   ├── projects/       #   one .mdx per project
│   ├── team.json       #   board members & leads
│   └── tracks.json     #   the 8 committees
├── docs/               # Contributor documentation
├── messages/           # UI text: en.json / ar.json
├── public/             # Static files: brand/ logos, images/, CNAME
└── src/
    ├── app/[locale]/   # Pages (one folder per route)
    ├── components/
    │   ├── layout/     #   Header, Footer, LocaleSwitcher
    │   ├── sections/   #   Hero, TracksGrid, EventCard, ...
    │   └── ui/         #   Button, Card, Badge, Icon, ...
    ├── i18n/           # Locale routing & config
    ├── lib/            # content loader, site config, helpers
    └── styles/         # globals.css with brand tokens
```

More detail in [docs/architecture.md](docs/architecture.md).

## 🤝 Contributing

Every EVOLVE member is welcome to contribute, whether it's code, content, translation or design.

- **Add an event, post, project or team member** → [docs/content-guide.md](docs/content-guide.md)
- **Branches, commits and reviews** → [docs/git-workflow.md](docs/git-workflow.md)
- **Full guide** → [CONTRIBUTING.md](CONTRIBUTING.md)

Look for issues labelled [`good first issue`](../../labels/good%20first%20issue) to get started.

## 📄 License

Code is released under the [MIT License](LICENSE). The EVOLVE name and logo are the
property of the EVOLVE community and may not be used to imply endorsement.
