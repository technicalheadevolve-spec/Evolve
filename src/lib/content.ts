import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import type { CalendarEvent } from "@/lib/calendar";
import { site } from "@/lib/site";
import tracksData from "@content/tracks.json";
import teamData from "@content/team.json";
import spotlightData from "@content/spotlight.json";
import quizData from "@content/quiz.json";

/**
 * Content layer.
 *
 * - JSON (tracks, team) holds both languages in one file: { en: "...", ar: "..." }.
 * - MDX collections (events, blog, projects) use one file per entry: `content/<collection>/<slug>.mdx`.
 *   An optional Arabic translation lives next to it as `<slug>.ar.mdx`. When it is missing,
 *   the English file is shown on the Arabic site.
 *
 * Everything is validated with zod at build time, so a typo in front matter fails the build
 * (and CI) with a clear message instead of shipping a broken page.
 */

const CONTENT_DIR = path.join(process.cwd(), "content");

const localized = z.object({ en: z.string().min(1), ar: z.string().min(1) });
export type Localized = z.infer<typeof localized>;

// ---------- Tracks / committees ----------

const trackSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  code: z.string(),
  group: z.enum(["technical", "non-technical"]),
  icon: z.string(),
  name: localized,
  summary: localized,
  topics: z.array(localized),
  tools: z.array(z.string()).default([]),
});
export type Track = z.infer<typeof trackSchema>;

// ---------- Team ----------

/** Board groups, in the order they appear on the Team page. */
export const teamGroups = ["supervisors", "advisors", "leadership", "heads"] as const;

const memberSchema = z.object({
  group: z.enum(teamGroups),
  name: z.string().min(2),
  /** square portrait in /public/images/team/ */
  photo: z.string().startsWith("/images/").nullable(),
  /** role on the board, e.g. "PR Head" */
  role: localized,
  /** optional academic position, e.g. "Teaching Assistant" */
  title: localized.optional(),
  /** committee slug from tracks.json, links the card to the committee page */
  track: z.string().optional(),
  /** for the "heads" group: shown on the committee's page, head first */
  position: z.enum(["head", "co_head"]).optional(),
  /** other committees this person leads, e.g. the Technology Head over the technical ones */
  oversees: z.array(z.string()).optional(),
  linkedin: z.string().url().optional(),
  github: z.string().url().optional(),
  /** id of their account on the site: the name then opens their member page */
  account: z.uuid().optional(),
});
export type Member = z.infer<typeof memberSchema>;

/** "Best member" spotlight. While name is null the Team page shows a placeholder. */
const spotlightSchema = z.object({
  name: z.string().min(2).nullable(),
  photo: z.string().startsWith("/images/").nullable(),
  role: localized.nullable(),
  /** e.g. { en: "November 2026", ar: "نوفمبر 2026" } */
  period: localized.nullable(),
  /** a sentence or two on why they were chosen */
  reason: localized.nullable(),
});
export type Spotlight = z.infer<typeof spotlightSchema>;

// ---------- Committee quiz ----------

const quizSchema = z
  .array(
    z.object({
      question: localized,
      answers: z
        .array(
          z.object({
            text: localized,
            /** points each committee gets when this answer is picked, by slug from tracks.json */
            fits: z.record(z.string(), z.number().int().min(1).max(3)),
          }),
        )
        .min(2),
    }),
  )
  .min(3);

// ---------- MDX collections ----------

const date = z
  .union([z.string(), z.date()])
  .transform((d) => (typeof d === "string" ? d : d.toISOString().slice(0, 10)));

const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'use 24-hour time in quotes, like "18:00"');

const eventSchema = z.object({
  title: z.string(),
  date,
  endDate: date.optional(),
  /** Egypt time, e.g. "18:00"; used for "Add to calendar". Without it the event is all day. */
  startTime: time.optional(),
  endTime: time.optional(),
  location: z.string(),
  track: z.string().optional(),
  type: z.enum([
    "workshop",
    "session",
    "ctf",
    "hackathon",
    "meetup",
    "competition",
    "trip",
    "other",
  ]),
  summary: z.string(),
  cover: z.string().optional(),
  registrationUrl: z.string().url().optional(),
  /** photos shown in a gallery on the event page; alt text is required for accessibility */
  gallery: z
    .array(
      z.object({
        src: z.string().startsWith("/images/"),
        alt: z.string().min(5),
        /** pixel size; defaults to a 16:9 photo. Set both for square or portrait images. */
        width: z.number().int().positive().default(1280),
        height: z.number().int().positive().default(720),
      }),
    )
    .default([]),
  /** session recordings on YouTube, shown as players on the event page */
  videos: z
    .array(
      z.object({
        /** the 11-character id from the link: youtu.be/<id> or youtube.com/watch?v=<id> */
        youtube: z.string().regex(/^[A-Za-z0-9_-]{11}$/, "use the 11-character YouTube video id"),
        title: z.string().min(3),
      }),
    )
    .default([]),
});

const blogSchema = z.object({
  title: z.string(),
  date,
  author: z.string(),
  summary: z.string(),
  tags: z.array(z.string()).default([]),
  cover: z.string().optional(),
});

