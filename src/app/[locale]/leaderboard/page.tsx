import { getTracks, pick } from "@/lib/content";
import { initLocale, privatePageMetadata, type LocaleParams } from "@/lib/page";
import { AuthProvider } from "@/components/account/AuthProvider";
import { Leaderboard } from "@/components/leaderboard/Leaderboard";

export const generateMetadata = ({ params }: LocaleParams) =>
  privatePageMetadata(params, "leaderboardTitle");

export default async function LeaderboardPage({ params }: LocaleParams) {
  const locale = await initLocale(params);
  const tracks = getTracks().map((tr) => ({ slug: tr.slug, name: pick(tr.name, locale) }));
  return (
    <AuthProvider>
      <Leaderboard tracks={tracks} />
    </AuthProvider>
  );
}
