import teamData from "@content/team.json";

/**
 * Board roles ("President", "Co-President"…) come from content/team.json, by account id: the
 * database only knows that someone is on the board. Leadership only, so staff stay out of it.
 */
const roles = new Map(
  teamData.flatMap((m) =>
    m.group === "leadership" && "account" in m && m.account ? [[m.account, m.role] as const] : [],
  ),
);

export const boardRole = (id: string, locale: string) => {
  const role = roles.get(id);
  return role && (locale === "ar" ? role.ar : role.en);
};
