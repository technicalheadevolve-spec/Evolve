/**
 * The EVOLVE logo, drawn as vectors, and the files made from it.
 *
 *   node scripts/logo.mjs
 *
 * Redrawn from the visual identity board (public/brand/brand-board.jpg), in the units of the old
 * 890 x 360 picture. Change the drawing here, never the files in public/brand or
 * src/components/brand/logo-art.json by hand.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.join(import.meta.dirname, "..");
const gold = "#f5a623";
const red = "#e74c3c";
const navy = "#0d1b2a";
const white = "#ffffff";

const stroke = (color, width, d, caps = "round") => ({ color, width, caps, d });
const fill = (color, d) => ({ color, d });
const path_ = ({ color, width, caps, d }) =>
  width
    ? `<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="${caps}" stroke-linejoin="round" d="${d}"/>`
    : // the thin outline only softens the corners, as on the board
      `<path fill="${color}" stroke="${color}" stroke-width=".8" stroke-linejoin="round" fill-rule="evenodd" d="${d}"/>`;
const draw = (parts) => parts.map(path_).join("");

/** The ibis: 290 x 360. `ink` is navy on light backgrounds and white on dark ones. */
const icon = (ink) => [
  // the disc behind the head, running into the breast and the pen nib
  stroke(
    gold,
    9.4,
    "M42.1 127A112 112 0 1 1 242.6 205.6C232.5 214 216 224.8 199 224.8C184 224.8 170.5 220 159 213.6C144 222 134.9 237.500 134.9 256V314L158.2 342.600L184 314L159 274.4H194.2",
    "butt",
  ),
  fill(gold, "M37.4 126.5H46.9L46.6 128.6L37 137.6Z"),
  stroke(gold, 9.4, "M194.2 274.4h.01"),
  // the piece of it under the beak
  stroke(gold, 9.4, "M51.2 165.4Q57.9 181.3 68.6 196", "butt"),
  // wing and neck feathers
  stroke(gold, 9.4, "M158.800 251H199C222.5 251 240.5 236.5 252 215.8"),
  stroke(gold, 9.4, "M63 310V256C63 213.5 94 171.5 137 155.2"),
  stroke(gold, 9.4, "M137 155.2L140.5 154", "butt"),
  stroke(gold, 9.4, "M86 310V252C86 225 105.5 198.5 131.2 183.4"),
  stroke(gold, 9.4, "M110 310V254C110 233 123 213 141.8 200.7"),
  // head, beak and body; the holes are the mouth and face, the body, and a glint on the crown
  fill(
    ink,
    "M16.600 174.600C42 143.500 76 112 121 86.200C126.500 69 144 58.400 167 58.400C215 58.400 250.400 95 250.400 146C250.400 184 229 207.600 199.600 207.600C170 207.600 151.600 184 151.600 153.500C151.600 137 157.500 122.500 167.800 111.800L160.800 106.200C156 109.300 149 109.600 138.500 110.600C104 115.500 66 138.500 21.600 178.400A3.600 3.600 0 0 1 16.600 174.600Z" +
      "M59.500 138.800C80 120.500 104 104.500 130 91.800C130.500 82.500 136 75.500 145.800 73.900C141 76.200 137.200 80 137.200 84.200A9.500 9.500 0 0 0 156.200 84.200C156.200 81.200 158.500 80 161 80H165.700C167.500 88.500 161.500 96 152.500 98.700C142 101.600 132 102.600 121 105.600C97 112.200 80 123.500 59.500 138.800Z" +
      "M175 83.200C211 86 237.800 112 237.800 148.500C237.800 177 222 197 199.600 197C177 197 161.700 178.500 161.700 152.500C161.700 136.500 168 124 178.800 112.400C177.500 107 174 102.500 169.800 98.900C174 94.500 175.600 89 175 83.200Z" +
      "M164.500 68C177 67.800 189 71.500 200 78.600C190 77.700 173.500 76.200 164.500 68Z" +
      "M142.800 83.600a3.800 3.800 0 1 0 7.600 0a3.800 3.800 0 1 0 -7.600 0Z",
  ),
  // </>
  stroke(ink, 6.4, "M188.200 140.300L176.200 151.600L188.200 163", "butt"),
  stroke(ink, 6.4, "M205.800 133.200L195.800 168.800", "butt"),
  stroke(ink, 6.4, "M212.300 140.300L224.300 151.800L212.300 163.200", "butt"),
  // spark
  stroke(red, 8.6, "M223.200 11V25.400M248.300 41.200L257.900 30.800M264 66H279"),
];

/** EVOLVE */
const letters = [
  "M324.200 118.200H394V136H342.400V159.800H386.200V176.800H342.400V202H396.600V219.200H324.200Z",
  "M409.400 118.200H430.200L456.500 190.600L480.500 127.200L497.700 135.600L465.800 219.200H448Z",
  "M510.300 168.800a52.100 52.600 0 1 0 104.200 0a52.100 52.600 0 1 0 -104.200 0ZM529.300 168.800a33.100 34.500 0 1 1 66.200 0a33.100 34.500 0 1 1 -66.200 0Z",
  "M633.500 118.200H653V202H699V219.200H633.500Z",
  "M690 118.200H711L737.400 190.600L763.700 118.200H784.800L746.200 219.200H728.400Z",
  "M801 159.600H855.400V176.400H819.200V202H870.800V219.200H801Z",
];
/** the gold tips of the V and the last E */
const tips = [
  fill(gold, "M469.400 112.800L494 111.600Q504.500 112 502.200 121.200L499.600 127.800Z"),
  fill(gold, "M801 119.200H867V136.800H801Z"),
];
const name = (ink) => [fill(ink, letters.join("")), ...tips];

