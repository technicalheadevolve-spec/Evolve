"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { isRtl } from "@/i18n/routing";
import { getSupabase } from "@/lib/supabase";
import type { Profile } from "@/lib/accounts";
import { cardSize, drawCard } from "@/lib/card-image";
import { activeAwards, memberHref, type Board, type PointEntry } from "@/lib/points";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/account/Field";
import { PhotoPicker } from "./PhotoPicker";
import { useRoleLabel, type TrackOption } from "./shared";

const fileName = "evolve-card.png";

// The photo is kept in this browser only, per account. Storage can be full or blocked; then the
// photo still works until the page is closed.
const photoKey = (id: string) => `evolve-card-photo:${id}`;
function readPhoto(id: string) {
  try {
    return localStorage.getItem(photoKey(id));
  } catch {
    return null;
  }
}
function keepPhoto(id: string, photo: string | null) {
  try {
    if (photo) localStorage.setItem(photoKey(id), photo);
    else localStorage.removeItem(photoKey(id));
  } catch {}
}

/** The signed-in person's card: a picture of their points to share or save. */
export function ShareCard({
  profile,
  tracks,
  total,
  entries,
}: {
  profile: Profile;
  tracks: TrackOption[];
  total: number;
  entries: PointEntry[];
}) {
  const t = useTranslations("Points");
  const rtl = isRtl(useLocale());
  const roleLabel = useRoleLabel(tracks);
  const [image, setImage] = useState<{ url: string; file: File; canShare: boolean } | null>(null);
  const [failed, setFailed] = useState(false);
  const [photo, setPhoto] = useState(() => readPhoto(profile.id));
  const changePhoto = (next: string | null) => {
    setPhoto(next);
    keepPhoto(profile.id, next);
  };

  const leader = profile.role === "leader";
  const name = profile.full_name || t("page.noName");
  const committee = tracks.find((x) => x.slug === profile.track)?.name;
  const line = leader ? roleLabel(profile) : (committee ?? t("page.noCommittee"));
  const awards = activeAwards(entries); // newest first
  const attended = awards.filter((e) => e.kind === "event_attended").length;
  const tasks = awards.filter((e) => e.kind === "task_approved").length;
  const amounts = awards.map((e) => e.amount).reverse();
  // a plain text of everything drawn, so the picture is only redrawn when something on it changes
  const facts = JSON.stringify({
    id: profile.id,
    name,
    line,
    leader,
    rtl,
    awards: amounts,
    photo,
    stats: [
      { value: String(total), label: t("total") },
      { value: String(attended), label: t("card.events") },
      { value: String(tasks), label: t("card.tasks") },
    ],
  });
  const placeLabel = t("card.place");
  // someone who took their name off the leaderboard doesn't get their place on the picture
  const listed = profile.on_leaderboard ?? true;

  useEffect(() => {
    let active = true;
    let url = "";
    (async () => {
      try {
        const card = JSON.parse(facts) as Parameters<typeof drawCard>[0];
        if (listed) {
          const { data } = await getSupabase()!.rpc("leaderboard", { period: "all" });
          const place = (data as Board | null)?.me?.place;
          if (place) card.stats.splice(1, 0, { value: String(place), label: placeLabel });
        }
        const blob = await drawCard(card);
        if (!active) return;
        const file = new File([blob], fileName, { type: "image/png" });
        url = URL.createObjectURL(blob);
        setImage({ url, file, canShare: Boolean(navigator.canShare?.({ files: [file] })) });
        setFailed(false);
      } catch {
        if (active) setFailed(true);
      }
    })();
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [facts, listed, placeLabel]);

  async function share(file: File) {
    try {
      await navigator.share({ files: [file] });
    } catch {
      // they closed the share sheet; the download link is next to it either way
    }
  }

  const pill =
    "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-colors";

  return (
    <section
      aria-labelledby="card-title"
      className="grid items-center gap-8 md:grid-cols-[20rem_1fr]"
    >
      {failed ? (
        <Notice tone="error">{t("card.failed")}</Notice>
      ) : (
        <div className="mx-auto aspect-[4/5] w-full max-w-80 overflow-hidden rounded-2xl bg-band shadow-lg">
          {image && (
            // a picture made in the browser, so next/image has nothing to optimise
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image.url}
              width={cardSize.width}
              height={cardSize.height}
              alt={t("card.alt", { name, line, points: total })}
              className="size-full"
            />
          )}
        </div>
      )}
      <div>
        <h2 id="card-title" className="text-2xl font-extrabold sm:text-3xl">
          {t("card.title")}
        </h2>
        <span className="mt-3 block h-1 w-12 rounded-full bg-accent" aria-hidden="true" />
        <p className="mt-4 max-w-prose text-ink/80">
          {amounts.length > 0 ? t("card.sky") : t("card.emptySky")}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {image?.canShare && (
            <button
              type="button"
              onClick={() => share(image.file)}
              className={`${pill} bg-secondary text-primary hover:bg-secondary-600`}
            >
              <Icon name="external" className="size-4 rtl:-scale-x-100" />
              {t("card.share")}
            </button>
          )}
          {image && (
            <a
              href={image.url}
              download={fileName}
              className={
                image.canShare
                  ? `${pill} border-2 border-ink text-ink hover:bg-ink hover:text-canvas`
                  : `${pill} bg-secondary text-primary hover:bg-secondary-600`
              }
            >
              {t("card.download")}
            </a>
          )}
          <Button href={memberHref(profile.id)} variant="outline">
            {t("mine.openPage")}
          </Button>
        </div>
        <PhotoPicker
          hasPhoto={Boolean(photo)}
          onPick={changePhoto}
          onRemove={() => changePhoto(null)}
        />
      </div>
    </section>
  );
}
