"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/Icon";

export type EventVideo = { youtube: string; title: string };

/**
 * YouTube recordings for an event.
 *
 * Each video starts as its thumbnail and a play button; the YouTube player (about 1 MB of
 * scripts) only loads when someone presses play. It uses youtube-nocookie.com, so no YouTube
 * cookies are set before that.
 */
export function Videos({ videos }: { videos: EventVideo[] }) {
  const t = useTranslations("Videos");
  if (videos.length === 0) return null;

  return (
    <section aria-labelledby="videos-title" className="mt-12">
      <h2 id="videos-title" className="mb-5 text-2xl font-bold">
        {t("title")}
      </h2>
      <ul className="space-y-8">
        {videos.map((video) => (
          <li key={video.youtube}>
            <Player video={video} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Player({ video }: { video: EventVideo }) {
  const t = useTranslations("Videos");
  const [playing, setPlaying] = useState(false);
  const watchUrl = `https://www.youtube.com/watch?v=${video.youtube}`;

  return (
    <figure>
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-primary shadow-sm">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.youtube}?autoplay=1&rel=0`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="absolute inset-0 size-full"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={t("play", { title: video.title })}
            className="group absolute inset-0 size-full cursor-pointer"
          >
            <Image
              src={`https://i.ytimg.com/vi/${video.youtube}/hqdefault.jpg`}
              alt=""
              fill
              sizes="(min-width: 1024px) 66vw, 100vw"
              className="object-cover opacity-90 transition group-hover:opacity-100"
            />
            <span className="absolute inset-0 grid place-items-center">
              <span className="grid size-16 place-items-center rounded-full bg-secondary text-primary shadow-lg transition group-hover:scale-110 group-focus-visible:scale-110">
                <Icon name="play" className="size-7 translate-x-0.5 fill-current" />
              </span>
            </span>
          </button>
        )}
      </div>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">{video.title}</span>
        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm text-gold-ink underline-offset-4 hover:underline"
        >
          {t("youtube")}
          <Icon name="external" className="size-4" />
        </a>
      </figcaption>
    </figure>
  );
}
