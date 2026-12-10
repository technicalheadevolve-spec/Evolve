"use client";

import { useTranslations } from "next-intl";
import { accountsEnabled } from "@/lib/supabase";
import { Notice } from "./Field";
import { PageHeader } from "@/components/ui/PageHeader";

/**
 * The site's navy banner with the form in a card under it; explains when accounts are not set
 * up yet.
 */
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
    <>
      <PageHeader title={title} subtitle={intro} />
      <section className="pb-16">
        <div className="container-page max-w-lg">
          <div className="relative z-10 -mt-8 rounded-2xl border border-t-4 border-ink/10 border-t-secondary bg-surface p-6 shadow-lg sm:p-8">
            {accountsEnabled ? children : <Notice tone="info">{t("notConfigured")}</Notice>}
          </div>
        </div>
      </section>
    </>
  );
}
