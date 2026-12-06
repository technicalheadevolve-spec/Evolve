import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { initLocale, paramLocale, type LocaleParams } from "@/lib/page";
import { site } from "@/lib/site";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Icon } from "@/components/ui/Icon";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const t = await getTranslations({ locale: await paramLocale(params), namespace: "Contact" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function ContactPage({ params }: LocaleParams) {
  await initLocale(params);
  const t = await getTranslations("Contact");
  const channels = [
    {
      key: "facebook",
      icon: "facebook",
      label: "Facebook",
      handle: "Evolve HUE",
      href: site.links.facebook,
    },
    {
      key: "email",
      icon: "mail",
      label: "Email",
      handle: site.contact.email,
      href: `mailto:${site.contact.email}`,
    },
    {
      key: "phone",
      icon: "phone",
      label: "Phone / WhatsApp",
      handle: site.contact.phone,
      href: site.contact.phoneHref,
    },
    {
      key: "instagram",
      icon: "instagram",
      label: "Instagram",
      handle: "@evolve_hue",
      href: site.links.instagram,
    },
    {
      key: "github",
      icon: "github",
      label: "GitHub",
      handle: "technicalheadevolve-spec",
      href: site.links.github,
    },
    {
      key: "whatsapp",
      icon: "chat",
      label: "WhatsApp",
      handle: "EVOLVE Community",
      href: site.links.whatsapp,
    },
    {
      key: "form",
      icon: "form",
      label: "Google Forms",
      handle: "forms.gle",
      href: site.links.joinForm,
    },
  ] as const;

  return (
    <>
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <section className="py-20">
        <div className="container-page">
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {channels.map((c) => (
              <li key={c.key}>
                <a
                  href={c.href}
                  {...(c.href.startsWith("http") && {
                    target: "_blank",
                    rel: "noopener noreferrer",
                  })}
                  className="group flex h-full flex-col items-center rounded-2xl bg-surface p-8 text-center shadow-sm transition hover:shadow-md motion-safe:hover:-translate-y-0.5"
                >
                  <span className="flex size-14 items-center justify-center rounded-2xl bg-band text-secondary">
                    <Icon name={c.icon} className="size-7" />
                  </span>
                  <h2 className="mt-4 text-lg font-bold">{c.label}</h2>
                  <p className="text-sm text-ink/70">{t(`channels.${c.key}`)}</p>
                  <p className="mt-3 font-mono text-sm text-gold-ink" dir="ltr">
                    {c.handle}
                  </p>
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-16 rounded-3xl bg-band p-10 text-white">
            <SectionHeading title={t("partnerTitle")} align="start" light />
            <p className="max-w-3xl text-white/75">{t("partnerText")}</p>
          </div>
        </div>
      </section>
    </>
  );
}
