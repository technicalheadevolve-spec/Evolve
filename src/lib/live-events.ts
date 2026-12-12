"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import { eventColumns, rowToEvent, type EventRow } from "@/lib/events";
import { cairoToday } from "@/lib/utils";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

type State = { rows: EventRow[]; status: "loading" | "ready" | "failed" };
const initial: State = { rows: [], status: "loading" };
let state = initial;
let started = false;
const listeners = new Set<() => void>();

/**
 * Reads the events leaders added from the dashboard. A plain request, so visitors don't download
 * the Supabase library. If it fails (offline, or 0011 hasn't run) the pages still show the events
 * that were built into the site.
 */
export async function refreshLiveEvents() {
  started = true;
  let next: State = { rows: state.rows, status: "failed" };
  if (url && anonKey) {
    try {
      const res = await fetch(
        `${url}/rest/v1/events?select=${eventColumns}&order=starts_on.desc&limit=500`,
        { headers: { apikey: anonKey }, cache: "no-store" },
      );
      if (res.ok) next = { rows: (await res.json()) as EventRow[], status: "ready" };
    } catch {
      /* the state stays "failed" */
    }
  }
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) void refreshLiveEvents();
  return () => listeners.delete(listener);
}

/** The dashboard's events, newest first: raw rows, and ready to show in the page's language. */
export function useLiveEvents() {
  const locale = useLocale();
  const { rows, status } = useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  );
  const events = useMemo(() => rows.map((r) => rowToEvent(r, locale)), [rows, locale]);
  return { rows, events, status };
}

const noSubscription = () => () => {};
/** Today in Egypt. While the page starts up it is the day the site was built, as in the HTML. */
export const useToday = (builtOn: string) =>
  useSyncExternalStore(noSubscription, cairoToday, () => builtOn);
