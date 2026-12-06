"use client";

/**
 * next/image loader for the static export.
 *
 * Images are served as-is (no optimisation server on GitHub Pages). The loader only adds the
 * base path, so the same `/images/...` paths work at the domain root (evolve-hue.me) and under a
 * project site (technicalheadevolve-spec.github.io/Evolve/). The `w` query is ignored by the host;
 * it just keeps each srcset entry distinct, as next/image expects.
 */
export default function imageLoader({ src, width }: { src: string; width: number }) {
  if (/^(https?:)?\/\//.test(src) || src.startsWith("data:")) return src;
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${src}?w=${width}`;
}
