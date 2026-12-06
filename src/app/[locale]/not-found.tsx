import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  const t = useTranslations("NotFound");
  return (
    <section className="container-page py-24 text-center">
      <p className="font-display text-7xl font-extrabold text-secondary">404</p>
      <h1 className="mt-4 text-3xl font-bold">{t("title")}</h1>
      <p className="mt-2 text-primary/70">{t("text")}</p>
      <Button href="/" variant="secondary" className="mt-8">
        {t("home")}
      </Button>
    </section>
  );
}
