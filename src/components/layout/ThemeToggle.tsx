"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { applyTheme, hasSavedTheme, useIsDark } from "@/lib/theme";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

/** Light / dark switch. Follows the OS setting until the visitor picks a theme. */
export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations("Nav");
  const isDark = useIsDark();

  // Keep following the OS preference while the visitor hasn't chosen.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => {
      if (!hasSavedTheme()) applyTheme(e.matches ? "dark" : "light", false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <button
      type="button"
      onClick={() => applyTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? t("themeLight") : t("themeDark")}
      title={isDark ? t("themeLight") : t("themeDark")}
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-full text-ink/80 hover:bg-ink/5 hover:text-ink",
        className,
      )}
    >
      {/* Icons swap with CSS so the server-rendered HTML is right before hydration */}
      <Icon name="moon" className="size-5 dark:hidden" />
      <Icon name="sun" className="hidden size-5 dark:block" />
    </button>
  );
}
