"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { accountsEnabled, getSupabase } from "@/lib/supabase";
import type { WorkshopOption } from "@/lib/accounts";
import { useAuth } from "@/components/account/AuthProvider";
import { Notice } from "@/components/account/Field";
import { Tabs } from "./Tabs";
import { Empty, WorkshopPicker, type TrackOption } from "./shared";
import { ProfileForm } from "./ProfileForm";
import { MemberTasks } from "./MemberTasks";
import { LeaderTasks } from "./LeaderTasks";
import { LeaderMembers } from "./LeaderMembers";
import { LeaderAccess } from "./LeaderAccess";

type LeaderTab = "members" | "tasks" | "leaders" | "profile";
type MemberTab = "tasks" | "profile";

export function Dashboard({
  workshops,
  tracks,
}: {
  workshops: WorkshopOption[];
  tracks: TrackOption[];
}) {
  const t = useTranslations("Dashboard");
  const ta = useTranslations("Account");
  const router = useRouter();
  const { ready, session, profile, reloadProfile } = useAuth();
  const [workshop, setWorkshop] = useState(workshops[0]?.slug ?? "");
  const [leaderTab, setLeaderTab] = useState<LeaderTab>("members");
  const [memberTab, setMemberTab] = useState<MemberTab>("tasks");

  useEffect(() => {
    if (accountsEnabled && ready && !session) router.replace("/account/signin");
  }, [ready, session, router]);

  async function signOut() {
    await getSupabase()?.auth.signOut();
    router.replace("/account/signin");
  }

  let body: React.ReactNode;
  if (!accountsEnabled) body = <Notice tone="info">{ta("notConfigured")}</Notice>;
  else if (!ready || !session) body = <p role="status">{ta("loading")}</p>;
  else if (!profile) body = <Notice tone="error">{t("noProfile")}</Notice>;
  else {
    const picker =
      workshops.length > 0 ? (
        <WorkshopPicker workshops={workshops} value={workshop} onChange={setWorkshop} />
      ) : null;
    const needsWorkshop = (node: React.ReactNode) =>
      workshop ? node : <Empty>{t("noWorkshops")}</Empty>;
    const profileForm = <ProfileForm profile={profile} tracks={tracks} onSaved={reloadProfile} />;
    // A committee head leads one committee; everyone else with a leader account leads them all.
    const scope = profile.committee_scope;
    const scopeName = scope ? (tracks.find((x) => x.slug === scope)?.name ?? scope) : null;

    body = (
      <>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-2xl font-extrabold">
              {t("hello", { name: profile.full_name || profile.email })}
            </p>
            <p className="mt-1 text-sm text-ink/70">
              {profile.role === "leader"
                ? t("leaderAccount", {
                    title: profile.title ? t(`titles.${profile.title}`) : t("leader"),
                  }) + (scopeName ? ` · ${t("headOf", { committee: scopeName })}` : "")
                : t("memberAccount")}
            </p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="rounded-full border-2 border-ink px-5 py-2 text-sm font-semibold hover:bg-ink hover:text-canvas"
          >
            {t("signOut")}
          </button>
        </div>

        {profile.role === "leader" ? (
          <Tabs
            label={t("sections")}
            selected={leaderTab}
            onSelect={setLeaderTab}
            tabs={[
              { key: "members", label: t("tabs.members") },
              { key: "tasks", label: t("tabs.tasks") },
              ...(scope ? [] : [{ key: "leaders" as const, label: t("tabs.leaders") }]),
              { key: "profile", label: t("tabs.profile") },
            ]}
          >
            {(leaderTab === "members" || leaderTab === "tasks") && (
              <div className="mb-6">{picker}</div>
            )}
            {leaderTab === "members" &&
              needsWorkshop(
                <LeaderMembers key={workshop} workshop={workshop} tracks={tracks} scope={scope} />,
              )}
            {leaderTab === "tasks" &&
              needsWorkshop(
                <LeaderTasks key={workshop} workshop={workshop} tracks={tracks} scope={scope} />,
              )}
            {leaderTab === "leaders" && !scope && (
              <LeaderAccess selfId={profile.id} tracks={tracks} />
            )}
            {leaderTab === "profile" && profileForm}
          </Tabs>
        ) : (
          <Tabs
            label={t("sections")}
            selected={memberTab}
            onSelect={setMemberTab}
            tabs={[
              { key: "tasks", label: t("tabs.myTasks") },
              { key: "profile", label: t("tabs.profile") },
            ]}
          >
            {memberTab === "tasks" && (
              <>
                <div className="mb-6">{picker}</div>
                {needsWorkshop(
                  <MemberTasks key={workshop} workshop={workshop} userId={profile.id} />,
                )}
              </>
            )}
            {memberTab === "profile" && profileForm}
          </Tabs>
        )}
      </>
    );
  }

  return (
    <section className="py-12">
      <div className="container-page">
        <h1 className="sr-only">{t("title")}</h1>
        {body}
      </div>
    </section>
  );
}
