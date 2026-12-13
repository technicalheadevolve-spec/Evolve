import { LogoIcon } from "./Logo";

/** What shows while something loads: the team's bird drawing itself, and the words under it. */
export function Loading({ label }: { label: string }) {
  return (
    <p role="status" className="flex flex-col items-center gap-3 py-10 text-sm text-ink/70">
      <LogoIcon motion="loop" className="h-16 w-auto" />
      {label}
    </p>
  );
}
