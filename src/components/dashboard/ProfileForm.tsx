"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import type { Profile } from "@/lib/accounts";
import { Field, Notice, SubmitButton, inputClass } from "@/components/account/Field";
import type { TrackOption } from "./shared";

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
    <form onSubmit={onSubmit} noValidate className="max-w-md space-y-5">
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-ink/60">{ta("fields.email")}</dt>
        <dd dir="ltr" className="text-start font-medium">
          {profile.email}
        </dd>
        {profile.student_id && (
          <>
            <dt className="text-ink/60">{t("studentId")}</dt>
            <dd className="font-medium">{profile.student_id}</dd>
          </>
        )}
      </dl>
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
          <select id={id} name="track" defaultValue={profile.track ?? ""} className={inputClass}>
            <option value="">{ta("fields.trackNone")}</option>
            {tracks.map((tr) => (
              <option key={tr.slug} value={tr.slug}>
                {tr.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <SubmitButton busy={busy} className="w-auto">
        {busy ? ta("working") : t("save")}
      </SubmitButton>
    </form>
  );
}
