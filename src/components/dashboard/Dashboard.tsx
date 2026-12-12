"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { accountsEnabled, getSupabase } from "@/lib/supabase";
import type { EventOption, WorkshopOption } from "@/lib/accounts";
import type { LeaderPhoto } from "@/lib/content";
import { useAuth } from "@/components/account/AuthProvider";
import { Notice } from "@/components/account/Field";
import { Tabs } from "./Tabs";
import { Avatar, Empty, WorkshopPicker, type TrackOption } from "./shared";
import { PageHeader } from "@/components/ui/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { ProfileForm } from "./ProfileForm";
import { MemberTasks } from "./MemberTasks";
import { LeaderTasks } from "./LeaderTasks";
import { LeaderMembers } from "./LeaderMembers";
import { LeaderAccess } from "./LeaderAccess";
import { LeaderRequests } from "./LeaderRequests";
import { Committees } from "./Committees";
import { Attendance } from "./Attendance";
import { LeaderPoints } from "./LeaderPoints";
import { MyPoints } from "./MyPoints";
import { Leaderboard } from "@/components/leaderboard/Leaderboard";

type LeaderTab =
  | "leaderboard"
  | "members"
  | "tasks"
  | "attendance"
  | "points"
  | "requests"
  | "committees"
  | "leaders"
  | "myPoints"
  | "profile";
type MemberTab = "leaderboard" | "tasks" | "points" | "profile";

