"use client";

/** Event posters in Supabase Storage (supabase/migrations/0012_event_posters.sql). */
import { getSupabase } from "@/lib/supabase";

const bucket = "event-posters";
/** the longest side, in pixels: the small print on a poster stays readable */
const longest = 1600;

/** A picture ready to upload, with an object URL to show it. */
export type NewPoster = { blob: Blob; url: string; width: number; height: number };

/**
 * Makes a small JPEG of a picture from the person's device. Drawing it again also drops what the
 * file carries with it, such as where a photo was taken. Rejects when the file isn't a picture.
 */
export async function preparePoster(file: File): Promise<NewPoster> {
  const source = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = source;
    await img.decode();
    const scale = Math.min(1, longest / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No canvas");
    ctx.fillStyle = "#ffffff"; // behind see-through PNGs
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    if (!blob) throw new Error("No image");
    return { blob, url: URL.createObjectURL(blob), width: canvas.width, height: canvas.height };
  } finally {
    URL.revokeObjectURL(source);
  }
}

/** Uploads a poster and returns the name to save on the event, or null when it didn't work. */
export async function uploadPoster({ blob, width, height }: NewPoster) {
  const name = `${crypto.randomUUID()}-${width}x${height}.jpg`;
  const { error } = await getSupabase()!
    .storage.from(bucket)
    // a new poster always gets a new name, so browsers can keep this one
    .upload(name, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  return error ? null : name;
}

/** Removes a picture no event uses any more. If it fails, only an unused file stays behind. */
export async function removePoster(name: string | null) {
  if (name) await getSupabase()!.storage.from(bucket).remove([name]);
}
