import type { Track } from "@/lib/content";
import { TrackCard } from "./TrackCard";

export function TracksGrid({ tracks }: { tracks: Track[] }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {tracks.map((track) => (
        <TrackCard key={track.slug} track={track} />
      ))}
    </div>
  );
}
