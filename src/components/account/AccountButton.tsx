"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { accountsEnabled } from "@/lib/supabase-config";
import { hasStoredSession, subscribeToSession } from "@/lib/session";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

function useSignedIn() {
  return useSyncExternalStore(subscribeToSession, hasStoredSession, () => false);
}

/**
 * The site's main call to action: "Create account" for visitors, "Dashboard" once signed in.
 * Until accounts are set up (no Supabase variables) it falls back to "Join us".
 * `compact` drops the person icon on small phones, so the button fits in the header bar.
 * `arrow` puts a trailing arrow in place of the person icon, for the big buttons on the home page.
 */
export function AccountButton({
  className,
  onClick,
  arrow = false,
  compact = false,
  label,
  only,
}: {
  className?: string;
  onClick?: () => void;
  arrow?: boolean;
  compact?: boolean;
  /** Text for visitors in place of "Create account", e.g. "Join EVOLVE" on the home page. */
  label?: string;
  /** Show it only to visitors ("Create account") or only once signed in ("Dashboard"). */
  only?: "visitor" | "member";
}) {
  const t = useTranslations("Account");
  const tNav = useTranslations("Nav");
  const signedIn = useSignedIn();

  if (only === (signedIn && accountsEnabled ? "visitor" : "member")) return null;
  if (!accountsEnabled) {
    return (
      <Button href="/join" className={className} onClick={onClick}>
        {tNav("join")}
      </Button>
    );
  }
  return (
    <Button
      href={signedIn ? "/dashboard" : "/account/signup"}
      className={className}
      onClick={onClick}
    >
      {!arrow && (
        <Icon
          name="user"
          aria-hidden="true"
          className={compact ? "size-4 max-sm:hidden" : "size-4"}
        />
      )}
      {signedIn ? t("dashboardLink") : (label ?? t("signUpLink"))}
      {arrow && <Icon name="arrow" aria-hidden="true" className="size-4 nudge rtl:rotate-180" />}
    </Button>
  );
}

/** A plain "Sign in" link for visitors who already have an account; nothing once signed in. */
export function SignInLink({ className, onClick }: { className?: string; onClick?: () => void }) {
  const t = useTranslations("Account");
  const signedIn = useSignedIn();
  if (!accountsEnabled || signedIn) return null;
  return (
    <Button href="/account/signin" variant="outline" className={className} onClick={onClick}>
      {t("signInLink")}
    </Button>
  );
}
