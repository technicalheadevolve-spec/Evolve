# Brand guide

![EVOLVE visual identity](../public/brand/brand-board.jpg)

The EVOLVE logo combines three ideas:

| Element            | Meaning                                                                         |
| ------------------ | ------------------------------------------------------------------------------- |
| **Thoth ibis**     | Knowledge, writing, wisdom and innovation, reimagined in a modern geometric way |
| **Circle + `</>`** | Knowledge and technology                                                        |
| **Spark**          | The idea, evolution                                                             |

## Colours

| Token       | Hex       | Use                                               |
| ----------- | --------- | ------------------------------------------------- |
| `primary`   | `#0D1B2A` | Navy: text, dark sections, footer                 |
| `secondary` | `#F5A623` | Gold: buttons, highlights, icons                  |
| `accent`    | `#E74C3C` | Red: underlines, badges, the spark. Use sparingly |
| `neutral`   | `#F7F7F7` | Page background                                   |

Use the Tailwind tokens (`bg-primary`, `text-secondary`...) and never raw hex values in components.

## Typography

- **Headings**: Montserrat, extra-bold, close to the geometric EVOLVE wordmark
- **Body**: Inter
- **Arabic**: Cairo (headings and body)

## Lockups

| Lockup                                 | Use                                 |
| -------------------------------------- | ----------------------------------- |
| Primary (icon + wordmark side by side) | Hero, README, social cards          |
| Stacked (icon above wordmark)          | Footer, square spaces               |
| Icon only                              | Navbar, favicon, app icons, avatars |

## Taglines

- **Evolve to create impact** · **Knowledge. Technology. Community.**
- Pillars: **Learn · Build · Create · Evolve**

## ⚠️ Logo files needed

The files in `public/brand/` are **temporary crops from the brand board image**. They are
low-resolution. The Media committee or the designer should replace them with official exports,
**keeping the same file names** so nothing else needs to change:

| File                    | Needed format                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| `logo-primary.png`      | Primary lockup, transparent background, ≥ 1800 px wide (SVG even better: add `logo-primary.svg`) |
| `logo-icon.png`         | Icon only, transparent background, for light backgrounds                                         |
| `logo-icon-dark.png`    | Icon only, for dark backgrounds                                                                  |
| `logo-stacked-dark.png` | Stacked lockup for dark backgrounds (footer)                                                     |
| `app-icon.png`          | Square app icon (also used for `src/app/icon.png` favicon)                                       |
| `brand-board.jpg`       | The full identity board                                                                          |
