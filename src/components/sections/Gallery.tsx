"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/Icon";

export type GalleryImage = { src: string; alt: string; width: number; height: number };

/**
 * Photo grid + lightbox.
 *
 * Accessibility:
 * - Thumbnails are real <button>s labelled with the photo description.
 * - The lightbox is a native <dialog> opened with showModal(): the browser traps focus,
 *   closes on Escape and returns focus to the thumbnail that opened it.
 * - Arrow keys move between photos, following the reading direction (reversed in Arabic).
 * - The "Photo 2 of 5" counter is a polite live region, so changes are announced.
 * - Every image keeps its alt text; the caption repeats it for sighted users.
 */
export function Gallery({ images, title }: { images: GalleryImage[]; title: string }) {
  const t = useTranslations("Gallery");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);

  if (images.length === 0) return null;

  const total = images.length;
  const current = images[index];
  const open = (i: number) => {
    setIndex(i);
    dialogRef.current?.showModal();
  };
  const step = (delta: number) => setIndex((i) => (i + delta + total) % total);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const rtl = document.documentElement.dir === "rtl";
    const forward = e.key === "ArrowRight" ? !rtl : rtl;
    step(forward ? 1 : -1);
  };

  return (
    <section aria-labelledby="gallery-title" className="mt-12">
      <h2 id="gallery-title" className="mb-5 text-2xl font-bold">
        {title}
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((img, i) => (
          <li key={img.src} className={i === 0 ? "col-span-2 row-span-2" : undefined}>
            <button
              type="button"
              onClick={() => open(i)}
              aria-label={t("open", { alt: img.alt })}
              className="group block size-full overflow-hidden rounded-xl bg-ink/5"
            >
              <Image
                src={img.src}
                alt=""
                width={img.width}
                height={img.height}
                sizes="(min-width: 640px) 33vw, 50vw"
                style={{ aspectRatio: `${img.width} / ${img.height}` }}
                className="size-full object-cover motion-safe:transition motion-safe:duration-300 motion-safe:group-hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label={title}
        onKeyDown={onKeyDown}
        // clicking the dark backdrop (the dialog element itself) closes it
        onClick={(e) => e.target === e.currentTarget && dialogRef.current?.close()}
        className="m-auto max-h-[100dvh] w-full max-w-5xl overflow-y-auto bg-transparent p-4 text-white backdrop:bg-black/85"
      >
        <figure className="relative">
          <Image
            key={current.src}
            src={current.src}
            alt={current.alt}
            width={current.width}
            height={current.height}
            // lazy images never start loading inside a top-layer <dialog>
            loading="eager"
            className="max-h-[72dvh] w-full rounded-xl object-contain"
          />
          <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="text-white/85">{current.alt}</span>
            <span aria-live="polite" className="font-semibold text-secondary">
              {t("counter", { current: index + 1, total })}
            </span>
          </figcaption>
        </figure>

        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={t("previous")}
            className="rounded-full bg-white/10 p-3 hover:bg-white/20"
          >
            <Icon name="arrow" className="size-5 rotate-180 rtl:rotate-0" />
          </button>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="pressable rounded-full bg-white/10 px-5 py-3 text-sm font-semibold hover:bg-white/20"
          >
            {t("close")}
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={t("next")}
            className="rounded-full bg-white/10 p-3 hover:bg-white/20"
          >
            <Icon name="arrow" className="size-5 rtl:rotate-180" />
          </button>
        </div>
      </dialog>
    </section>
  );
}
