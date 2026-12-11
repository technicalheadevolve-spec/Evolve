"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { getSupabase } from "@/lib/supabase";
import { Field, Notice, SubmitButton, inputClass } from "./Field";
import { authErrorKey } from "./errors";

/** Seconds before "Send a new code" works again, so people don't hit the email limit. */
const RESEND_WAIT = 60;

/** Keeps an email in left-to-right order inside Arabic text. */
const ltr = (s: string) => `\u2066${s}\u2069`;

/**
 * The code Supabase emails (instead of a link): "signup" confirms a new account, "recovery"
 * signs the person in to choose a new password. Verifying signs them in.
 */
export function CodeForm({
  email,
  type,
  onVerified,
}: {
  email: string;
  type: "signup" | "recovery";
  onVerified: () => void;
}) {
  const t = useTranslations("Account");
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(RESEND_WAIT);

  // count down to when a new code may be sent
  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  async function verify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const token = String(new FormData(e.currentTarget).get("code") ?? "").replace(/\s+/g, "");
    if (!/^\d{6,10}$/.test(token)) {
      setError(t("code.badFormat"));
      e.currentTarget.querySelector<HTMLElement>('[name="code"]')?.focus();
      return;
    }
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    const { error: err } = await supabase.auth.verifyOtp({ email, token, type });
    setBusy(false);
    if (err) {
      setError(t(`errors.${authErrorKey(err)}`));
      return;
    }
    setError(undefined);
    onVerified();
  }

  async function resend() {
    const supabase = getSupabase();
    if (!supabase) return;
    setInfo(null);
    const { error: err } =
      type === "signup"
        ? await supabase.auth.resend({ type: "signup", email })
        : await supabase.auth.resetPasswordForEmail(email);
    if (err) {
      setError(t(`errors.${authErrorKey(err)}`));
      return;
    }
    setError(undefined);
    setInfo(t("code.resent"));
    setWait(RESEND_WAIT);
  }

  return (
    <form onSubmit={verify} noValidate className="space-y-5">
      {info && <Notice tone="success">{info}</Notice>}
      <Field
        label={t("code.label")}
        hint={t("code.hint", { email: ltr(email) })}
        error={error}
        required
      >
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={10}
            dir="ltr"
            placeholder="123456"
            required
            aria-required="true"
            aria-invalid={invalid}
            aria-describedby={describedBy}
            onInput={() => error && setError(undefined)}
            className={`${inputClass} text-center font-display text-2xl tracking-[0.4em]`}
          />
        )}
      </Field>
      <SubmitButton busy={busy}>{busy ? t("working") : t("code.submit")}</SubmitButton>
      <p className="text-center text-sm text-ink/70">
        {wait > 0 ? (
          <span>{t("code.resendIn", { s: wait })}</span>
        ) : (
          <button
            type="button"
            onClick={resend}
            className="font-semibold text-gold-ink underline-offset-4 hover:underline"
          >
            {t("code.resend")}
          </button>
        )}
      </p>
    </form>
  );
}
