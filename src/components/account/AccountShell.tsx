"use client";

import { useTranslations } from "next-intl";
import { accountsEnabled } from "@/lib/supabase";
import { Notice } from "./Field";

/** Centered card for the sign-in / sign-up forms; explains when accounts are not set up yet. */
export function AccountShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  const t = useTranslations("Account");
  return (
    <section className="py-16">
      <div className="container-page max-w-md">
        <div className="rounded-2xl border border-ink/10 bg-surface p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-extrabold">{title}</h1>
          {intro && <p className="mt-2 text-ink/70">{intro}</p>}
          <div className="mt-6">
            {accountsEnabled ? children : <Notice tone="info">{t("notConfigured")}</Notice>}
          </div>
        </div>
      </div>
    </section>
  );
}
