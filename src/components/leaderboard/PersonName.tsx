import { useTranslations } from "next-intl";
import type { BoardPerson } from "@/lib/points";
import { MemberLink } from "@/components/dashboard/shared";

/** A name that opens the person's page, or plain text when they hid their page. */
export function PersonName({ person, selfId }: { person: BoardPerson; selfId: string }) {
  const t = useTranslations("Leaderboard");
  const name = person.full_name ?? t("noName");
  return (
    <>
      {person.page ? <MemberLink id={person.id} name={name} /> : <bdi>{name}</bdi>}
      {person.id === selfId && <span className="ms-1.5 text-sm font-normal">({t("you")})</span>}
    </>
  );
}
