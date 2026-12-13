"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { getSupabase } from "@/lib/supabase";
import {
  MIN_PASSWORD,
  isHorusEmail,
  normalizeEmail,
  completeUniversityEmail,
} from "@/lib/accounts";
import { Field, Notice, SubmitButton, inputClass, PasswordInput } from "./Field";
import { authErrorKey } from "./errors";
import { authRedirect } from "./redirect";
import { CodeForm } from "./CodeForm";

type Option = { slug: string; name: string };
type Errors = Partial<Record<"fullName" | "email" | "password" | "confirm", string>>;

export function SignUpForm({ tracks }: { tracks: Option[] }) {
  const t = useTranslations("Account");
  const locale = useLocale();
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  // Drop a field's error as soon as it is edited, so a fixed field stops showing it.
  const clearError = (e: React.FormEvent<HTMLFormElement>) => {
    const name = (e.target as HTMLInputElement).name as keyof Errors;
    if (!errors[name]) return;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim();
    const email = normalizeEmail(String(form.get("email") ?? ""));
    const track = String(form.get("track") ?? "");
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");

    const next: Errors = {};
    if (fullName.length < 3) next.fullName = t("errors.fullName");
    if (!isHorusEmail(email)) next.email = t("errors.notUniversityEmail");
    if (password.length < MIN_PASSWORD)
      next.password = t("errors.passwordShort", { min: MIN_PASSWORD });
    if (confirm !== password) next.confirm = t("errors.passwordMismatch");
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) {
      // move focus to the first field with a problem
      const first = Object.keys(next)[0];
      e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, track },
        emailRedirectTo: authRedirect(locale, "dashboard"),
      },
    });
    setBusy(false);
    if (error) {
      setFormError(t(`errors.${authErrorKey(error)}`));
      return;
    }
    // With email confirmation on, Supabase answers an existing address with an empty user
    if (data.user && data.user.identities?.length === 0) {
      setFormError(t("errors.alreadyRegistered"));
      return;
    }
    setSentTo(email);
  }

  // the account exists; the emailed code activates it and signs the person in
  if (sentTo) {
    return (
      <div className="space-y-5">
        <Notice tone="success">
          <p className="font-semibold">{t("signup.checkEmailTitle")}</p>
          <p className="mt-1">{t("signup.checkEmailText", { email: `\u2066${sentTo}\u2069` })}</p>
        </Notice>
        <CodeForm email={sentTo} type="signup" onVerified={() => router.replace("/dashboard")} />
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} onInput={clearError} noValidate className="space-y-5">
      {formError && <Notice tone="error">{formError}</Notice>}
      <Field label={t("fields.fullName")} error={errors.fullName} required>
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            name="fullName"
            autoComplete="name"
            required
            aria-required="true"
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={inputClass}
          />
        )}
      </Field>
      <Field label={t("fields.email")} hint={t("fields.emailHint")} error={errors.email} required>
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            name="email"
            type="email"
            onInput={completeUniversityEmail}
            inputMode="email"
            autoComplete="email"
            dir="ltr"
            placeholder="8212345@horus.edu.eg"
            required
            aria-required="true"
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={inputClass}
          />
        )}
      </Field>
      <Field label={t("fields.track")} hint={t("fields.trackHint")}>
        {({ id, describedBy }) => (
          <select
            id={id}
            name="track"
            aria-describedby={describedBy}
            className={inputClass}
            defaultValue=""
          >
            <option value="">{t("fields.trackNone")}</option>
            {tracks.map((tr) => (
              <option key={tr.slug} value={tr.slug}>
                {tr.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field
        label={t("fields.password")}
        hint={t("fields.passwordHint", { min: MIN_PASSWORD })}
        error={errors.password}
        required
      >
        {({ id, describedBy, invalid }) => (
          <PasswordInput
            id={id}
            name="password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD}
            required
            aria-required="true"
            aria-invalid={invalid}
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <Field label={t("fields.confirm")} error={errors.confirm} required>
        {({ id, describedBy, invalid }) => (
          <PasswordInput
            id={id}
            name="confirm"
            autoComplete="new-password"
            required
            aria-required="true"
            aria-invalid={invalid}
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <SubmitButton busy={busy}>{busy ? t("working") : t("signup.submit")}</SubmitButton>
      <p className="text-center text-sm text-ink/70">
        {t("signup.haveAccount")}{" "}
        <Link
          href="/account/signin"
          className="font-semibold text-gold-ink underline-offset-4 hover:underline"
        >
          {t("signin.title")}
        </Link>
      </p>
    </form>
  );
}
