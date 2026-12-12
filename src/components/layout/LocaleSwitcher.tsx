"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

/** Switches between EN and AR while staying on the current page. */
export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations("Nav");
  const locale = useLocale();
  const pathname = usePathname();
  const other = locale === "ar" ? "en" : "ar";

  return (
    <Link
      href={pathname}
      locale={other}
      hrefLang={other}
      className={cn(
        "inline-flex pressable items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-ink/80 hover:text-ink",
        className,
      )}
    >
      <Icon name="globe" className="size-4" />
      {t("language")}
    </Link>
  );
}
