"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";

/** the round window on screen, and the square picture that comes out, in pixels */
const frame = 240;
const output = 600;

type Picture = { url: string; width: number; height: number };

/**
 * Pick a photo, then move and zoom it inside a circle. The result is a small square JPEG as a data
 * URL; the photo itself never leaves the device.
 */
export function PhotoPicker({
  hasPhoto,
  onPick,
  onRemove,
}: {
  hasPhoto: boolean;
  onPick: (dataUrl: string) => void;
  onRemove: () => void;
}) {
  const t = useTranslations("Points.card.photo");
  const input = useRef<HTMLInputElement>(null);
  const [picture, setPicture] = useState<Picture | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(
    () => () => {
      if (picture) URL.revokeObjectURL(picture.url);
    },
    [picture],
  );

  function open(file: File) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setFailed(false);
      setPicture({ url, width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setFailed(true);
    };
    img.src = url;
  }

  const small =
    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors";

  return (
    <div className="mt-6 rounded-2xl border border-ink/10 bg-surface p-5">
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
          if (file) open(file);
        }}
      />
      {picture ? (
        <Crop
          key={picture.url}
          picture={picture}
          onCancel={() => setPicture(null)}
          onDone={(dataUrl) => {
            setPicture(null);
            onPick(dataUrl);
          }}
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => input.current?.click()}
              className={cn(small, "bg-ink text-canvas hover:bg-ink/85")}
            >
              <Icon name="camera" className="size-4" />
              {hasPhoto ? t("change") : t("add")}
            </button>
            {hasPhoto && (
              <button
                type="button"
                onClick={onRemove}
                className={cn(small, "text-ink/80 hover:bg-ink/5 hover:text-ink")}
              >
                {t("remove")}
              </button>
            )}
          </div>
          <p className="mt-3 text-sm text-ink/70">{t("private")}</p>
          {failed && (
            <p role="alert" className="mt-3 text-sm font-semibold text-accent">
              {t("failed")}
            </p>
          )}
        </>
      )}
    </div>
  );
}

function Crop({
  picture,
  onCancel,
  onDone,
}: {
  picture: Picture;
  onCancel: () => void;
  onDone: (dataUrl: string) => void;
}) {
  const t = useTranslations("Points.card.photo");
  const zoomId = useId();
  const img = useRef<HTMLImageElement>(null);
  const window_ = useRef<HTMLDivElement>(null);
  const fit = frame / Math.min(picture.width, picture.height);

  // how far the photo's middle may sit from the circle's middle without leaving a gap
  const clamp = (x: number, y: number, zoom: number) => {
    const roomX = (picture.width * fit * zoom - frame) / 2;
    const roomY = (picture.height * fit * zoom - frame) / 2;
    return {
      x: Math.max(-roomX, Math.min(roomX, x)),
      y: Math.max(-roomY, Math.min(roomY, y)),
      zoom,
    };
  };
  // faces are usually in the upper part of a tall photo
  const [view, setView] = useState(() => clamp(0, ((picture.height * fit - frame) / 2) * 0.5, 1));

  useEffect(() => window_.current?.focus(), []);

  const move = (dx: number, dy: number) => setView((v) => clamp(v.x + dx, v.y + dy, v.zoom));

  function finish() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = output;
    const ctx = canvas.getContext("2d");
    if (!ctx || !img.current) return;
    const k = output / frame;
    const w = picture.width * fit * view.zoom * k;
    const h = picture.height * fit * view.zoom * k;
    ctx.fillStyle = "#ffffff"; // behind see-through PNGs
    ctx.fillRect(0, 0, output, output);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      img.current,
      output / 2 + view.x * k - w / 2,
      output / 2 + view.y * k - h / 2,
      w,
      h,
    );
    onDone(canvas.toDataURL("image/jpeg", 0.88));
  }

  const steps: Record<string, [number, number]> = {
    ArrowLeft: [-8, 0],
    ArrowRight: [8, 0],
    ArrowUp: [0, -8],
    ArrowDown: [0, 8],
  };

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-7">
      <div
        ref={window_}
        role="group"
        tabIndex={0}
        aria-label={t("position")}
        style={{ width: frame, height: frame }}
        className="relative shrink-0 cursor-grab touch-none overflow-hidden rounded-full bg-band ring-4 ring-secondary select-none focus-visible:outline-4 focus-visible:outline-offset-4 active:cursor-grabbing"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e.movementX, e.movementY);
        }}
        onKeyDown={(e) => {
          const step = steps[e.key];
          if (!step) return;
          e.preventDefault();
          move(...step);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a file from the person's device */}
        <img
          ref={img}
          src={picture.url}
          alt=""
          draggable={false}
          className="pointer-events-none absolute top-1/2 left-1/2 max-w-none"
          style={{
            width: picture.width * fit * view.zoom,
            height: picture.height * fit * view.zoom,
            transform: `translate(calc(-50% + ${view.x}px), calc(-50% + ${view.y}px))`,
          }}
        />
      </div>
      <div className="w-full">
        <p className="text-sm text-ink/80">{t("hint")}</p>
        <label htmlFor={zoomId} className="mt-4 block text-sm font-semibold">
          {t("zoom")}
        </label>
        <input
          id={zoomId}
          type="range"
          min={1}
          max={3}
          step={0.05}
          value={view.zoom}
          onChange={(e) => {
            const zoom = Number(e.target.value);
            // keep whatever is in the middle of the circle in the middle
            setView((v) => clamp((v.x * zoom) / v.zoom, (v.y * zoom) / v.zoom, zoom));
          }}
          className="mt-2 w-full accent-secondary"
        />
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={finish}
            className="rounded-full bg-secondary px-5 py-2 text-sm font-semibold text-primary transition-colors hover:bg-secondary-600"
          >
            {t("use")}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full px-5 py-2 text-sm font-semibold text-ink/80 transition-colors hover:bg-ink/5 hover:text-ink"
          >
            {t("cancel")}
          </button>
        </div>
      </div>
    </div>
  );
}
