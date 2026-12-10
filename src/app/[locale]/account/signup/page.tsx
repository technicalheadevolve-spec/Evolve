import { getTranslations } from "next-intl/server";
import { initLocale, privatePageMetadata, type LocaleParams } from "@/lib/page";
import { AccountShell } from "@/components/account/AccountShell";
import { SignUpForm } from "@/components/account/SignUpForm";
import { getTracks, pick } from "@/lib/content";
export const generateMetadata = ({ params }: LocaleParams) =>
  privatePageMetadata(params, "signup.title");

export default async function Page({ params }: LocaleParams) {
  const locale = await initLocale(params);
  const t = await getTranslations("Account");
  return (
    <AccountShell title={t("signup.title")} intro={t("signup.intro")}>
      <SignUpForm
        tracks={getTracks().map((tr) => ({ slug: tr.slug, name: pick(tr.name, locale) }))}
      />
    </AccountShell>
  );
}
