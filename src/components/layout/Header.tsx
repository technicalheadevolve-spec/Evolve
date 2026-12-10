"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { navItems, site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { AccountLink } from "@/components/account/AccountLink";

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
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label={site.fullName}>
          <Image
            src="/brand/logo-icon-sm.webp"
            alt=""
            width={40}
            height={50}
            className="h-10 w-auto dark:hidden"
            priority
          />
          <Image
            src="/brand/logo-icon-on-dark-sm.webp"
            alt=""
            width={40}
            height={50}
            className="hidden h-10 w-auto dark:block"
          />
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
          <AccountLink compact />
          <Button href="/join" className="px-5 py-2 whitespace-nowrap">
            {t("join")}
          </Button>
        </div>

        <div className="flex items-center gap-1 lg:hidden">
          <ThemeToggle />

          <button
            type="button"
            className="rounded-lg p-2"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={t("menu")}
            onClick={() => setOpen((v) => !v)}
          >
            <Icon name={open ? "close" : "menu"} />
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="border-t border-ink/10 bg-surface lg:hidden"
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
              <LocaleSwitcher />
              <AccountLink onClick={() => setOpen(false)} />
              <Button href="/join" className="px-5 py-2">
                {t("join")}
              </Button>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