export function Dashboard({
  workshops,
  events,
  tracks,
  photos,
}: {
  workshops: WorkshopOption[];
  events: EventOption[];
  tracks: TrackOption[];
  photos: LeaderPhoto[];
}) {
  const t = useTranslations("Dashboard");
  const ta = useTranslations("Account");
  const router = useRouter();
  const { ready, session, profile, reloadProfile } = useAuth();
  const [workshop, setWorkshop] = useState(workshops[0]?.slug ?? "");
  // everyone lands on the leaderboard
  const [leaderTab, setLeaderTab] = useState<LeaderTab>("leaderboard");
  const [memberTab, setMemberTab] = useState<MemberTab>("leaderboard");

  useEffect(() => {
    if (accountsEnabled && ready && !session) router.replace("/account/signin");
  }, [ready, session, router]);

  async function signOut() {
    await getSupabase()?.auth.signOut();
    router.replace("/account/signin");
  }

  // Before the profile is known, show the plain banner and a message under it.
  let notice: React.ReactNode = null;
  if (!accountsEnabled) notice = <Notice tone="info">{ta("notConfigured")}</Notice>;
  else if (!ready || !session) notice = <p role="status">{ta("loading")}</p>;
  else if (!profile) notice = <Notice tone="error">{t("noProfile")}</Notice>;

  if (notice || !profile) {
    return (
      <>
        <PageHeader title={t("title")} />
        <section className="py-12">
          <div className="container-page">{notice}</div>
        </section>
      </>
    );
  }

  const picker =
    workshops.length > 0 ? (
      <div className="mb-8">
        <WorkshopPicker workshops={workshops} value={workshop} onChange={setWorkshop} />
      </div>
    ) : null;
  const needsWorkshop = (node: React.ReactNode) =>
    workshop ? node : <Empty icon="calendar">{t("noWorkshops")}</Empty>;
  const profileForm = <ProfileForm profile={profile} tracks={tracks} onSaved={reloadProfile} />;
  const myPoints = (
    <MyPoints profile={profile} events={events} tracks={tracks} onSaved={reloadProfile} />
  );
  const leaderboard = <Leaderboard tracks={tracks} selfId={profile.id} />;
  // A committee head leads one committee; everyone else with a leader account leads them all.
  const scope = profile.committee_scope;
  const scopeName = scope ? (tracks.find((x) => x.slug === scope)?.name ?? scope) : null;
  const trackName = tracks.find((x) => x.slug === profile.track)?.name;
  const name = profile.full_name || profile.email;
  const accountLabel =
    profile.role === "leader"
      ? profile.title === "co_head" && scopeName
        ? t("leaderAccount", { title: t("coHeadOf", { committee: scopeName }) })
        : t("leaderAccount", {
            title: profile.title ? t(`titles.${profile.title}`) : t("leader"),
          }) + (scopeName ? ` · ${t("headOf", { committee: scopeName })}` : "")
      : t("memberAccount");

  return (
    <>
      <PageHeader
        eyebrow={accountLabel}
        title={t("hello", { name })}
        // the email is wrapped in a left-to-right isolate so Arabic pages keep it readable
        subtitle={[`\u2066${profile.email}\u2069`, trackName].filter(Boolean).join(" · ")}
      >
        <div className="flex items-center gap-4">
          <Avatar name={name} className="size-14 text-lg ring-4 ring-white/10" />
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-2 rounded-full border-2 border-white/80 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-primary"
          >
            <Icon name="logout" className="size-4 rtl:-scale-x-100" />
            {t("signOut")}
          </button>
        </div>
      </PageHeader>

      <section className="pb-16">
        <div className="container-page">
          {profile.role === "leader" ? (
            <Tabs
              label={t("sections")}
              selected={leaderTab}
              onSelect={setLeaderTab}
              tabs={[
                { key: "leaderboard", label: t("tabs.leaderboard"), icon: "trophy" },
                { key: "members", label: t("tabs.members"), icon: "users" },
                { key: "tasks", label: t("tabs.tasks"), icon: "form" },
                { key: "attendance", label: t("tabs.attendance"), icon: "calendar" },
                { key: "points", label: t("tabs.points"), icon: "star" },
                { key: "requests", label: t("tabs.requests"), icon: "arrow" },
                { key: "committees", label: t("tabs.committees"), icon: "spark" },
                ...(scope
                  ? []
                  : [{ key: "leaders" as const, label: t("tabs.leaders"), icon: "shield" }]),
                // staff accounts don't collect points
                ...(profile.student_id
                  ? [{ key: "myPoints" as const, label: t("tabs.myPoints"), icon: "rocket" }]
                  : []),
                { key: "profile", label: t("tabs.profile"), icon: "user" },
              ]}
            >
              {leaderTab === "leaderboard" && leaderboard}
              {(leaderTab === "members" || leaderTab === "tasks") && picker}
              {leaderTab === "members" &&
                needsWorkshop(
                  <LeaderMembers
                    key={workshop}
                    workshop={workshop}
                    tracks={tracks}
                    scope={scope}
                  />,
                )}
              {leaderTab === "tasks" &&
                needsWorkshop(
                  <LeaderTasks key={workshop} workshop={workshop} tracks={tracks} scope={scope} />,
                )}
              {leaderTab === "attendance" && (
                <Attendance events={events} tracks={tracks} scope={scope} selfId={profile.id} />
              )}
              {leaderTab === "points" && (
                <LeaderPoints events={events} tracks={tracks} scope={scope} selfId={profile.id} />
              )}
              {leaderTab === "requests" && <LeaderRequests tracks={tracks} scope={scope} />}
              {leaderTab === "committees" && (
                <Committees tracks={tracks} scope={scope} photos={photos} />
              )}
              {leaderTab === "leaders" && !scope && (
                <LeaderAccess selfId={profile.id} tracks={tracks} />
              )}
              {leaderTab === "myPoints" && myPoints}
              {leaderTab === "profile" && profileForm}
            </Tabs>
          ) : (
            <Tabs
              label={t("sections")}
              selected={memberTab}
              onSelect={setMemberTab}
              tabs={[
                { key: "leaderboard", label: t("tabs.leaderboard"), icon: "trophy" },
                { key: "tasks", label: t("tabs.myTasks"), icon: "form" },
                { key: "points", label: t("tabs.myPoints"), icon: "star" },
                { key: "profile", label: t("tabs.profile"), icon: "user" },
              ]}
            >
              {memberTab === "leaderboard" && leaderboard}
              {memberTab === "tasks" && (
                <>
                  {picker}
                  {needsWorkshop(
                    <MemberTasks key={workshop} workshop={workshop} userId={profile.id} />,
                  )}
                </>
              )}
              {memberTab === "points" && myPoints}
              {memberTab === "profile" && profileForm}
            </Tabs>
          )}
        </div>
      </section>
    </>
  );
}
