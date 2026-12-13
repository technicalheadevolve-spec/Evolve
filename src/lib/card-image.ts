/**
 * Draws a member's card as a picture they can save and share. Browser only.
 *
 * The sky on it is theirs: one star for every award, the bigger the award the bigger the star, joined
 * by the shortest lines that connect them all. A new award adds a star and leaves the others in place.
 */
import { site } from "@/lib/site";

export const cardSize = { width: 1080, height: 1350 };

export type CardFacts = {
  /** seeds the sky, so everyone's is different and stays the same */
  id: string;
  name: string;
  /** committee, or the person's role when they lead */
  line: string;
  leader: boolean;
  rtl: boolean;
  /** the amount of every award that counts, oldest first */
  awards: number[];
  /** a square picture of them, as a data URL; it sits in the middle of the sky like a moon */
  photo?: string | null;
  stats: { value: string; label: string }[];
};

const margin = 88;
const gold = "#f5a623";
const sky = { left: 110, right: cardSize.width - 110, top: 270, bottom: 770 };

/** `edge`: how far out from its middle a star's lines start */
type Star = { x: number; y: number; r: number; edge?: number };

const moon: Star = { x: cardSize.width / 2, y: 512, r: 186, edge: 186 };

const distance = (a: Star, b: Star) =>
  Math.hypot(a.x - b.x, a.y - b.y) - (a.edge ?? 0) - (b.edge ?? 0);