/** AISU HUE, COMMUNITY */
const community = (ink) => [
  fill(
    ink,
    "M445.500 280L458 246.400H465.500L477.700 280H469.800L467.100 272.600H456L453.300 280ZM458.300 266.300H464.900L461.600 256.800Z" +
      "M491.400 246.400H498.700V280H491.400Z" +
      "M621.400 246.400H628.700V259.600H642.600V246.400H650V280H642.600V266H628.700V280H621.400Z" +
      "M711.400 246.400H734.700V252.900H718.700V259.700H731.900V266H718.700V273.500H734.700V280H711.400Z",
  ),
  stroke(
    ink,
    7.2,
    "M535.300 252.500C533 250 529.800 248.700 526.200 248.700C521 248.700 517.600 251.400 517.600 255.400C517.600 264.800 534.400 260.800 534.400 270.600C534.400 274.800 530.600 277.500 525.600 277.500C521.600 277.500 518 275.900 515.500 272.900" +
      "M556.200 246.400V266.400A11.100 11.100 0 0 0 578.400 266.400V246.400" +
      "M670 246.400V266.600A10.850 10.850 0 0 0 691.700 266.600V246.400",
    "butt",
  ),
  stroke(
    red,
    4.4,
    "M466.700 300A9.900 9.900 0 1 0 466.700 314" +
      "M483.100 307a9.900 9.900 0 1 0 19.800 0a9.900 9.900 0 1 0 -19.800 0" +
      "M522.200 316.600V297.800L531.200 310.200L540.200 297.800V316.600" +
      "M560.200 316.600V297.800L569.400 310.200L578.600 297.800V316.600" +
      "M598.800 297.800V308.700A7.700 7.700 0 0 0 614.200 308.700V297.800" +
      "M633.300 316.600V297.800L648.500 316.600V297.800" +
      "M669.400 297.800V316.600" +
      "M689 298H703.400M696.200 298V316.600" +
      "M720 297.800L727.800 307.800L735.600 297.800M727.800 307.800V316.600",
  ),
  stroke(gold, 3.2, "M330.500 307H424M762 307H856.500"),
];

// 169.500 -> 169.5
const tidy = (text) => text.replace(/(\.\d*?)0+(?=[^\d]|$)/g, (_, d) => (d === "." ? "" : d));
const svg = (width, height, body) =>
  tidy(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${body}</svg>\n`,
  );

const primary = (ink) => svg(890, 360, draw([...icon(ink), ...name(ink), ...community(ink)]));
/** The icon over the words, for the footer. */
const stacked = (ink) =>
  svg(
    560,
    531,
    `<g transform="translate(138 0) scale(.92)">${draw(icon(ink))}</g>` +
      `<g transform="translate(-317.500 210)">${draw([...name(ink), ...community(ink)])}</g>`,
  );

export const files = {
  "logo-icon.svg": svg(290, 360, draw(icon(navy))),
  "logo-icon-on-dark.svg": svg(290, 360, draw(icon(white))),
  "logo-primary.svg": primary(navy),
  "logo-primary-on-dark.svg": primary(white),
  "logo-stacked-on-dark.svg": stacked(white),
};

const brand = path.join(root, "public/brand");
for (const [file, text] of Object.entries(files)) fs.writeFileSync(path.join(brand, file), text);

/** The same parts for components/brand/Logo.tsx, which draws them one after the other. */
const names = { [gold]: "gold", [red]: "red", ink: "ink" };
const data = (parts) => parts.map((p) => ({ ...p, color: names[p.color], d: tidy(p.d) }));
fs.writeFileSync(
  path.join(root, "src/components/brand/logo-art.json"),
  `${JSON.stringify(
    {
      icon: data(icon("ink")),
      letters: data(letters.map((d) => fill("ink", d))),
      tips: data(tips),
      community: data(community("ink")),
    },
    null,
    2,
  )}\n`,
);

/** Pictures, for the places that don't take an SVG. */
const picture = (text, width) => sharp(Buffer.from(text), { density: 72 * 6 }).resize({ width });
// link previews: on the light page colour, since some apps show see-through pictures on black
await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#f7f7f7" } })
  .composite([{ input: await picture(files["logo-primary.svg"], 940).png().toBuffer() }])
  .png({ palette: true })
  .toFile(path.join(brand, "share.png"));
// browser tab and home screen
const tab = await sharp(Buffer.from(files["logo-icon.svg"]), { density: 72 * 6 })
  .resize({ height: 400 })
  .png()
  .toBuffer();
await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" rx="96" fill="${white}"/></svg>`,
  ),
)
  .composite([{ input: tab }])
  .png({ palette: true })
  .toFile(path.join(root, "src/app/icon.png"));
