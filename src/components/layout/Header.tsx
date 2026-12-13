"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { navItems, site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { LogoIcon } from "@/components/brand/Logo";
import { Icon } from "@/components/ui/Icon";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { AccountButton, SignInLink } from "@/components/account/AccountButton";

export function Header() {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-surface/90 backdrop-blur">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:rounded focus:bg-band focus:px-4 focus:py-2 focus:text-white"
      >
        {t("skip")}
      </a>
      <div className="container-page flex h-16 items-center justify-between gap-2 sm:gap-4">
        <Link
          href="/"
          className="group/logo flex shrink-0 items-center gap-2"
          aria-label={site.fullName}
        >
          <LogoIcon motion="hover" className="h-10 w-auto" />
          <span className="font-display text-xl font-extrabold tracking-wider text-ink">
            EVOLV<span className="text-secondary">E</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center xl:gap-1">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn(
                    "rounded-full px-2 py-2 text-sm font-medium whitespace-nowrap transition-colors xl:px-3",
                    isActive(item.href) ? "bg-ink text-canvas" : "text-ink/75 hover:text-ink",
                  )}
                >
                  {t(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-1 lg:flex xl:gap-2">
          <ThemeToggle />
          <LocaleSwitcher />
          <AccountButton className="px-5 py-2 whitespace-nowrap" />
        </div>

        <div className="flex items-center sm:gap-1 lg:hidden">
          {/* on phones signed-in people find Dashboard in the menu */}
          <AccountButton
            only="visitor"
            compact
            className="px-3 py-2 text-xs whitespace-nowrap sm:px-4 sm:text-sm"
          />
          {/* on small phones the theme switch moves into the menu, to leave room for the button */}
          <ThemeToggle className="max-sm:hidden" />

          <button
            type="button"
            className="rounded-lg p-2"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={t("menu")}
            onClick={() => setOpen((v) => !v)}
          >
            <Icon
              key={String(open)}
              name={open ? "close" : "menu"}
              className={open ? "motion-safe:animate-pop" : undefined}
            />
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="border-t border-ink/10 bg-surface motion-safe:animate-enter lg:hidden"
        >
          <ul className="container-page flex flex-col py-3">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn(
                    "block rounded-lg px-3 py-3 font-medium",
                    isActive(item.href) ? "bg-ink/5 text-ink" : "text-ink/75",
                  )}
                >
                  {t(item.key)}
                </Link>
              </li>
            ))}
            <li className="mt-2 flex items-center justify-between gap-2 border-t border-ink/10 pt-4">
              <span className="flex items-center gap-1">
                <LocaleSwitcher />
                <ThemeToggle className="sm:hidden" />
              </span>
              <SignInLink className="px-5 py-2" onClick={() => setOpen(false)} />
              <AccountButton only="member" className="px-5 py-2" onClick={() => setOpen(false)} />
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