/** A small seeded random generator (mulberry32): the same seed gives the same numbers. */
function randomFrom(seed: string) {
  let a = 0;
  for (const c of seed) a = (Math.imul(a, 31) + c.charCodeAt(0)) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** With a photo, the photo comes first and the stars keep clear of it. */
function starsFor(id: string, awards: number[], photo: boolean): Star[] {
  const random = randomFrom(id);
  const stars: Star[] = photo ? [moon] : [];
  for (const amount of awards) {
    // of a few random spots, take the one furthest from the other stars
    let best: Star | undefined;
    let bestGap = -1;
    for (let i = 0; i < 12 || !best; i++) {
      const spot: Star = {
        x: sky.left + random() * (sky.right - sky.left),
        y: sky.top + random() * (sky.bottom - sky.top),
        r: Math.min(8 + amount * 0.22, 22),
      };
      if (photo && distance(moon, spot) < 46) continue;
      const gap = Math.min(Infinity, ...stars.map((s) => distance(s, spot)));
      if (gap > bestGap) [best, bestGap] = [spot, gap];
    }
    stars.push(best!);
  }
  return stars;
}

/** The lines between the stars: a minimum spanning tree (Prim), so they never cross the sky. */
function linesBetween(stars: Star[]): [Star, Star][] {
  const lines: [Star, Star][] = [];
  const waiting = new Map(stars.slice(1).map((s) => [s, stars[0]]));
  while (waiting.size > 0) {
    const [star, near] = [...waiting].reduce((a, b) =>
      distance(b[0], b[1]) < distance(a[0], a[1]) ? b : a,
    );
    lines.push([star, near]);
    waiting.delete(star);
    for (const [s, n] of waiting) if (distance(s, star) < distance(s, n)) waiting.set(s, star);
  }
  return lines;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

/** Splits a name into at most two lines, as even as possible. */
function twoLines(name: string) {
  const words = name.split(/\s+/);
  let best = [name];
  let bestLength = Infinity;
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const longest = Math.max(lines[0].length, lines[1].length);
    if (longest < bestLength) [best, bestLength] = [lines, longest];
  }
  return best;
}

export async function drawCard(facts: CardFacts): Promise<Blob> {
  const { width, height } = cardSize;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");

  const css = getComputedStyle(document.documentElement);
  const latin = css.getPropertyValue("--font-montserrat");
  const arabic = css.getPropertyValue("--font-cairo");
  // Montserrat has no Arabic letters, and its fallback font would draw them instead of Cairo
  const font = (text: string, weight: number, size: number) =>
    `${weight} ${size}px ${/[؀-ۿ]/.test(text) ? arabic : latin}, sans-serif`;

  const [logo, photo] = await Promise.all([
    loadImage(`${site.basePath}/brand/logo-icon-on-dark.svg`),
    facts.photo ? loadImage(facts.photo) : null,
    // The page may not have used these weights yet, and a canvas doesn't wait for fonts. A font
    // that can't load must not stop the card: the fallback faces stand on Arial, which phones and
    // Linux don't have, and then the text is drawn in the next font that is there.
    ...[facts.name, facts.line, "EVOLVE 0123", ...facts.stats.map((s) => s.label)].flatMap((text) =>
      [600, 800].map((weight) => document.fonts.load(font(text, weight, 40), text).catch(() => [])),
    ),
  ]);

  // the side text starts from, and the direction it runs in
  const start = facts.rtl ? width - margin : margin;
  const end = width - start;
  const forward = facts.rtl ? -1 : 1;

  const write = (
    text: string,
    x: number,
    y: number,
    o: { size: number; weight?: number; color?: string; align?: CanvasTextAlign; ltr?: boolean },
  ) => {
    ctx.font = font(text, o.weight ?? 600, o.size);
    ctx.fillStyle = o.color ?? "#ffffff";
    ctx.direction = facts.rtl && !o.ltr ? "rtl" : "ltr";
    ctx.textAlign = o.align ?? (facts.rtl ? "right" : "left");
    ctx.fillText(text, x, y);
    return ctx.measureText(text).width;
  };
  const fits = (text: string, weight: number, size: number, max: number) => {
    let s = size;
    for (; s > 24; s -= 2) {
      ctx.font = font(text, weight, s);
      if (ctx.measureText(text).width <= max) break;
    }
    return s;
  };

  // night sky
  const night = ctx.createLinearGradient(0, 0, 0, height);
  night.addColorStop(0, "#0a1623");
  night.addColorStop(1, "#16324a");
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, width, height);
  const dust = randomFrom(`dust${facts.id}`);
  for (let i = 0; i < 110; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.12 + dust() * 0.3})`;
    ctx.beginPath();
    ctx.arc(dust() * width, dust() * 860, 1 + dust() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // their stars
  const stars = starsFor(facts.id, facts.awards, Boolean(photo));
  ctx.strokeStyle = "rgba(245,166,35,0.45)";
  ctx.lineWidth = 2.5;
  for (const [a, b] of linesBetween(stars)) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (const s of stars) {
    if (s === moon) continue;
    const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 3.5);
    glow.addColorStop(0, "rgba(245,166,35,0.45)");
    glow.addColorStop(1, "rgba(245,166,35,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = gold;
    ctx.beginPath();
    // a four-pointed star
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? s.r * 0.42 : s.r * 1.35;
      const angle = (i * Math.PI) / 4;
      ctx.lineTo(s.x + Math.sin(angle) * r, s.y - Math.cos(angle) * r);
    }
    ctx.fill();
  }

  if (photo) {
    const halo = ctx.createRadialGradient(moon.x, moon.y, moon.r, moon.x, moon.y, moon.r + 70);
    halo.addColorStop(0, "rgba(245,166,35,0.4)");
    halo.addColorStop(1, "rgba(245,166,35,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, moon.r + 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(photo, moon.x - moon.r, moon.y - moon.r, moon.r * 2, moon.r * 2);
    ctx.restore();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // EVOLVE, always written left to right
  const logoHeight = 120;
  const logoWidth = (logo.width / logo.height) * logoHeight;
  ctx.drawImage(logo, facts.rtl ? start - logoWidth : start, 76, logoWidth, logoHeight);
  ctx.font = font("EVOLVE", 800, 52);
  const wordWidth = ctx.measureText("EVOLVE").width;
  const wordX = facts.rtl ? start - logoWidth - 24 - wordWidth : start + logoWidth + 24;
  const evolv = write("EVOLV", wordX, 155, { size: 52, weight: 800, align: "left", ltr: true });
  write("E", wordX + evolv, 155, { size: 52, weight: 800, align: "left", ltr: true, color: gold });
  const handle = `@${site.links.instagram.split("/").pop()}`;
  write(handle, end, 152, {
    size: 30,
    color: "rgba(255,255,255,0.7)",
    align: facts.rtl ? "left" : "right",
    ltr: true,
  });

  // name, on two lines when one would make it small
  const room = width - margin * 2;
  let lines = [facts.name];
  let size = fits(facts.name, 800, 96, room);
  if (size < 72) {
    lines = twoLines(facts.name);
    size = Math.min(...lines.map((l) => fits(l, 800, 76, room)));
  }
  lines.forEach((line, i) =>
    write(line, start, 968 - (lines.length - 1 - i) * size * 1.2, { size, weight: 800 }),
  );
  write(facts.line, start, 1034, {
    size: fits(facts.line, 600, 40, room),
    color: facts.leader ? gold : "rgba(255,255,255,0.8)",
  });

  // numbers: points first and largest
  let x = start;
  facts.stats.forEach((stat, i) => {
    const first = i === 0;
    const a = write(stat.value, x, 1206, {
      size: first ? 124 : 72,
      weight: 800,
      color: first ? gold : "#ffffff",
      ltr: true,
    });
    const b = write(stat.label, x, 1262, { size: 34, color: "rgba(255,255,255,0.8)" });
    x += forward * (Math.max(a, b) + 72);
  });

  // leaders get a gold frame
  if (facts.leader) {
    ctx.strokeStyle = gold;
    ctx.lineWidth = 10;
    ctx.strokeRect(29, 29, width - 58, height - 58);
    ctx.lineWidth = 2;
    ctx.strokeRect(45, 45, width - 90, height - 90);
  }

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No image"))), "image/png"),
  );
}
