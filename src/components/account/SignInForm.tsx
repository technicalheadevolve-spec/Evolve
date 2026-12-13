"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { getSupabase } from "@/lib/supabase";
import { normalizeEmail, completeUniversityEmail } from "@/lib/accounts";
import { useAuth } from "./AuthProvider";
import { Field, Notice, SubmitButton, inputClass, PasswordInput } from "./Field";
import { authErrorKey } from "./errors";
import { CodeForm } from "./CodeForm";
import { afterSignIn } from "./redirect";

export function SignInForm() {
  const t = useTranslations("Account");
  const router = useRouter();
  const { ready, session } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // set when the account exists but its email was never confirmed
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);

  // already signed in: go straight on
  useEffect(() => {
    if (ready && session) router.replace(afterSignIn());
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
      const key = authErrorKey(err);
      if (key === "notConfirmed") {
        // send a fresh code so they can confirm right here
        await supabase.auth.resend({ type: "signup", email });
        setUnconfirmed(email);
        return;
      }
      setError(t(`errors.${key}`));
      return;
    }
    router.replace(afterSignIn());
  }

  if (unconfirmed) {
    return (
      <div className="space-y-5">
        <Notice tone="info">{t("errors.notConfirmed")}</Notice>
        <CodeForm
          email={unconfirmed}
          type="signup"
          onVerified={() => router.replace(afterSignIn())}
        />
      </div>
    );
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
            onInput={completeUniversityEmail}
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
          <PasswordInput
            id={id}
            name="password"
            autoComplete="current-password"
            required
            aria-required="true"
            aria-describedby={describedBy}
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
