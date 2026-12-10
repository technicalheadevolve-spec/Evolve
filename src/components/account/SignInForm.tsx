"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { getSupabase } from "@/lib/supabase";
import { normalizeEmail } from "@/lib/accounts";
import { useAuth } from "./AuthProvider";
import { Field, Notice, SubmitButton, inputClass } from "./Field";
import { authErrorKey } from "./errors";

export function SignInForm() {
  const t = useTranslations("Account");
  const router = useRouter();
  const { ready, session } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // already signed in: go straight to the dashboard
  useEffect(() => {
    if (ready && session) router.replace("/dashboard");
  }, [ready, session, router]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = normalizeEmail(String(form.get("email") ?? ""));
    const password = String(form.get("password") ?? "");
    if (!email || !password) {
      setError(t("errors.missing"));
      return;
    }
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (err) {
      setError(t(`errors.${authErrorKey(err)}`));
      return;
    }
    router.replace("/dashboard");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error && <Notice tone="error">{error}</Notice>}
      <Field label={t("fields.email")} required>
        {({ id, describedBy }) => (
          <input
            id={id}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            dir="ltr"
            required
            aria-required="true"
            aria-describedby={describedBy}
            className={inputClass}
          />
        )}
      </Field>
      <Field label={t("fields.password")} required>
        {({ id, describedBy }) => (
          <input
            id={id}
            name="password"
            type="password"
            autoComplete="current-password"
            required
            aria-required="true"
            aria-describedby={describedBy}
            className={inputClass}
          />
        )}
      </Field>
      <div className="text-end text-sm">
        <Link href="/account/forgot" className="text-gold-ink underline-offset-4 hover:underline">
          {t("signin.forgot")}
        </Link>
      </div>
      <SubmitButton busy={busy}>{busy ? t("working") : t("signin.submit")}</SubmitButton>
      <p className="text-center text-sm text-ink/70">
        {t("signin.noAccount")}{" "}
        <Link
          href="/account/signup"
          className="font-semibold text-gold-ink underline-offset-4 hover:underline"
        >
          {t("signup.title")}
        </Link>
      </p>
    </form>
  );
}
