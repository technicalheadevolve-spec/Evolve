"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { getSupabase } from "@/lib/supabase";
import { isHorusEmail, normalizeEmail, completeUniversityEmail } from "@/lib/accounts";
import { Field, Notice, SubmitButton, inputClass } from "./Field";
import { authErrorKey } from "./errors";
import { authRedirect } from "./redirect";
import { CodeForm } from "./CodeForm";

export function ForgotForm() {
  const t = useTranslations("Account");
  const locale = useLocale();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = normalizeEmail(String(new FormData(e.currentTarget).get("email") ?? ""));
    if (!isHorusEmail(email)) {
      setFieldError(t("errors.notUniversityEmail"));
      e.currentTarget.querySelector<HTMLElement>('[name="email"]')?.focus();
      return;
    }
    setFieldError(undefined);
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: authRedirect(locale, "account/reset"),
    });
    setBusy(false);
    if (err) {
      setError(t(`errors.${authErrorKey(err)}`));
      return;
    }
    // Same answer whether or not the account exists, so the form can't be used to look up emails
    setSentTo(email);
  }

  // the emailed code signs the person in, then they choose a new password
  if (sentTo) {
    return (
      <div className="space-y-5">
        <Notice tone="success">{t("forgot.sent")}</Notice>
        <CodeForm
          email={sentTo}
          type="recovery"
          onVerified={() => router.replace("/account/reset")}
        />
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Field label={t("fields.email")} error={fieldError} required>
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            name="email"
            type="email"
            onInput={completeUniversityEmail}
            inputMode="email"
            autoComplete="email"
            dir="ltr"
            required
            aria-required="true"
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={inputClass}
          />
        )}
      </Field>
      <SubmitButton busy={busy}>{busy ? t("working") : t("forgot.submit")}</SubmitButton>
      <p className="text-center text-sm">
        <Link href="/account/signin" className="text-gold-ink underline-offset-4 hover:underline">
          {t("backToSignin")}
        </Link>
      </p>
    </form>
  );
}
