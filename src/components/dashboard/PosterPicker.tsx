"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { preparePoster, type NewPoster } from "@/lib/posters";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";

/** Pick, change or remove an event's poster. Nothing is uploaded until the event is saved. */
export function PosterPicker({
  src,
  busy,
  onBusy,
  onPick,
  onRemove,
}: {
  /** the poster to show: the saved one, or the one just picked */
  src: string | null;
  busy: boolean;
  /** a big photo takes a moment to make small: the form waits for it before saving */
  onBusy: (busy: boolean) => void;
  onPick: (poster: NewPoster) => void;
  onRemove: () => void;
}) {
  const t = useTranslations("Dashboard.events.poster");
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState(false);

  // free the picked picture's memory once another takes its place
  useEffect(
    () => () => {
      if (src?.startsWith("blob:")) URL.revokeObjectURL(src);
    },
    [src],
  );

  async function open(file: File) {
    onBusy(true);
    try {
      onPick(await preparePoster(file));
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      onBusy(false);
    }
  }

  const small = "rounded-full border px-4 py-2 text-sm font-semibold transition-colors";

  return (
    <div role="group" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`}>
      <p id={`${id}-label`} className="text-sm font-semibold">
        {t("label")}
      </p>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label={t("choose")}
        tabIndex={-1}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // so the same file can be picked again
          if (file) void open(file);
        }}
      />
      {src && (
        // eslint-disable-next-line @next/next/no-img-element -- may be a file from the person's device
        <img
          src={src}
          alt={t("preview")}
          className="mt-2 max-h-64 max-w-full rounded-xl border border-ink/10"
        />
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          ref={button}
          type="button"
          disabled={busy}
          aria-busy={busy}
          onClick={() => input.current?.click()}
          className={cn(
            small,
            "inline-flex items-center gap-2 border-ink/20 hover:border-ink/40 hover:bg-ink/5 disabled:cursor-wait disabled:opacity-60",
          )}
        >
          <Icon name="camera" className="size-4" />
          {busy ? t("preparing") : src ? t("change") : t("add")}
        </button>
        {src && !busy && (
          <button
            type="button"
            onClick={() => {
              onRemove();
              setFailed(false);
              button.current?.focus(); // this button is about to go
            }}
            className={cn(small, "border-transparent text-accent hover:bg-accent/10")}
          >
            {t("remove")}
          </button>
        )}
      </div>
      <p id={`${id}-hint`} className="mt-2 text-xs text-ink/60">
        {t("hint")}
      </p>
      {failed && (
        <p role="alert" className="mt-2 text-sm font-medium text-accent">
          {t("failed")}
        </p>
      )}
    </div>
  );
}
