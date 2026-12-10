"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import type { Profile } from "@/lib/accounts";
import { Field, Notice, SubmitButton, inputClass } from "@/components/account/Field";
import { Avatar, PanelHeading, type TrackOption } from "./shared";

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
    const track = String(form.get("track") ?? "") || null;
    if (fullName.length < 3) {
      setNameError(ta("errors.fullName"));
      return;
    }
    setNameError(undefined);
    setBusy(true);
    const { error } = await getSupabase()!
      .from("profiles")
      .update({ full_name: fullName, track })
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
          <Field label={ta("fields.track")}>
            {({ id }) => (
              <select
                id={id}
                name="track"
                defaultValue={profile.track ?? ""}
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
        </div>
        <SubmitButton busy={busy} className="w-auto">
          {busy ? ta("working") : t("save")}
        </SubmitButton>
      </form>
    </div>
  );
}
