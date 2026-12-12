-- EVOLVE accounts: the leaderboard
--
-- Students ranked by their points: all time, this month or last month, for everyone or inside one
-- committee. For signed-in people only. Supervisors and advisors never appear, and anyone can take
-- their own name off it.
--
-- A month counts the awards given in it, by the calendar in Egypt. An award that was cancelled
-- later doesn't count anywhere, so cancelling an old mistake never eats into a new month.
--
-- Run after 0008. Safe to run more than once.

alter table public.profiles add column if not exists on_leaderboard boolean not null default true;

-- period: 'all', 'month' or 'last_month'. only_track: a committee's slug, or null for everyone.
-- Returns the first 50 people, how many there are, and the caller's own place, which they get even
-- when they took their name off or are further down. Names only: no emails or student IDs.
create or replace function public.leaderboard(period text, only_track text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  this_month timestamp := date_trunc('month', now() at time zone 'Africa/Cairo');
  since timestamptz;
  until timestamptz;
  result jsonb;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = 'insufficient_privilege';
  end if;
  if period = 'month' then
    since := this_month at time zone 'Africa/Cairo';
  elsif period = 'last_month' then
    since := (this_month - interval '1 month') at time zone 'Africa/Cairo';
    until := this_month at time zone 'Africa/Cairo';
  elsif period is distinct from 'all' then
    raise exception 'bad period' using errcode = 'check_violation';
  end if;

  with scores as (
    select l.member_id, sum(l.amount)::integer as points, max(l.created_at) as reached
    from public.points_ledger l
    where l.reverses is null
      and not exists (select 1 from public.points_ledger r where r.reverses = l.id)
      and (since is null or l.created_at >= since)
      and (until is null or l.created_at < until)
    group by l.member_id
  ), people as (
    select p.id, nullif(p.full_name, '') as full_name, p.track, p.on_leaderboard,
           p.public_profile, s.points, s.reached
    from scores s
    join public.profiles p on p.id = s.member_id
    where not public.is_staff_account(p.id)
      and (only_track is null or p.track = only_track)
  ), ranked as (
    select *, rank() over (order by points desc) as place,
           -- people with the same points share a place; whoever got there first is listed first
           row_number() over (order by points desc, reached, id) as line
    from people where on_leaderboard
  )
  select jsonb_build_object(
    'total', (select count(*) from ranked),
    'people', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'full_name', full_name, 'track', track, 'points', points, 'place', place,
        -- whether their name can open their page for other members
        'page', public_profile or id = auth.uid()
      ) order by line), '[]'::jsonb)
      from ranked where line <= 50
    ),
    'me', (
      select jsonb_build_object(
        'points', me.points,
        'listed', me.on_leaderboard,
        'place', 1 + (select count(*) from ranked r where r.points > me.points and r.id <> me.id),
        -- how many points behind the next place up; null at the top
        'behind', (select min(r.points) - me.points from ranked r where r.points > me.points)
      )
      from people me where me.id = auth.uid()
    )
  ) into result;
  return result;
end $$;

revoke all on function public.leaderboard(text, text) from public, anon;
grant execute on function public.leaderboard(text, text) to authenticated;
