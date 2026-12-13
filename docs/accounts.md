# Accounts and the dashboard

Members sign in to follow their workshop tasks; leaders (Supervision, Executive Board Advisors and
the Board) create tasks and follow every member's progress.

The website is static files on GitHub Pages, so accounts live in [Supabase](https://supabase.com)
(free tier). The browser talks to Supabase directly; **all security is in the database**
(Row Level Security), in [`supabase/migrations/`](../supabase/migrations/): `0001_accounts.sql`,
`0002_committee_scope.sql`, `0003_committee_requests.sql`, `0004_confirmed_profiles.sql`,
`0005_co_heads.sql`, `0006_event_rsvps.sql`, `0007_points.sql`, `0008_private_staff_pages.sql`, `0009_leaderboard.sql`, `0010_public_totals.sql`, `0011_events.sql`, `0012_event_posters.sql`, `0013_profile_required.sql` and `0014_attendance_real_events.sql`, run in that order.

## Who gets which account

| Email                                                          | Account                                |
| -------------------------------------------------------------- | -------------------------------------- |
| `82` + 5 or 6 digits `@horus.edu.eg` (students)                | **Member**                             |
| A student email on the **Board list**                          | **Leader** (Board)                     |
| Any other `@horus.edu.eg` email (staff, name-style)            | **Leader** (Supervision / Advisors)    |
| Anything else (`@gmail.com`, a mistyped number like `821234@`) | Can't sign up: the database rejects it |

An account only appears in the dashboard (and keeps its committee choice) once its email is
confirmed with the emailed code, so an account made with someone else's email never shows up.

Leaders manage the Board list from **Dashboard → Leaders**. Adding an email works before or after
that person signs up; removing a student email turns the account back into a member.

Each Board entry also has a **committee access**:

- **All committees** (the default): the Head of Technology (role _Head of Technology_; the
  AI, Cybersecurity, Software and Game Development heads work under them) and the rest of the
  leadership.
  Supervision and advisors (staff emails) always have this.
- **One committee**: a committee head or co-head. Add, change or remove them from
  **Dashboard → Committees**.

What each account can see:

- **Members**: their own profile, the workshop tasks for everyone and for their committee, and
  only their own progress.
- **Committee heads and co-heads**: the members of their committee and their progress. They add, edit and
  delete tasks for their committee only, and see the tasks for everyone without editing them.
- **Leaders of all committees**: every member and their progress, every task, the Board list and
  roles.

## Heads and co-heads

**Dashboard → Committees** lists the head and co-heads of each committee. Leaders of all committees
add them by student email (before or after they sign up), switch someone between head and co-head,
and remove them. A co-head can do everything the head can in that committee; neither can change who
leads it. Staff emails can't be co-heads, because they always see every committee.

Every role change is recorded by the database in `role_changes` (who, what and when). The last 20
show under **Role changes** on the same tab, and no one can edit or clear them from the website.

The public Team and committee pages come from `content/team.json`, not from these accounts: update
that file too (see the [content guide](content-guide.md#update-the-team)).

## Changing committee

A member picks a committee once (at sign-up, or later if they skipped it). After that they can't
change it themselves: on **My profile → Change committee** they send a request. The head of the
committee they want to join (or a leader of all committees) approves or rejects it in
**Dashboard → Requests**; approving moves the member at once. The head of the committee they are
leaving sees the request too, without deciding it.

## Events

**Dashboard → Events** adds, edits and deletes events. They appear on the site at once, with no
deploy: on the Events page, the home page and the page of their committee.

| Who                                                            | Which events             |
| -------------------------------------------------------------- | ------------------------ |
| Leaders of all committees, head and co-heads of the Events one | Any event                |
| Other heads and co-heads                                       | Their own committee only |

- Write the title and details in Arabic, English or both. With one language, both versions of the
  site show it.
- An event with tasks, or one people already got points for, can't be deleted; it can be edited.
- Events that are files in `content/events/` show in the same list but are edited in the files (see
  the [content guide](content-guide.md#add-an-event)). Use a file when the event needs a photo
  gallery, videos or its own picture when the link is shared.
- **Poster:** one picture (JPG, PNG or WebP). The browser makes it a JPEG of at most 1600 px before
  uploading it. It shows on the event's card and page.

Dashboard events live in the `events` table, and posters in the public Storage bucket
`event-posters`. Changing or deleting a poster, or deleting its event, removes the file. Until
`0011_events.sql` and `0012_event_posters.sql` have both run, the site shows the files only.

## RSVPs

The page of an event that isn't over yet has an **I'm going** button for signed-in people (visitors
are asked to sign in first, then come back to the event). Everyone sees how many are going, never
who. Leaders see the names in **Dashboard → Events → Attendance**: everyone for leaders of all
committees and for the heads and co-heads of HR and Events, and only their own committee for the
other heads.

The button stays hidden until `0006_event_rsvps.sql` has run. "Add to calendar" needs no account.

## Points

| For                                 | Points    | Who gives them                                                                |
| ----------------------------------- | --------- | ----------------------------------------------------------------------------- |
| Coming to an event                  | 15        | The head and co-heads of HR, or a leader of all committees                    |
| A workshop task, once approved      | 10        | The head or co-heads of the member's committee, or a leader of all committees |
| Winning or placing in a competition | 50 to 100 | Leaders of all committees                                                     |
| Anything else                       | 1 to 100  | Leaders of all committees                                                     |

- **Attendance:** **Dashboard → Events → Attendance** lists who pressed "I'm going". From the day of
  the event, the head or a co-head of HR presses **Came** for each person who was there, or adds
  someone by student ID. Pressing "I'm going" alone gives nothing. Once the day is over, whoever
  said they're going and wasn't confirmed shows as **Absent**; that takes no points away. Nobody can
  confirm themselves, so a leader of all committees confirms the HR head. Points are given only for
  an event the database knows (one added in **Dashboard → Events**, or a file listed in
  `event_files`, see [the content guide](content-guide.md)), and only from its first day.
- **Tasks:** **Dashboard → Members → Tasks**, then **Approve** next to a task the member marked done.
- **By hand:** **Dashboard → Points → Give points**, always with a reason the member can read.
- **Mistakes:** undo the attendance or the approval, or press **Cancel** in the points history.
- **Values:** change them at the bottom of **Dashboard → Points**. Points already given don't change.

Points live in `points_ledger`. A row is never edited or deleted, not even from the Supabase
dashboard: cancelling adds a second row that takes the points back. A total is always the sum of the
rows. The same thing is never rewarded twice, nobody can give points to themselves, and only student
accounts collect points.

## Member pages

A person's name in the dashboard opens their page (`/member?id=…`): role, committee, points,
workshops and events. It is for signed-in people only and never shows their email, student ID or
tasks. Anyone can hide theirs in **My points → Privacy**; then only they, the head of their
committee and the leaders of all committees can open it.

Pages of supervisors and advisors are always private: only they and the leaders of all committees can
open them. That covers every staff email and every account with the Supervision or Executive Board
Advisor role. Don't put `account` on their cards in `content/team.json`; the build refuses it.

To link a card on the public Team page to the person's page, put their account id in
`content/team.json` as `account`. The Committees tab then shows their Team page photo too.

## Leaderboard

The dashboard opens on the leaderboard for everyone. It ranks students by points: all time, this
month or last month, for everyone or one committee. People with the same points share a place. A month counts the awards given in it (Egypt time), and an award that
was cancelled later counts nowhere.

Supervisors and advisors never appear. Anyone can take their name off in **My points → Privacy**:
they keep their points and still see their own place.

## Numbers on the home page

The home page shows the points members earned this month, from `public_totals()`. Until there are any,
it shows "100% open source" instead. The members number is `members` in `src/lib/site.ts` until more
accounts than that exist; then it follows the accounts. Visitors only ever get these two totals.

## Member card

**My points** shows a card the person can share or download as a picture: name, committee (or role,
with a gold frame, for leaders), points, place, events and tasks. Each award is a star on it. The
place is left out for people who took their name off the leaderboard, and supervisors and advisors
have no card. The picture is drawn in the browser (`src/lib/card-image.ts`) and never uploaded.

People can put their photo on it. The photo stays in their browser's storage on that device, so it is
not on our servers, other members don't see it, and it has to be added again on another device.

## Set it up (once)

1. **Create the project.** Sign in to supabase.com (with the EVOLVE account), create a project in
   the region closest to Egypt (e.g. Frankfurt), and save the database password somewhere safe.
2. **Create the tables.** Open **SQL Editor → New query**, paste the whole of
   `supabase/migrations/0001_accounts.sql` and click **Run**. Then do the same with
   `0002_committee_scope.sql`, `0003_committee_requests.sql`, `0004_confirmed_profiles.sql`, `0005_co_heads.sql`, `0006_event_rsvps.sql`, `0007_points.sql`, `0008_private_staff_pages.sql`, `0009_leaderboard.sql`, `0010_public_totals.sql`, `0011_events.sql`, `0012_event_posters.sql`, `0013_profile_required.sql` and `0014_attendance_real_events.sql`. (With the Supabase CLI:
   `supabase link` then `supabase db push`.)
3. **Allow the site's links.** **Authentication → URL Configuration**:
   - Site URL: `https://technicalheadevolve-spec.github.io/Evolve/`
   - Redirect URLs: `https://technicalheadevolve-spec.github.io/Evolve/**` and, for local work,
     `http://localhost:3000/**`. Add `https://evolve-hue.me/**` when the domain moves.
4. **Email sending.** Supabase's built-in sender allows only a few emails per hour, enough to
   test but not for 150+ members signing up. In **Authentication → Emails → SMTP Settings**
   connect a real sender. We use the community Gmail `evolvehue@gmail.com` with an
   [app password](https://myaccount.google.com/apppasswords): host `smtp.gmail.com`, port
   `465`, username and sender `evolvehue@gmail.com`, sender name `EVOLVE`. Keep
   **Confirm email** turned on: it proves people own their university address.
5. **Send a code, not a link.** In **Authentication → Emails → Templates**, in both
   **Confirm signup** and **Reset password**, put `{{ .Token }}` (the code) where the message
   has `{{ .ConfirmationURL }}` (the link). The site asks for the code after sign-up, on
   sign-in when the email isn't confirmed yet, and on Forgot password.
6. **Connect the website.** In **Project Settings → API keys** copy the Project URL and the
   publishable (or `anon`) key. Both are public by design. On GitHub open
   **Settings → Secrets and variables → Actions → Variables** and add:
   - `SUPABASE_URL` = the Project URL
   - `SUPABASE_ANON_KEY` = the publishable / anon key

   Then re-run the **Deploy to GitHub Pages** workflow. Until these exist the site builds with
   accounts switched off (the Sign in link is hidden and the account pages say so).

7. **First leaders.** Supervision and advisors are leaders as soon as they sign up with their
   staff email. To add the first Board members before any leader exists, run in the SQL editor:

   ```sql
   insert into public.leader_allowlist (email, title) values ('8212345@horus.edu.eg', 'board');
   ```

Never put the **service role** (secret) key in the website or the repository.

## Local development

Copy `.env.example` to `.env.local`, fill in the two values and run `npm run dev`. Pages:
`/en/account/signup/`, `/en/account/signin/`, `/en/dashboard/`.

## Workshops and tasks

Tasks belong to a workshop: any event of type **Workshop**, added in **Dashboard → Events** or as a
file in `content/events/` with `type: "workshop"`. Add the event first, then leaders pick it in
**Dashboard → Tasks** and add tasks. Members mark each task
_To do_ / _In progress_ / _Done_ and can attach a link (GitHub, Drive, itch.io) and a note.

A task is for **everyone in the workshop** or for **one committee**; members see only the tasks
for them, and a member's progress counts only those tasks.

## Changing the database

Never edit a migration that has already run. Add a new file, e.g.
`supabase/migrations/0015_resources.sql`, run it the same way, and update the types in
`src/lib/accounts.ts`.
