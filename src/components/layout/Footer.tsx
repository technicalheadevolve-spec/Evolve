import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { navItems, site } from "@/lib/site";
import { Icon } from "@/components/ui/Icon";

export async function Footer() {
  const t = await getTranslations("Footer");
  const nav = await getTranslations("Nav");
  const contact = await getTranslations("Contact.channels");

  const socials = [
    { href: site.links.facebook, icon: "facebook", label: "Facebook" },
    { href: site.links.instagram, icon: "instagram", label: "Instagram" },
    { href: site.links.github, icon: "github", label: "GitHub" },
    { href: site.links.whatsapp, icon: "chat", label: "WhatsApp" },
  ];

  return (
    <footer className="bg-primary text-white">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Image
            src="/brand/logo-stacked-dark.png"
            alt={site.fullName}
            width={150}
            height={142}
            className="h-28 w-auto"
          />
          <p className="mt-5 font-display text-sm font-bold tracking-[0.2em] text-secondary uppercase">
            {t("tagline")}
          </p>
          <p className="mt-1 text-sm tracking-widest text-white/60 uppercase">{t("motto")}</p>
        </div>

        <div>
          <h2 className="mb-4 text-sm font-bold tracking-widest text-secondary uppercase">
            {t("explore")}
          </h2>
          <ul className="space-y-2 text-white/75">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-secondary">
                  {nav(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="mb-4 text-sm font-bold tracking-widest text-secondary uppercase">
            {t("community")}
          </h2>
          <ul className="space-y-3">
            {socials.map((s) => (
              <li key={s.href}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 text-white/75 hover:text-secondary"
                >
                  <Icon name={s.icon} className="size-5" />
                  {s.label}
                </a>
              </li>
            ))}
            <li>
              <a
                href={site.links.joinForm}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 text-white/75 hover:text-secondary"
              >
                <Icon name="form" className="size-5" />
                {contact("form")}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-6 text-xs text-white/50 sm:flex-row">
          <p>{t("rights", { year: new Date().getFullYear() })}</p>
          <a
            href={site.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 hover:text-secondary"
          >
            <Icon name="github" className="size-4" />
            {t("edit")}
          </a>
        </div>
      </div>
    </footer>
  );
}
