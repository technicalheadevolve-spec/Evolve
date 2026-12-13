"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { accountsEnabled } from "@/lib/supabase-config";
import { hasStoredSession, subscribeToSession } from "@/lib/session";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

/**
 * The header's main button: "Sign in" for visitors, "Dashboard" once signed in.
 * Until accounts are set up (no Supabase variables) it falls back to "Join us".
 */
export function AccountButton({
  className,
  onClick,
}: {
  className?: string;
  onClick?: () => void;
}) {
  const t = useTranslations("Account");
  const tNav = useTranslations("Nav");
  const signedIn = useSyncExternalStore(subscribeToSession, hasStoredSession, () => false);

  if (!accountsEnabled) {
    return (
      <Button href="/join" className={className} onClick={onClick}>
        {tNav("join")}
      </Button>
    );
  }
  return (
    <Button
      href={signedIn ? "/dashboard" : "/account/signin"}
      className={className}
      onClick={onClick}
    >
      <Icon name="user" aria-hidden="true" className="size-4" />
      {signedIn ? t("dashboardLink") : t("signInLink")}
    </Button>
  );
}
