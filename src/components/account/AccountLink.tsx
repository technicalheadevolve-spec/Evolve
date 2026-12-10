"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { accountsEnabled } from "@/lib/supabase";
import { cn } from "@/lib/utils";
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
 * "Sign in" for visitors, "Dashboard" once signed in. Hidden until accounts are set up.
 * `compact` shows only an icon (with the text as its accessible name) up to xl screens, where
 * the desktop header has no room for another word.
 */
export function AccountLink({
  className,
  onClick,
  compact,
}: {
  className?: string;
  onClick?: () => void;
  compact?: boolean;
}) {
  const t = useTranslations("Account");
  const signedIn = useSyncExternalStore(subscribe, hasSession, () => false);
  if (!accountsEnabled) return null;
  const label = signedIn ? t("dashboardLink") : t("signInLink");
  return (
    <Link
      href={signedIn ? "/dashboard" : "/account/signin"}
      onClick={onClick}
      title={compact ? label : undefined}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold whitespace-nowrap text-ink/80 hover:text-ink",
        className,
      )}
    >
      {compact && <Icon name="user" aria-hidden="true" className="size-5" />}
      {/* compact: icon only below xl; the text stays for screen readers */}
      <span className={compact ? "sr-only xl:not-sr-only" : undefined}>{label}</span>
    </Link>
  );
}
