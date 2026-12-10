"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { getSupabase } from "@/lib/supabase";
import { MIN_PASSWORD } from "@/lib/accounts";
import { useAuth } from "./AuthProvider";
import { Field, Notice, SubmitButton, inputClass } from "./Field";
import { authErrorKey } from "./errors";

/** Opened from the password-reset email: Supabase signs the person in from the link. */
export function ResetForm() {
  const t = useTranslations("Account");
  const router = useRouter();
  const { ready, session } = useAuth();
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!ready) return <p role="status">{t("loading")}</p>;
  if (done) {
    return (
      <Notice tone="success">
        {t("reset.done")}{" "}
        <Link href="/dashboard" className="font-semibold underline">
          {t("goToDashboard")}
        </Link>
      </Notice>
    );
  }
  if (!session) {
    return (
      <Notice tone="error">
        {t("reset.expired")}{" "}
        <Link href="/account/forgot" className="font-semibold underline">
          {t("forgot.title")}
        </Link>
      </Notice>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    const next: typeof errors = {};
    if (password.length < MIN_PASSWORD)
      next.password = t("errors.passwordShort", { min: MIN_PASSWORD });
    if (confirm !== password) next.confirm = t("errors.passwordMismatch");
    setErrors(next);
    if (Object.keys(next).length) return;
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) {
      setError(t(`errors.${authErrorKey(err)}`));
      return;
    }
    setDone(true);
    router.prefetch("/dashboard");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Field
        label={t("fields.newPassword")}
        hint={t("fields.passwordHint", { min: MIN_PASSWORD })}
        error={errors.password}
        required
      >
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            name="password"
            type="password"
            autoComplete="new-password"
            required
            aria-required="true"
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={inputClass}
          />
        )}
      </Field>
      <Field label={t("fields.confirm")} error={errors.confirm} required>
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            aria-required="true"
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={inputClass}
          />
        )}
      </Field>
      <SubmitButton busy={busy}>{busy ? t("working") : t("reset.submit")}</SubmitButton>
    </form>
  );
}
