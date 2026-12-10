import { getTranslations } from "next-intl/server";
import { initLocale, privatePageMetadata, type LocaleParams } from "@/lib/page";
import { AccountShell } from "@/components/account/AccountShell";
import { SignInForm } from "@/components/account/SignInForm";

export const generateMetadata = ({ params }: LocaleParams) =>
  privatePageMetadata(params, "signin.title");

export default async function Page({ params }: LocaleParams) {
  await initLocale(params);
  const t = await getTranslations("Account");
  return (
    <AccountShell title={t("signin.title")} intro={t("signin.intro")}>
      <SignInForm />
    </AccountShell>
  );
}
