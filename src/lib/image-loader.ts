"use client";

/**
 * next/image loader for the static export, which has no server to resize pictures.
 *
 * Pictures in public/images get copies at each width next/image asks for, made by
 * scripts/images.mjs into public/_img, so a phone gets a small file. Other pictures (the
 * logo, posters in Supabase Storage) are served as they are. The base path is added so the same
 * paths work at the domain root and under technicalheadevolve-spec.github.io/Evolve/.
 */
export default function imageLoader({ src, width }: { src: string; width: number }) {
  if (/^(https?:)?\/\//.test(src) || src.startsWith("data:")) return src;
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const copy = src.match(/^\/images\/(.+)\.(webp|jpe?g|png)$/i);
  if (copy) return `${base}/_img/${copy[1]}-${width}.webp`;
  return `${base}${src}?w=${width}`;
}
