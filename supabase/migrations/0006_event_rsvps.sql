-- EVOLVE accounts: event RSVPs ("I'm going")
--
-- A signed-in person says they are coming to an event on the website. Everyone, visitors
-- included, can see how many are coming, but not who. The names are for:
--   * leaders of every committee, and the head and co-heads of the Events committee: everyone
--   * other committee heads and co-heads: the people from their own committee
--
-- Run after 0001 to 0005. Safe to run more than once.

-- An event is known by its slug (content/events/<slug>.mdx), like tasks are.
create table if not exists public.event_rsvps (
  event_slug text not null check (event_slug ~ '^[a-z0-9-]{1,120}$'),
  member_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (event_slug, member_id)
);
create index if not exists event_rsvps_member_idx on public.event_rsvps (member_id);

alter table public.event_rsvps enable row level security;
revoke all on public.event_rsvps from anon, authenticated;
-- no update: an RSVP is either there or not
grant select, insert, delete on public.event_rsvps to authenticated;

drop policy if exists "read own rsvps" on public.event_rsvps;
create policy "read own rsvps" on public.event_rsvps
  for select to authenticated using (member_id = auth.uid());
drop policy if exists "rsvp for yourself" on public.event_rsvps;
create policy "rsvp for yourself" on public.event_rsvps
  for insert to authenticated with check (member_id = auth.uid());
drop policy if exists "cancel own rsvp" on public.event_rsvps;
create policy "cancel own rsvp" on public.event_rsvps
  for delete to authenticated using (member_id = auth.uid());

-- How many are coming. A number only, so it is open to visitors.
create or replace function public.event_rsvp_count(slug text)
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::integer from public.event_rsvps where event_slug = slug
$$;
revoke all on function public.event_rsvp_count(text) from public;
grant execute on function public.event_rsvp_count(text) to anon, authenticated;

-- Who is coming, for the leaders listed at the top. Members get no rows.
create or replace function public.event_attendees(slug text)
returns table (full_name text, email text, student_id text, track text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select nullif(p.full_name, ''), p.email, p.student_id, p.track, r.created_at
  from public.event_rsvps r
  join public.profiles p on p.id = r.member_id
  where r.event_slug = slug
    and (public.is_full_leader() or public.leads_track('events') or public.leads_track(p.track))
  order by r.created_at
$$;
revoke all on function public.event_attendees(text) from public, anon;
grant execute on function public.event_attendees(text) to authenticated;
