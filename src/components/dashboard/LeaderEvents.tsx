"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { EventOption } from "@/lib/accounts";
import { eventTypes, posterImage, rowToEvent, type EventRow } from "@/lib/events";
import { refreshLiveEvents, useLiveEvents } from "@/lib/live-events";
import { removePoster, uploadPoster, type NewPoster } from "@/lib/posters";
import { getSupabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { Field, Notice, SubmitButton, inputClass } from "@/components/account/Field";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { Attendance } from "./Attendance";
import { PosterPicker } from "./PosterPicker";
import { Empty, PanelHeading, formatDay, type Message, type TrackOption } from "./shared";

type View = "manage" | "attendance";

/** The Events tab: the events themselves, and who came to them. HR opens on attendance. */
export function LeaderEvents({
  events,
  builtEvents,
  tracks,
  scope,
  selfId,
}: {
  /** every event on the site, newest first */
  events: EventOption[];
  /** the ones that are files in the site's code: shown here, but not edited here */
  builtEvents: EventOption[];
  tracks: TrackOption[];
  scope: string | null;
  selfId: string;
}) {
  const t = useTranslations("Dashboard.events");
  const [view, setView] = useState<View>(scope === "hr" ? "attendance" : "manage");
  const [slug, setSlug] = useState<string>();

  return (
    <div className="space-y-8">
      <div
        role="group"
        aria-label={t("views")}
        className="inline-flex flex-wrap gap-1 rounded-3xl border border-ink/10 bg-surface p-1"
      >
        {(["manage", "attendance"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={v === view}
            onClick={() => setView(v)}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors",
              v === view ? "bg-ink text-canvas" : "text-ink/70 hover:bg-ink/5 hover:text-ink",
            )}
          >
            {t(`view.${v}`)}
          </button>
        ))}
      </div>
      {view === "manage" ? (
        <ManageEvents
          builtEvents={builtEvents}
          tracks={tracks}
          scope={scope}
          onAttendance={(s) => {
            setSlug(s);
            setView("attendance");
          }}
        />
      ) : (
        <Attendance
          events={events}
          initialSlug={slug}
          tracks={tracks}
          scope={scope}
          selfId={selfId}
        />
      )}
    </div>
  );
}

const editorId = "event-editor-title";
/** On a phone the form is below the list, so Edit and Add go to it. */
function goToEditor() {
  const heading = document.getElementById(editorId);
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView();
}

const smallButton = "rounded-full border px-3 py-1 text-sm transition-colors";

/**
 * Leaders of all committees and the Events committee manage every event, other heads and co-heads
 * their committee's. The database enforces this (0011_events.sql).
 */
