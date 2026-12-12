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

## Dark mode

The site has a light and a dark theme (toggle in the header; it follows the visitor's system setting
until they choose). Components use **semantic tokens** that change with the theme:

| Token      | Light     | Dark      | Use                                        |
| ---------- | --------- | --------- | ------------------------------------------ |
| `ink`      | `#0D1B2A` | `#E6EBF1` | Body text, borders (`border-ink/10`)       |
| `canvas`   | `#F7F7F7` | `#07111B` | Page background                            |
| `surface`  | `#FFFFFF` | `#0E1C2B` | Cards, light sections                      |
| `band`     | `#0D1B2A` | `#112538` | Navy sections: page headers, stats, footer |
| `gold-ink` | `#9A5F00` | `#F5A623` | Gold text and icons on light backgrounds   |

Bright gold `#F5A623` is too light to read on white (about 2:1), so gold text on light backgrounds
uses `gold-ink`, which meets WCAG AA. Gold on navy stays bright gold.

Tokens are defined in `src/styles/globals.css`. Dark styles use the `dark:` variant only when a
token can't express the difference.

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

## Logo files

The logo is a vector drawing, so it stays sharp at any size. It was redrawn from the identity board,
and lives in `scripts/logo.mjs`. To change it, edit the drawing there and run
`node scripts/logo.mjs`, which writes all of these again:

| File                                           | Use                                              |
| ---------------------------------------------- | ------------------------------------------------ |
| `logo-primary.svg`, `logo-primary-on-dark.svg` | Icon and wordmark, for light / dark areas        |
| `logo-icon.svg`, `logo-icon-on-dark.svg`       | Icon only, for light / dark areas                |
| `logo-stacked-on-dark.svg`                     | Icon above the wordmark, for the footer          |
| `share.png`                                    | The picture shown when a link is shared          |
| `src/app/icon.png`                             | Browser tab icon                                 |
| `src/components/brand/logo-art.json`           | The same drawing in parts, for the animated logo |

`brand-board.jpg` is the full identity board. If the designer has the original vector files, they can
replace the SVGs under the same names; then remove the script.
