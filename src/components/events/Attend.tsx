"use client";

import { useCallback, useEffect, useId, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { googleCalendarUrl, toIcs, type CalendarEvent } from "@/lib/calendar";
import { cairoToday, cn } from "@/lib/utils";
import { hasStoredSession, subscribeToSession } from "@/lib/session";
import { site } from "@/lib/site";
import { Icon } from "@/components/ui/Icon";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const noSubscription = () => () => {};

// The Supabase library is loaded only for people who are signed in, so visitors don't download it.
const supabase = async () => (await import("@/lib/supabase")).getSupabase()!;

/**
 * "I'm going" and "Add to calendar" on an event's page. Hidden once the event is over, even if
 * the site hasn't been rebuilt since.
 */
export function Attend({
  slug,
  href,
  lastDay,
  calendar,
  icsPath,
}: {
  slug: string;
  /** the event's page, to come back to after signing in */
  href: string;
  /** YYYY-MM-DD */
  lastDay: string;
  calendar: CalendarEvent;
  /** path of the ready .ics file, without the base path; without one it is written on the spot */
  icsPath?: string;
}) {
  const t = useTranslations("Events.attend");
  const titleId = useId();
  const over = useSyncExternalStore(
    noSubscription,
    () => lastDay < cairoToday(),
    () => false,
  );
  if (over) return null;

  const link =
    "flex items-center gap-2.5 rounded-xl border border-ink/15 px-4 py-2.5 text-sm font-semibold transition-colors hover:border-secondary hover:bg-secondary/10";
  const icsLabel = (
    <>
      <Icon name="calendar" className="size-4 text-gold-ink" />
      {t("ics")}
    </>
  );

  function downloadIcs() {
    const ics = toIcs(calendar, t("reminder", { title: calendar.title }));
    const file = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = file;
    a.download = `${slug}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(file), 10_000);
  }

  return (
    <div className="space-y-5 border-y border-ink/10 py-5">
      {url && anonKey && <Rsvp slug={slug} href={href} />}
      <div>
        <p id={titleId} className="mb-2.5 text-sm font-bold">
          {t("calendar")}
        </p>
        <ul aria-labelledby={titleId} className="grid gap-2">
          <li>
            <a
              href={googleCalendarUrl(calendar)}
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              <Icon name="external" className="size-4 text-gold-ink" />
              {t("google")}
            </a>
          </li>
          <li>
            {icsPath ? (
              <a href={`${site.basePath}${icsPath}`} download={`${slug}.ics`} className={link}>
                {icsLabel}
              </a>
            ) : (
              <button type="button" onClick={downloadIcs} className={cn(link, "w-full")}>
                {icsLabel}
              </button>
            )}
          </li>
        </ul>
      </div>
    </div>
  );
}

function Rsvp({ slug, href }: { slug: string; href: string }) {
  const t = useTranslations("Events.attend");
  const signedIn = useSyncExternalStore(subscribeToSession, hasStoredSession, () => false);
  // null until loaded; RSVP stays hidden if the database can't answer (or 0006 hasn't run)
  const [count, setCount] = useState<number | null>(null);
  // null until we know whether this person already said they're going
  const [going, setGoing] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // the stored session turned out to be expired
  const [expired, setExpired] = useState(false);

  const loadCount = useCallback(async () => {
    try {
      const res = await fetch(`${url}/rest/v1/rpc/event_rsvp_count`, {
        method: "POST",
        headers: { apikey: anonKey!, "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      if (res.ok) setCount(await res.json());
    } catch {
      /* offline: the page works without RSVP */
    }
  }, [slug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadCount();
  }, [loadCount]);

  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    (async () => {
      const client = await supabase();
      const { data } = await client.auth.getSession();
      if (!data.session) {
        if (active) setExpired(true);
        return;
      }
      const { data: rows, error } = await client
        .from("event_rsvps")
        .select("event_slug")
        .eq("event_slug", slug);
      if (active && !error) setGoing(rows.length > 0);
    })();
    return () => {
      active = false;
    };
  }, [signedIn, slug]);

  async function toggle() {
    if (going === null) return;
    setBusy(true);
    setFailed(false);
    const table = (await supabase()).from("event_rsvps");
    const { error } = going
      ? await table.delete().eq("event_slug", slug)
      : await table.insert({ event_slug: slug });
    // 23505: already going, from another tab
    if (error && error.code !== "23505") setFailed(true);
    else {
      setGoing(!going);
      await loadCount();
    }
    setBusy(false);
  }

  if (count === null) return null;
  const base =
    "inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-colors disabled:opacity-70";
  return (
    <div>
      {signedIn && !expired ? (
        <button
          type="button"
          onClick={toggle}
          disabled={busy || going === null}
          aria-pressed={going ?? false}
          className={cn(
            base,
            going
              ? "border-2 border-secondary bg-secondary/15 text-ink hover:bg-secondary/25"
              : "bg-secondary text-primary hover:bg-secondary-600",
          )}
        >
          {going && <Icon name="check" className="size-4 text-gold-ink" />}
          {t("going")}
        </button>
      ) : (
        <Link
          href={`/account/signin?next=${encodeURIComponent(href)}`}
          className={cn(base, "bg-secondary text-primary hover:bg-secondary-600")}
        >
          {t("signIn")}
        </Link>
      )}
      <p role="status" className="mt-2.5 text-center text-sm text-ink/70">
        {failed ? t("failed") : t("count", { count })}
        {going && !failed && <span className="block">{t("cancelHint")}</span>}
      </p>
    </div>
  );
}