function ManageEvents({
  builtEvents,
  tracks,
  scope,
  onAttendance,
}: {
  builtEvents: EventOption[];
  tracks: TrackOption[];
  scope: string | null;
  onAttendance: (slug: string) => void;
}) {
  const t = useTranslations("Dashboard.events");
  const td = useTranslations("Dashboard");
  const types = useTranslations("Events.types");
  const locale = useLocale();
  const { rows, status } = useLiveEvents();
  const [editing, setEditing] = useState<EventRow | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const notice = useRef<HTMLDivElement>(null);

  // the buttons can be far down the page from the message
  useEffect(() => {
    if (message) notice.current?.scrollIntoView({ block: "nearest" });
  }, [message]);

  // "events" here is the committee that organises events, so it manages them all
  const lead = scope === "events" ? null : scope;
  const items = [
    ...rows.map((row) => ({ ...rowToEvent(row, locale), row })),
    ...builtEvents.map((e) => ({ ...e, track: undefined, row: null })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  async function remove(row: EventRow, title: string) {
    if (!window.confirm(t("confirmDelete", { title }))) return;
    const { error } = await getSupabase()!.from("events").delete().eq("slug", row.slug);
    if (error) {
      const inUse = error.message.includes("event_in_use");
      setMessage({ tone: "error", text: inUse ? t("inUse") : td("saveFailed") });
      return;
    }
    void removePoster(row.poster);
    setMessage({ tone: "success", text: t("deleted") });
    if (editing?.slug === row.slug) setEditing(null);
    await refreshLiveEvents();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
      <section aria-labelledby="events-title" className="min-w-0">
        <PanelHeading
          id="events-title"
          title={t("title")}
          subtitle={
            lead
              ? t("textCommittee", { committee: tracks.find((x) => x.slug === lead)?.name ?? lead })
              : t("text")
          }
        >
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              goToEditor();
            }}
            className="rounded-full bg-secondary px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-secondary-600 lg:hidden"
          >
            {t("new")}
          </button>
        </PanelHeading>
        {message && (
          <div ref={notice} className="mb-4 scroll-my-24">
            <Notice tone={message.tone}>{message.text}</Notice>
          </div>
        )}
        {status === "failed" && (
          <div className="mb-4">
            <Notice tone="error">{td("loadFailed")}</Notice>
          </div>
        )}
        {status === "loading" ? (
          <p role="status">{td("loading")}</p>
        ) : items.length === 0 ? (
          <Empty icon="calendar">{t("empty")}</Empty>
        ) : (
          <ul className="space-y-3">
            {items.map(({ row, ...e }) => (
              <li
                key={e.slug}
                className="rounded-2xl border border-ink/10 bg-surface p-5 shadow-sm transition hover:shadow-md"
              >
                <h3 className="font-bold wrap-anywhere">
                  <Link href={e.href} className="underline-offset-4 hover:underline">
                    <bdi>{e.title}</bdi>
                  </Link>
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge tone="gold">{types(e.type)}</Badge>
                  <Badge tone="muted" className="gap-1.5">
                    <Icon name="calendar" className="size-3.5" />
                    {formatDay(e.date, locale)}
                  </Badge>
                  {e.track && (
                    <Badge tone="navy">
                      {tracks.find((x) => x.slug === e.track)?.name ?? e.track}
                    </Badge>
                  )}
                  {!row && <Badge tone="muted">{t("inCode")}</Badge>}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onAttendance(e.slug)}
                    aria-label={t("attendanceOf", { title: e.title })}
                    className={cn(smallButton, "border-ink/20 hover:bg-ink/5")}
                  >
                    {t("attendance")}
                  </button>
                  {row && (!lead || row.track === lead) && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(row);
                          setMessage(null);
                        }}
                        aria-label={td("editTask", { title: e.title })}
                        className={cn(smallButton, "border-ink/20 hover:bg-ink/5")}
                      >
                        {td("edit")}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(row, e.title)}
                        aria-label={td("deleteTask", { title: e.title })}
                        className={cn(
                          smallButton,
                          "border-accent/40 text-accent hover:bg-accent/10",
                        )}
                      >
                        {td("delete")}
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <EventEditor
        key={editing?.slug ?? "new"}
        row={editing}
        tracks={tracks}
        lead={lead}
        onCancel={() => setEditing(null)}
        onSaved={async (text) => {
          setEditing(null);
          setMessage({ tone: "success", text });
          await refreshLiveEvents();
        }}
      />
    </div>
  );
}

type FieldName = "title" | "starts_on" | "ends_on" | "end_time" | "location" | "registration_url";

function EventEditor({
  row,
  tracks,
  lead,
  onCancel,
  onSaved,
}: {
  row: EventRow | null;
  tracks: TrackOption[];
  /** the only committee this leader adds events for, or null for any */
  lead: string | null;
  onCancel: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const t = useTranslations("Dashboard.events");
  const td = useTranslations("Dashboard");
  const types = useTranslations("Events.types");
  const locale = useLocale();
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [failed, setFailed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  // the saved poster's name, a new picture, or null for none
  const [poster, setPoster] = useState<string | NewPoster | null>(row?.poster ?? null);

  useEffect(() => {
    if (row) goToEditor();
  }, [row]);

  // the page's language first; the other one is optional
  const [main, other] = locale === "ar" ? (["ar", "en"] as const) : (["en", "ar"] as const);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const text = (name: string) => String(form.get(name) ?? "").trim() || null;
    const values = {
      title_ar: text("title_ar"),
      title_en: text("title_en"),
      details_ar: text("details_ar"),
      details_en: text("details_en"),
      type: text("type"),
      starts_on: text("starts_on"),
      ends_on: text("ends_on"),
      start_time: text("start_time"),
      end_time: text("end_time"),
      location: text("location"),
      track: lead ?? text("track"),
      registration_url: text("registration_url"),
    };
    const titles = [values.title_ar, values.title_en].filter((x) => x !== null);
    const { starts_on, ends_on, start_time, end_time } = values;
    const sameDay = !ends_on || ends_on === starts_on;

    const found: typeof errors = {};
    if (titles.length === 0 || titles.some((x) => x.length < 3)) {
      found.title = td("errors.title");
    }
    if (!starts_on) found.starts_on = t("errors.date");
    else if (ends_on && ends_on < starts_on) found.ends_on = t("errors.endDate");
    if (end_time && (!start_time || (sameDay && end_time <= start_time))) {
      found.end_time = t("errors.endTime");
    }
    if ((values.location?.length ?? 0) < 2) found.location = t("errors.location");
    if (values.registration_url && !/^https:\/\/\S+$/.test(values.registration_url)) {
      found.registration_url = td("errors.link");
    }
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      const name = first === "title" ? `title_${main}` : first;
      formEl.querySelector<HTMLElement>(`[name="${name}"]`)?.focus();
      return;
    }

    setBusy(true);
    setFailed(null);
    const picked = poster !== null && typeof poster !== "string";
    const file = picked ? await uploadPoster(poster) : poster;
    if (picked && !file) {
      setBusy(false);
      setFailed(t("poster.uploadFailed"));
      return;
    }
    const table = getSupabase()!.from("events");
    const { error } = row
      ? await table.update({ ...values, poster: file }).eq("slug", row.slug)
      : await table.insert({ ...values, poster: file });
    setBusy(false);
    if (error) {
      if (picked) void removePoster(file);
      setFailed(td("saveFailed"));
      return;
    }
    if (row && row.poster !== file) void removePoster(row.poster);
    if (!row) {
      formEl.reset();
      setPoster(null);
    }
    await onSaved(row ? t("updated") : t("created"));
  }

  const languageFields = (lang: "ar" | "en", required: boolean) => (
    <>
      <Field
        label={t(`titleIn.${lang}`)}
        error={required ? errors.title : undefined}
        required={required}
      >
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            name={`title_${lang}`}
            dir={lang === "ar" ? "rtl" : "ltr"}
            defaultValue={row?.[`title_${lang}`] ?? ""}
            maxLength={150}
            aria-required={required}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={inputClass}
          />
        )}
      </Field>
      <Field label={t(`detailsIn.${lang}`)}>
        {({ id }) => (
          <textarea
            id={id}
            name={`details_${lang}`}
            dir={lang === "ar" ? "rtl" : "ltr"}
            rows={5}
            maxLength={4000}
            defaultValue={row?.[`details_${lang}`] ?? ""}
            className={inputClass}
          />
        )}
      </Field>
    </>
  );

  const dateTime = (
    name: "starts_on" | "ends_on" | "start_time" | "end_time",
    required = false,
  ) => (
    <Field
      label={t(name)}
      error={name === "start_time" ? undefined : errors[name]}
      required={required}
    >
      {({ id, describedBy, invalid }) => (
        <input
          id={id}
          name={name}
          type={name.endsWith("_on") ? "date" : "time"}
          defaultValue={row?.[name] ?? ""}
          aria-required={required}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={cn(inputClass, "px-3")}
        />
      )}
    </Field>
  );

  return (
    <section
      aria-labelledby={editorId}
      className="h-fit min-w-0 rounded-2xl border border-t-4 border-ink/10 border-t-secondary bg-surface p-6 shadow-sm"
    >
      <h2
        id={editorId}
        tabIndex={-1}
        className="mb-5 flex scroll-mt-24 items-center gap-2 text-xl font-extrabold focus:outline-none"
      >
        <Icon name={row ? "pen" : "calendar"} className="size-5 text-gold-ink" />
        {row ? t("editTitle") : t("new")}
      </h2>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {languageFields(main, true)}
        <details
          className="rounded-xl border border-ink/10 p-4"
          open={Boolean(row?.[`title_${other}`] ?? row?.[`details_${other}`])}
        >
          <summary className="cursor-pointer text-sm font-semibold">{t(`also.${other}`)}</summary>
          <div className="mt-4 space-y-4">{languageFields(other, false)}</div>
        </details>
        <PosterPicker
          src={typeof poster === "string" ? posterImage(poster).src : (poster?.url ?? null)}
          busy={preparing}
          onBusy={setPreparing}
          onPick={setPoster}
          onRemove={() => setPoster(null)}
        />
        <Field label={t("type")}>
          {({ id }) => (
            <select
              id={id}
              name="type"
              defaultValue={row?.type ?? "session"}
              className={inputClass}
            >
              {eventTypes.map((type) => (
                <option key={type} value={type}>
                  {types(type)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <p className="-mt-2 text-xs text-ink/60">{t("typeHint")}</p>
        <div className="grid gap-3 min-[26rem]:grid-cols-2">
          {dateTime("starts_on", true)}
          {dateTime("start_time")}
          {dateTime("ends_on")}
          {dateTime("end_time")}
        </div>
        <Field label={t("location")} error={errors.location} required>
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="location"
              defaultValue={row?.location}
              maxLength={200}
              aria-required="true"
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={inputClass}
            />
          )}
        </Field>
        {lead ? (
          <p className="text-sm text-ink/70">
            {t("forCommittee", { committee: tracks.find((x) => x.slug === lead)?.name ?? lead })}
          </p>
        ) : (
          <Field label={t("organiser")}>
            {({ id }) => (
              <select id={id} name="track" defaultValue={row?.track ?? ""} className={inputClass}>
                <option value="">{t("allOfEvolve")}</option>
                {tracks.map((tr) => (
                  <option key={tr.slug} value={tr.slug}>
                    {tr.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}
        <Field
          label={t("registration")}
          hint={t("registrationHint")}
          error={errors.registration_url}
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="registration_url"
              type="url"
              dir="ltr"
              placeholder="https://"
              defaultValue={row?.registration_url ?? ""}
              maxLength={500}
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={inputClass}
            />
          )}
        </Field>
        {failed && <Notice tone="error">{failed}</Notice>}
        <div className="flex flex-wrap gap-2">
          <SubmitButton busy={busy || preparing} fullWidth={false}>
            {busy ? td("saving") : row ? td("save") : t("add")}
          </SubmitButton>
          {row && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-full border border-ink/20 px-5 py-2 text-sm hover:bg-ink/5"
            >
              {td("cancel")}
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
