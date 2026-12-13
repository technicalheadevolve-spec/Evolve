/**
 * Makes smaller copies of every picture in public/images, so a phone downloads a picture the
 * size it shows. next/image asks for them through src/lib/image-loader.ts.
 *
 *   public/images/events/trip/1-bus.webp  ->  public/_img/events/trip/1-bus-640.webp, ...
 *
 * Runs before `next dev` and `next build`. The copies are not in git; a copy newer than its
 * picture is kept, so later runs are quick.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

/** Keep in step with images.deviceSizes and images.imageSizes in next.config.ts. */
export const widths = [64, 128, 256, 384, 640, 828, 1080, 1600];

const root = path.join(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")),
  "..",
);
const from = path.join(root, "public/images");
const to = path.join(root, "public/_img");

const pictures = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const file = path.join(dir, e.name);
    if (e.isDirectory()) return pictures(file);
    return /\.(webp|jpe?g|png)$/i.test(e.name) ? [file] : [];
  });

let made = 0;
for (const file of pictures(from)) {
  const base = path.join(to, path.relative(from, file)).replace(/\.\w+$/, "");
  const changed = fs.statSync(file).mtimeMs;
  fs.mkdirSync(path.dirname(base), { recursive: true });
  for (const width of widths) {
    const out = `${base}-${width}.webp`;
    if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= changed) continue;
    // never larger than the picture itself: a small photo is copied at its own size
    await sharp(file).resize({ width, withoutEnlargement: true }).webp({ quality: 78 }).toFile(out);
    made++;
  }
}
console.log(`images: ${made} copies made in public/_img`);
