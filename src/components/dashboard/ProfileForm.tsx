"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import type { Profile } from "@/lib/accounts";
import { Icon } from "@/components/ui/Icon";
import { Field, Notice, SubmitButton, inputClass } from "@/components/account/Field";
import { Avatar, PanelHeading, type TrackOption } from "./shared";
import { CommitteeRequest } from "./CommitteeRequest";

export function ProfileForm({
  profile,
  tracks,
  onSaved,
}: {
  profile: Profile;
  tracks: TrackOption[];
  onSaved: () => Promise<void>;
}) {
  const t = useTranslations("Dashboard");
  const ta = useTranslations("Account");
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [nameError, setNameError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim();
    // the committee is chosen once here; after that it changes only through a request
    const track = profile.track ? undefined : String(form.get("track") ?? "") || null;
    if (fullName.length < 3) {
      setNameError(ta("errors.fullName"));
      return;
    }
    setNameError(undefined);
    setBusy(true);
    const { error } = await getSupabase()!
      .from("profiles")
      .update(track === undefined ? { full_name: fullName } : { full_name: fullName, track })
      .eq("id", profile.id);
    setBusy(false);
    if (error) {
      setStatus({ tone: "error", text: t("saveFailed") });
      return;
    }
    await onSaved();
    setStatus({ tone: "success", text: t("saved") });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <div className="h-fit rounded-2xl bg-band p-6 text-center text-white shadow-sm">
        <Avatar name={profile.full_name || profile.email} className="mx-auto size-20 text-2xl" />
        <p className="mt-4 text-lg font-bold">{profile.full_name || "—"}</p>
        <dl className="mt-4 space-y-3 text-sm">
          <div>
            <dt className="text-xs tracking-wider text-white/60 uppercase">{ta("fields.email")}</dt>
            <dd dir="ltr" className="font-medium break-all">
              {profile.email}
            </dd>
          </div>
          {profile.student_id && (
            <div>
              <dt className="text-xs tracking-wider text-white/60 uppercase">{t("studentId")}</dt>
              <dd className="font-display text-xl font-extrabold text-secondary">
                {profile.student_id}
              </dd>
            </div>
          )}
        </dl>
      </div>
      <div className="space-y-6">
        <form
          onSubmit={onSubmit}
          noValidate
          aria-labelledby="profile-title"
          className="space-y-5 rounded-2xl border border-ink/10 bg-surface p-6 shadow-sm sm:p-8"
        >
          <PanelHeading id="profile-title" title={t("tabs.profile")} />
          {status && <Notice tone={status.tone}>{status.text}</Notice>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={ta("fields.fullName")} error={nameError} required>
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  name="fullName"
                  defaultValue={profile.full_name}
                  autoComplete="name"
                  required
                  aria-required="true"
                  aria-invalid={invalid}
                  aria-describedby={describedBy}
                  className={inputClass}
                />
              )}
            </Field>
            {profile.track ? (
              <div>
                <p className="mb-1.5 text-sm font-semibold">{t("committee")}</p>
                <p className="flex items-center gap-2 rounded-xl border border-ink/10 bg-ink/[0.03] px-4 py-3 font-medium">
                  <Icon name="shield" className="size-4 text-gold-ink" />
                  {tracks.find((x) => x.slug === profile.track)?.name ?? profile.track}
                </p>
              </div>
            ) : (
              <Field label={ta("fields.track")} hint={t("chooseOnce")}>
                {({ id, describedBy }) => (
                  <select
                    id={id}
                    name="track"
                    defaultValue=""
                    aria-describedby={describedBy}
                    className={inputClass}
                  >
                    <option value="">{ta("fields.trackNone")}</option>
                    {tracks.map((tr) => (
                      <option key={tr.slug} value={tr.slug}>
                        {tr.name}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            )}
          </div>
          <SubmitButton busy={busy} fullWidth={false}>
            {busy ? ta("working") : t("save")}
          </SubmitButton>
        </form>
        {profile.track && (
          <CommitteeRequest profile={profile} tracks={tracks} onChanged={onSaved} />
        )}
      </div>
    </div>
  );
}
