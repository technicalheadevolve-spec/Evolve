-- EVOLVE accounts: only people with a member profile see member data
--
-- Two gaps, both closed here:
--
--   * check_signup_email (0001) refused an account only when is_horus_email() said false. For an
--     account with no email at all (Supabase's Anonymous sign-ins, Phone sign-in, or a sign-in
--     provider that sends no email) it says null instead, and the account went through.
--   * leaderboard() (0009) and member_card() (0008), and the read rules for workshop tasks and
--     point rules, only asked whether someone is signed in. Such an account, or one whose email
--     isn't confirmed yet, has no profile (0004) but is still signed in, so it could read the
--     names, committees, points and events of members.
--
-- Now an account needs a @horus.edu.eg email to be created, and these read only for people who
-- have a profile, that is, a confirmed university email.
--
-- Run after 0001 to 0012. Safe to run more than once. If 0001, 0002, 0007, 0008 or 0009 is ever
-- run again, run this one after it.

-- ---------------------------------------------------------------------------------------------
-- Sign-up: no email is the same as the wrong email
-- ---------------------------------------------------------------------------------------------

create or replace function public.check_signup_email()
returns trigger language plpgsql as $$
begin
  if not coalesce(public.is_horus_email(new.email), false) then
    raise exception 'EVOLVE accounts need a @horus.edu.eg email' using errcode = 'check_violation';
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Does the signed-in person have a profile?
-- ---------------------------------------------------------------------------------------------

create or replace function public.has_profile()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid())
$$;
revoke all on function public.has_profile() from public, anon;
grant execute on function public.has_profile() to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Tables members read
-- ---------------------------------------------------------------------------------------------

drop policy if exists "read tasks for me" on public.tasks;
create policy "read tasks for me" on public.tasks
  for select to authenticated
  using (public.has_profile()
         and (track is null or track = public.my_track() or public.leads_track(track)));

drop policy if exists "signed-in read point rules" on public.point_rules;
create policy "signed-in read point rules" on public.point_rules
  for select to authenticated using (public.has_profile());

-- ---------------------------------------------------------------------------------------------
-- A member's page: the same as in 0008, for people with a profile only
-- ---------------------------------------------------------------------------------------------

create or replace function public.member_card(person uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id,
    'full_name', nullif(p.full_name, ''),
    'track', p.track,
    'role', p.role,
    'title', p.title,
    'committee_scope', p.committee_scope,
    'student', p.student_id is not null,
    'hidden', not p.public_profile or public.is_staff_account(p.id),
    'joined', p.created_at,
    'points', (select coalesce(sum(amount), 0) from public.points_ledger where member_id = p.id),
    'by_kind', (
      select coalesce(jsonb_object_agg(k.kind, k.total), '{}'::jsonb)
      from (select kind, sum(amount) as total from public.points_ledger
            where member_id = p.id group by kind having sum(amount) > 0) k
    ),
    'attended', (
      select coalesce(jsonb_agg(l.source_id order by l.created_at desc), '[]'::jsonb)
      from public.points_ledger l
      where l.member_id = p.id and l.kind = 'event_attended' and l.reverses is null
        and not exists (select 1 from public.points_ledger r where r.reverses = l.id)
    ),
    -- workshops where they started at least one task: the workshop only, not the tasks
    'workshops', (
      select coalesce(jsonb_agg(distinct t.event_slug), '[]'::jsonb)
      from public.submissions s join public.tasks t on t.id = s.task_id
      where s.member_id = p.id and s.status <> 'todo'
    )
  )
  from public.profiles p
  where p.id = person
    and public.has_profile()
    and (p.id = auth.uid() or public.is_full_leader()
         or (not public.is_staff_account(p.id)
             and (p.public_profile or public.leads_track(p.track))))
$$;
revoke all on function public.member_card(uuid) from public, anon;
grant execute on function public.member_card(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- The leaderboard: the same as in 0009, for people with a profile only
-- ---------------------------------------------------------------------------------------------

create or replace function public.leaderboard(period text, only_track text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  this_month timestamp := date_trunc('month', now() at time zone 'Africa/Cairo');
  since timestamptz;
  until timestamptz;
  result jsonb;
begin
  if not public.has_profile() then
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
