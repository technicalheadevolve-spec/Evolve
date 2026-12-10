import { getTranslations } from "next-intl/server";
import { initLocale, privatePageMetadata, type LocaleParams } from "@/lib/page";
import { AccountShell } from "@/components/account/AccountShell";
import { ForgotForm } from "@/components/account/ForgotForm";

export const generateMetadata = ({ params }: LocaleParams) =>
  privatePageMetadata(params, "forgot.title");

export default async function Page({ params }: LocaleParams) {
  await initLocale(params);
  const t = await getTranslations("Account");
  return (
    <AccountShell title={t("forgot.title")} intro={t("forgot.intro")}>
      <ForgotForm />
    </AccountShell>
  );
}
