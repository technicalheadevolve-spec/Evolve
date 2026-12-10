"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { accountsEnabled } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

// Supabase keeps the session in localStorage as sb-<project>-auth-token. Reading the key
// directly keeps the Supabase library off the public pages.
const hasSession = () =>
  Object.keys(localStorage).some((k) => k.startsWith("sb-") && k.endsWith("-auth-token"));
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};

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
  const signedIn = useSyncExternalStore(subscribe, hasSession, () => false);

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
