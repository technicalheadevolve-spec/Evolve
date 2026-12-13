# Content guide

Everything visitors read lives in `content/` and `messages/`. You can edit it **without writing code**,
even directly on github.com (open a file → ✏️ → "Propose changes").

> The build validates every file. If you make a mistake (a missing field, a wrong date format),
> CI fails on your pull request and tells you which file and field to fix.

## Add an event

The quick way is the website itself: committee heads and co-heads add events in **Dashboard → Events**
(see [accounts](accounts.md#events)). Use a file, as below, when the event needs a photo gallery, videos
or its own picture when the link is shared.

Create `content/events/<yyyy-mm>-<short-name>.mdx`. The file name becomes the URL:
`content/events/2027-03-ctf-night.mdx` → `evolve-hue.me/en/events/2027-03-ctf-night/`

```mdx
---
title: "CTF Night"
date: "2027-03-10" # YYYY-MM-DD (required)
endDate: "2027-03-11" # optional, for multi-day events
startTime: "18:00" # optional, Egypt time, 24-hour
endTime: "20:00" # optional
location: "Horus University, Lab 3"
type: "ctf" # workshop | session | ctf | hackathon | meetup | competition | other
track: "cybersecurity" # optional, a slug from content/tracks.json
summary: "One sentence shown on cards."
registrationUrl: "https://forms.gle/..." # optional
---

Write the full description here in **Markdown**.
```

Until the event is over its page has **Add to calendar** (with a reminder one day before in the
Apple, Outlook and phone version) and **I'm going**. Set `startTime` so the calendar entry has the
right hour; without it the event takes the whole day.

If HR will confirm who came (attendance points), the database also needs to know the event. A
leader of all committees runs this once in the Supabase SQL editor, with the file name and `date`:

```sql
insert into public.event_files (slug, starts_on) values ('2027-03-ctf-night', '2027-03-10');
```

Without it, pressing **Came** says the event isn't registered. Events added in **Dashboard → Events**
don't need this.

### Event photos

Put the photos in `public/images/events/<event-file-name>/` (`.webp`, about 1280 px wide, under 300 KB each)
and list them in the front matter. Every photo needs a short description (`alt`) for screen readers;
write it in Arabic in the `.ar.mdx` file. The first photo is shown large. `cover` is the image used
when the event link is shared.

The build makes smaller copies of every picture in `public/images` (`scripts/images.mjs`), so phones
download the size they show. Nothing to do: add the full picture, never the copies.

```yaml
cover: "/images/events/2026-11-alexandria-trip/3-boat-group.webp"
gallery:
  - src: "/images/events/2026-11-alexandria-trip/1-on-the-bus.webp"
    alt: "EVOLVE members smiling on the bus at the start of the trip"
```

Photos are assumed to be 16:9 landscape. For square or portrait images (for example recap slides),
add their size so the thumbnail is not cropped:

```yaml
gallery:
  - src: "/images/events/2026-11-godot-game-dev-workshop/2-editor-tour.webp"
    alt: "A labelled diagram of the Godot editor panels"
    width: 1200
    height: 1200
```

Blur or crop out anything private before publishing, such as names, student IDs or phone numbers
in screenshots.

### Session recordings

To show YouTube recordings on the event page, list them under `videos`. Use the 11-character id
from the link: for `https://youtu.be/DTAxG1QWq2A` it is `DTAxG1QWq2A`.

```yaml
videos:
  - youtube: "DTAxG1QWq2A"
    title: "Session 2: Learn how to build your first game"
```

Each video shows as its thumbnail; the YouTube player only loads when someone presses play.

Events move from "Upcoming" to "Past" automatically after their date.

## Write a blog post

Create `content/blog/<short-title>.mdx`:

```mdx
---
title: "Getting started with PyTorch"
date: "2027-01-20"
author: "Your Name"
summary: "One sentence shown on cards."
tags: ["ai-ml", "tutorial"]
---

Your article in Markdown: headings (##), lists, links, `code`, images...
```

## Showcase a project

Create `content/projects/<project-name>.mdx`:

```mdx
---
title: "Smart Attendance"
date: "2027-01-05"
summary: "Face-recognition attendance for lectures."
track: "ai-ml"
repo: "https://github.com/technicalheadevolve-spec/smart-attendance"
demo: "https://..." # optional
members: ["Name One", "Name Two"]
tech: ["Python", "OpenCV", "FastAPI"]
supervisor: "Dr. Name" # optional
cover: "/images/projects/smart-attendance/1-poster.webp" # optional, a wide picture
coverAlt: "What the picture shows" # with a cover
---

What it does, how it works, what you learned.
```

## Translate an entry to Arabic

Add a file with the same name plus `.ar` next to the English one:

```
content/events/2027-03-ctf-night.mdx      ← English (required)
content/events/2027-03-ctf-night.ar.mdx   ← Arabic (optional)
```

Without an `.ar.mdx`, the Arabic site shows the English text with a "not translated yet" notice.

## Update the team

Edit `content/team.json`. Each board member is one entry. `group` decides the section they appear in
(`supervisors`, `advisors`, `leadership` or `heads`); members show in the order of the file.

```json
{
  "group": "heads",
  "name": "Full Name",
  "photo": "/images/team/full-name.webp",
  "role": { "en": "PR Head", "ar": "رئيس لجنة العلاقات العامة" },
  "title": { "en": "Teaching Assistant", "ar": "مساعد تدريس" },
  "track": "pr",
  "position": "head",
  "github": "https://github.com/username",
  "linkedin": "https://www.linkedin.com/in/username"
}
```

For the `heads` group, `position` is `head` or `co_head`. With `track` it shows the person on that
committee's page, the head first. `oversees` (a list of committee slugs) also shows them on other
committees' pages, like the Technology Head on the technical ones.

`title` (academic position), `track` (links the card to that committee's page), `github` and
`linkedin` are optional. So is `account`: the id of the person's account, which makes their name open
their member page. It is the part after `?id=` in that page's address (see
[accounts.md](accounts.md#member-pages)). Put photos in `public/images/team/`: square, at least 320×320, `.webp`,
under 50 KB. **Only publish a photo with the person's consent.**

### Best member spotlight

The top of the Team page features the best member. Fill in `content/spotlight.json`:

```json
{
  "name": "Full Name",
  "photo": "/images/team/full-name.webp",
  "role": { "en": "Media Co-Head", "ar": "الرئيس المشارك للميديا" },
  "period": { "en": "December 2026", "ar": "ديسمبر 2026" },
  "reason": { "en": "One or two sentences on why.", "ar": "جملة أو جملتان عن السبب." }
}
```

Set `name` back to `null` to show the "coming soon" placeholder again.

## Committees

`content/tracks.json` lists the 8 committees. Each one has its own page at `/tracks/<slug>/`.
Change a `slug` only if you also update every `track:` field that points to it.

### The "Which committee fits you?" quiz

The questions on the home page are in `content/quiz.json`. Each answer has `fits`: how many points
(1 to 3) it gives to each committee. The committee with the most points is suggested. When you change
it, make sure every committee can still win.

## UI text (buttons, headings, navigation)

These are in `messages/en.json` and `messages/ar.json`. Both files must have the **same keys**.

## Images

- Put them in `public/images/<section>/` and reference them as `/images/<section>/file.webp`
- Prefer `.webp`, keep files under 300 KB
- Always describe the image for screen readers (alt text)
