import { getTranslations } from "next-intl/server";
import { initLocale, privatePageMetadata, type LocaleParams } from "@/lib/page";
import { AccountShell } from "@/components/account/AccountShell";
import { ResetForm } from "@/components/account/ResetForm";

export const generateMetadata = ({ params }: LocaleParams) =>
  privatePageMetadata(params, "reset.title");

export default async function Page({ params }: LocaleParams) {
  await initLocale(params);
  const t = await getTranslations("Account");
  return (
    <AccountShell title={t("reset.title")} intro={t("reset.intro")}>
      <ResetForm />
    </AccountShell>
  );
}