const projectSchema = z.object({
  title: z.string(),
  date,
  summary: z.string(),
  track: z.string().optional(),
  repo: z.string().url().optional(),
  demo: z.string().url().optional(),
  members: z.array(z.string()).default([]),
  tech: z.array(z.string()).default([]),
  cover: z.string().optional(),
});

const collections = {
  events: eventSchema,
  blog: blogSchema,
  projects: projectSchema,
} as const;

export type CollectionName = keyof typeof collections;
export type EventMeta = z.infer<typeof eventSchema>;
export type BlogMeta = z.infer<typeof blogSchema>;
export type ProjectMeta = z.infer<typeof projectSchema>;
type MetaOf<C extends CollectionName> = z.infer<(typeof collections)[C]>;

export type Entry<C extends CollectionName> = {
  slug: string;
  meta: MetaOf<C>;
  body: string;
  /** true when an Arabic translation file was used */
  translated: boolean;
};

function readEntry<C extends CollectionName>(
  collection: C,
  slug: string,
  locale: string,
): Entry<C> | null {
  const dir = path.join(CONTENT_DIR, collection);
  const localizedFile = path.join(dir, `${slug}.${locale}.mdx`);
  const baseFile = path.join(dir, `${slug}.mdx`);
  const useLocalized = locale !== "en" && fs.existsSync(localizedFile);
  const file = useLocalized ? localizedFile : baseFile;
  if (!fs.existsSync(file)) return null;

  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  const parsed = collections[collection].safeParse(data);
  if (!parsed.success) {
    throw new Error(
      `Invalid front matter in content/${collection}/${path.basename(file)}:\n${z.prettifyError(parsed.error)}`,
    );
  }
  return { slug, meta: parsed.data as MetaOf<C>, body: content, translated: useLocalized };
}

export function getSlugs(collection: CollectionName): string[] {
  const dir = path.join(CONTENT_DIR, collection);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".mdx") && f.split(".").length === 2) // skip <slug>.ar.mdx
    .map((f) => f.replace(/\.mdx$/, ""));
}

export function getEntries<C extends CollectionName>(collection: C, locale: string): Entry<C>[] {
  return getSlugs(collection)
    .map((slug) => readEntry(collection, slug, locale))
    .filter((e): e is Entry<C> => e !== null)
    .sort((a, b) => b.meta.date.localeCompare(a.meta.date));
}

export function getEntry<C extends CollectionName>(collection: C, slug: string, locale: string) {
  return readEntry(collection, slug, locale);
}

export function splitEvents(events: Entry<"events">[]) {
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = events
    .filter((e) => (e.meta.endDate ?? e.meta.date) >= today)
    .sort((a, b) => a.meta.date.localeCompare(b.meta.date));
  const past = events.filter((e) => (e.meta.endDate ?? e.meta.date) < today);
  return { upcoming, past };
}

export const toCalendarEvent = (e: Entry<"events">, locale: string): CalendarEvent => ({
  slug: e.slug,
  title: e.meta.title,
  summary: e.meta.summary,
  location: e.meta.location,
  date: e.meta.date,
  endDate: e.meta.endDate,
  startTime: e.meta.startTime,
  endTime: e.meta.endTime,
  url: `${site.url}/${locale}/events/${e.slug}/`,
});

// ---------- JSON getters ----------

const tracks = z.array(trackSchema).parse(tracksData);
const team = z.array(memberSchema).parse(teamData);
for (const m of team) {
  if (m.account && (m.group === "supervisors" || m.group === "advisors")) {
    throw new Error(
      `content/team.json: ${m.name} is staff, and staff pages are private: remove "account"`,
    );
  }
}
const spotlight = spotlightSchema.parse(spotlightData);

const quiz = quizSchema.parse(quizData);
for (const slug of quiz.flatMap((q) => q.answers.flatMap((a) => Object.keys(a.fits)))) {
  if (!tracks.some((t) => t.slug === slug)) {
    throw new Error(`content/quiz.json: "${slug}" is not a committee in content/tracks.json`);
  }
}

export const getQuiz = () => quiz;
export const getTracks = () => tracks;
export const getTrack = (slug: string) => tracks.find((t) => t.slug === slug);
export const getTeam = () => team;

/** Who leads a committee: its head, its co-heads, then whoever oversees it. */
export const getCommitteeLeaders = (slug: string) => {
  const rank = (m: Member) => (m.track !== slug ? 2 : m.position === "co_head" ? 1 : 0);
  return team
    .filter((m) => m.position && (m.track === slug || m.oversees?.includes(slug)))
    .sort((a, b) => rank(a) - rank(b));
};

/** Board members' photos for the dashboard. Staff are left out: their accounts stay private. */
export const getLeaderPhotos = () =>
  team.flatMap((m) =>
    m.photo && (m.group === "leadership" || m.group === "heads")
      ? [{ name: m.name, photo: m.photo, track: m.track, account: m.account }]
      : [],
  );
export type LeaderPhoto = ReturnType<typeof getLeaderPhotos>[number];
export const getSpotlight = () => spotlight;

export const pick = (value: Localized, locale: string) => (locale === "ar" ? value.ar : value.en);
