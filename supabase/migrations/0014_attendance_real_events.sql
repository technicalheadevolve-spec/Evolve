-- EVOLVE accounts: points for coming only to events that exist, from their first day
--
-- set_attendance() and add_attendee() (0007) checked only that the event's name looked right. So
-- whoever confirms attendance (the head and co-heads of HR, and leaders of every committee) could
-- give the 15 points again and again, once for each made-up name.
--
-- Now the points are given only for an event the database knows, and only from its first day (in
-- Egypt), as the dashboard already asked for:
--   * an event added from the dashboard is in public.events (0011);
--   * an event written as a file (content/events/<slug>.mdx) is listed in public.event_files
--     below. When a new event file needs attendance, add one line for it in the SQL editor:
--       insert into public.event_files (slug, starts_on) values ('2027-03-ctf-night', '2027-03-10');
--
-- Taking attendance back still works for any name, so points given before this can be cancelled.
--
-- Run after 0001 to 0013. Safe to run more than once. If 0007 is ever run again, run this one
-- after it.

-- ---------------------------------------------------------------------------------------------
-- Events written as files
-- ---------------------------------------------------------------------------------------------

create table if not exists public.event_files (
  slug text primary key check (slug ~ '^[a-z0-9-]{1,120}$'),
  -- the date in the file's front matter
  starts_on date not null,
  added_at timestamptz not null default now()
);

insert into public.event_files (slug, starts_on) values
  ('2026-09-ai-orientation-day', '2026-09-07'),
  ('2026-09-choose-your-character', '2026-09-21'),
  ('2026-11-godot-game-dev-workshop', '2026-11-25'),
  ('2026-11-alexandria-trip', '2026-11-27')
on conflict (slug) do nothing;

-- Only the functions below read it; the project admin edits it in the SQL editor.
alter table public.event_files enable row level security;
revoke all on public.event_files from anon, authenticated;

-- The first day of an event, from the dashboard or from a file. Null when there is no such event.
create or replace function public.event_start(slug text)
returns date language sql stable security definer set search_path = public as $$
  select starts_on from (
    select e.starts_on from public.events e where e.slug = event_start.slug
    union all
    select f.starts_on from public.event_files f where f.slug = event_start.slug
  ) s
  limit 1
$$;
revoke all on function public.event_start(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Attendance: the same as in 0007, with the event checked before giving points
-- ---------------------------------------------------------------------------------------------

create or replace function public.set_attendance(slug text, person uuid, attended boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  award bigint;
  starts date;
begin
  if not public.can_confirm_attendance() then
    raise exception 'not_allowed' using errcode = 'insufficient_privilege';
  end if;
  if slug is null or slug !~ '^[a-z0-9-]{1,120}$' then
    raise exception 'bad event' using errcode = 'check_violation';
  end if;
  if attended then
    starts := public.event_start(slug);
    if starts is null then
      raise exception 'unknown_event' using errcode = 'no_data_found';
    end if;
    if starts > (now() at time zone 'Africa/Cairo')::date then
      raise exception 'not_started' using errcode = 'check_violation';
    end if;
    perform public.write_points(person, 'event_attended',
      (select points from public.point_rules where kind = 'event_attended'), slug, null, null);
  else
    award := public.active_award(person, 'event_attended', slug);
    if award is not null then
      perform public.take_back(award, null);
    end if;
  end if;
end $$;

revoke all on function public.set_attendance(text, uuid, boolean) from public, anon;
grant execute on function public.set_attendance(text, uuid, boolean) to authenticated;
