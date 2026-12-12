-- EVOLVE accounts: events added from the dashboard, and attendance for HR
--
-- Until now an event was a file in content/events. Those stay as they are. This table holds the
-- events leaders add from Dashboard -> Events; the website shows both together.
--
-- Who adds, edits and deletes them:
--   * leaders of every committee, and the head and co-heads of the Events committee: any event
--   * other heads and co-heads: events of their own committee
-- Everyone, visitors included, can read them.
--
-- Attendance: the head and co-heads of HR now confirm who came, instead of the Events committee.
-- Leaders of every committee still can, because nobody can confirm their own attendance. The
-- Events committee still sees who is coming.
--
-- Run after 0001 to 0010. Safe to run more than once. (Running 0007 again would give attendance
-- back to the Events committee: run this one again after it.)

-- ---------------------------------------------------------------------------------------------
-- Events
-- ---------------------------------------------------------------------------------------------

create table if not exists public.events (
  -- the same kind of name the files have: RSVPs, attendance and tasks refer to it
  slug text primary key check (slug ~ '^[a-z0-9-]{1,120}$'),
  -- one language is enough: the site shows it in both until the other is written
  title_ar text check (char_length(title_ar) between 3 and 150),
  title_en text check (char_length(title_en) between 3 and 150),
  details_ar text check (char_length(details_ar) <= 4000),
  details_en text check (char_length(details_en) <= 4000),
  type text not null default 'other' check (type in
    ('workshop', 'session', 'ctf', 'hackathon', 'meetup', 'competition', 'trip', 'other')),
  starts_on date not null,
  ends_on date,
  -- Egypt time, like 18:00; without a start time the event is all day
  start_time text check (start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  end_time text check (end_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  location text not null check (char_length(location) between 2 and 200),
  -- the committee that organises it, or null for all of EVOLVE
  track text check (track ~ '^[a-z0-9-]{1,40}$'),
  registration_url text check (registration_url ~ '^https://[^\s]+$'
                               and char_length(registration_url) <= 500),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_title check (title_ar is not null or title_en is not null),
  constraint events_days check (ends_on is null or ends_on >= starts_on),
  constraint events_times check (
    end_time is null
    or (start_time is not null and (coalesce(ends_on, starts_on) > starts_on or end_time > start_time))
  )
);
create index if not exists events_starts_on_idx on public.events (starts_on desc);

drop trigger if exists events_touch on public.events;
create trigger events_touch
  before update on public.events
  for each row execute function public.touch_updated_at();

-- The database picks the slug, so nobody can take over the RSVPs or points of another event.
create or replace function public.name_event()
returns trigger language plpgsql set search_path = public as $$
begin
  new.slug := to_char(new.starts_on, 'YYYY-MM') || '-' || substr(md5(gen_random_uuid()::text), 1, 8);
  return new;
end $$;
drop trigger if exists name_event on public.events;
create trigger name_event
  before insert on public.events
  for each row execute function public.name_event();

-- An event with tasks, or with people who got points for coming, stays: their history names it.
-- Otherwise it goes with its "I'm going" list.
create or replace function public.clear_event()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.tasks where event_slug = old.slug)
     or exists (
       select 1 from public.points_ledger l
       where l.kind = 'event_attended' and l.source_id = old.slug and l.reverses is null
         and not exists (select 1 from public.points_ledger r where r.reverses = l.id)
     ) then
    raise exception 'event_in_use' using errcode = 'check_violation';
  end if;
  delete from public.event_rsvps where event_slug = old.slug;
  return old;
end $$;
drop trigger if exists clear_event on public.events;
create trigger clear_event
  before delete on public.events
  for each row execute function public.clear_event();
revoke all on function public.name_event(), public.clear_event() from public, anon, authenticated;

-- May the signed-in person manage an event of this committee (null: all of EVOLVE)?
create or replace function public.can_manage_event(committee text)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_full_leader() or public.leads_track('events')
      or (committee is not null and public.leads_track(committee))
$$;
revoke all on function public.can_manage_event(text) from public, anon;
grant execute on function public.can_manage_event(text) to authenticated;

alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;
-- everything except who added it
grant select (slug, title_ar, title_en, details_ar, details_en, type, starts_on, ends_on,
              start_time, end_time, location, track, registration_url)
  on public.events to anon, authenticated;
-- everything except the slug, and who added it and when
grant insert (title_ar, title_en, details_ar, details_en, type, starts_on, ends_on, start_time,
              end_time, location, track, registration_url),
      update (title_ar, title_en, details_ar, details_en, type, starts_on, ends_on, start_time,
              end_time, location, track, registration_url),
      delete
  on public.events to authenticated;

drop policy if exists "everyone reads events" on public.events;
create policy "everyone reads events" on public.events
  for select to anon, authenticated using (true);
drop policy if exists "leaders add events" on public.events;
create policy "leaders add events" on public.events
  for insert to authenticated with check (public.can_manage_event(track));
drop policy if exists "leaders edit events" on public.events;
create policy "leaders edit events" on public.events
  for update to authenticated
  using (public.can_manage_event(track)) with check (public.can_manage_event(track));
drop policy if exists "leaders delete events" on public.events;
create policy "leaders delete events" on public.events
  for delete to authenticated using (public.can_manage_event(track));

-- ---------------------------------------------------------------------------------------------
-- Attendance: HR
-- ---------------------------------------------------------------------------------------------

-- set_attendance() and add_attendee() (0007) ask this before doing anything.
create or replace function public.can_confirm_attendance()
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_full_leader() or public.leads_track('hr')
$$;

-- As in 0007, and the Events committee keeps seeing everyone who is coming to what it organises.
create or replace function public.event_roster(slug text)
returns table (member_id uuid, full_name text, email text, student_id text, track text,
               going boolean, attended boolean)
language sql stable security definer set search_path = public as $$
  select p.id, nullif(p.full_name, ''), p.email, p.student_id, p.track,
         r.member_id is not null,
         public.active_award(p.id, 'event_attended', slug) is not null
  from public.profiles p
  left join public.event_rsvps r on r.member_id = p.id and r.event_slug = slug
  where (r.member_id is not null or public.active_award(p.id, 'event_attended', slug) is not null)
    and (public.can_confirm_attendance() or public.leads_track('events')
         or public.leads_track(p.track))
  order by nullif(p.full_name, '') nulls last, p.email
$$;
