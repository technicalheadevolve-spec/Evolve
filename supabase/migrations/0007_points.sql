-- EVOLVE accounts: points
--
-- Every award is a row in points_ledger: who, how many, why, who gave it and when. Rows are never
-- edited or deleted. A mistake is corrected by a second row that takes the points back and points
-- at the first one, so a member's total is always the sum of their rows.
--
-- Where points come from for now:
--   * event_attended  a leader of every committee, or the head or a co-head of the Events
--                     committee, confirms that the person came. Pressing "I'm going" gives nothing.
--   * task_approved   the head of the member's committee (or a leader of every committee)
--                     approves a workshop task the member marked as done
--   * competition     given by a leader of every committee, within the range in point_rules
--   * other           the same, for anything else, always with a reason
--
-- Only student accounts collect points, the same thing is never rewarded twice, and nobody can
-- give points to themselves. The website can't write to the ledger: only the functions below can.
--
-- Run after 0001 to 0006. Safe to run more than once.

-- ---------------------------------------------------------------------------------------------
-- What each thing is worth. Leaders of every committee change it from the dashboard; points
-- already given keep their value.
-- ---------------------------------------------------------------------------------------------

create table if not exists public.point_rules (
  kind text primary key
    check (kind in ('event_attended', 'task_approved', 'competition', 'other')),
  points integer not null check (points between 1 and 500),
  -- for kinds where the leader chooses the amount: anything from points to max_points
  max_points integer check (max_points between points and 500),
  updated_at timestamptz not null default now()
);

insert into public.point_rules (kind, points, max_points) values
  ('event_attended', 15, null),
  ('task_approved', 10, null),
  ('competition', 50, 100),
  ('other', 1, 100)
on conflict (kind) do nothing;

drop trigger if exists point_rules_touch on public.point_rules;
create trigger point_rules_touch
  before update on public.point_rules
  for each row execute function public.touch_updated_at();

alter table public.point_rules enable row level security;
revoke all on public.point_rules from anon, authenticated;
grant select on public.point_rules to authenticated;
grant update (points, max_points) on public.point_rules to authenticated;

drop policy if exists "signed-in read point rules" on public.point_rules;
create policy "signed-in read point rules" on public.point_rules
  for select to authenticated using (true);
drop policy if exists "full leaders change point rules" on public.point_rules;
create policy "full leaders change point rules" on public.point_rules
  for update to authenticated using (public.is_full_leader()) with check (public.is_full_leader());

-- ---------------------------------------------------------------------------------------------
-- The ledger
-- ---------------------------------------------------------------------------------------------

create table if not exists public.points_ledger (
  id bigint generated always as identity primary key,
  member_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null check (amount <> 0),
  kind text not null
    check (kind in ('event_attended', 'task_approved', 'competition', 'other')),
  -- the event's slug or the task's id; empty for competition and other
  source_id text,
  -- the task's title, or the reason the leader wrote
  reason text check (reason is null or char_length(reason) <= 300),
  -- set on a correction: the award it takes back, which can happen once
  reverses bigint unique references public.points_ledger (id) on delete cascade,
  -- not a foreign key: deleting a leader's account must not change the ledger
  created_by uuid,
  created_by_name text,
  created_at timestamptz not null default now(),
  check ((reverses is null) = (amount > 0))
);
create index if not exists points_ledger_member_idx on public.points_ledger (member_id, created_at desc);
create index if not exists points_ledger_source_idx on public.points_ledger (kind, source_id);

-- Rows can't be changed by anyone, the project admin included. They go only with the account.
create or replace function public.protect_points_ledger()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' and not exists (select 1 from public.profiles where id = old.member_id) then
    return old;
  end if;
  raise exception 'the points ledger cannot be changed: add a correction instead'
    using errcode = 'insufficient_privilege';
end $$;

drop trigger if exists protect_points_ledger on public.points_ledger;
create trigger protect_points_ledger
  before update or delete on public.points_ledger
  for each row execute function public.protect_points_ledger();

alter table public.points_ledger enable row level security;
revoke all on public.points_ledger from anon, authenticated;
grant select on public.points_ledger to authenticated;

drop policy if exists "read own points" on public.points_ledger;
create policy "read own points" on public.points_ledger
  for select to authenticated using (member_id = auth.uid());
drop policy if exists "leaders read points of their committees" on public.points_ledger;
create policy "leaders read points of their committees" on public.points_ledger
  for select to authenticated
  using (public.is_full_leader() or public.leads_track(public.member_track(member_id)));

-- Totals, for the rows the person asking may read.
create or replace view public.member_points with (security_invoker = true) as
  select member_id, sum(amount)::integer as total from public.points_ledger group by member_id;
revoke all on public.member_points from anon, authenticated;
grant select on public.member_points to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Writing to the ledger: for the functions below only
-- ---------------------------------------------------------------------------------------------

-- The award for this event or task that hasn't been taken back, if there is one.
create or replace function public.active_award(person uuid, what text, source text)
returns bigint language sql stable security definer set search_path = public as $$
  select l.id from public.points_ledger l
  where l.member_id = person and l.kind = what and l.source_id = source and l.reverses is null
    and not exists (select 1 from public.points_ledger r where r.reverses = l.id)
  limit 1
$$;

create or replace function public.write_points(
  person uuid, what text, how_many integer, source text, why text, correction_of bigint
)
returns void language plpgsql security definer set search_path = public as $$
begin
  -- one change at a time per person, so two leaders can't reward the same thing twice
  perform pg_advisory_xact_lock(hashtextextended(person::text, 0));
  if person = auth.uid() then
    raise exception 'own_points' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.profiles where id = person and student_id is not null) then
    raise exception 'member_not_found' using errcode = 'no_data_found';
  end if;
  if correction_of is null and source is not null
     and public.active_award(person, what, source) is not null then
    raise exception 'already_awarded' using errcode = 'unique_violation';
  end if;
  insert into public.points_ledger
    (member_id, kind, amount, source_id, reason, reverses, created_by, created_by_name)
  values (person, what, how_many, source, why, correction_of, auth.uid(),
    (select coalesce(nullif(full_name, ''), email) from public.profiles where id = auth.uid()));
end $$;

revoke all on function public.active_award(uuid, text, text) from public, anon, authenticated;
revoke all on function public.write_points(uuid, text, integer, text, text, bigint)
  from public, anon, authenticated;

-- Takes an award back with a new row of the opposite amount.
create or replace function public.take_back(award bigint, why text)
returns void language plpgsql security definer set search_path = public as $$
declare
  a public.points_ledger;
begin
  select * into a from public.points_ledger where id = award;
  if a.id is null or a.reverses is not null
     or exists (select 1 from public.points_ledger where reverses = award) then
    raise exception 'already_reversed' using errcode = 'check_violation';
  end if;
  perform public.write_points(a.member_id, a.kind, -a.amount, a.source_id, why, a.id);
end $$;
revoke all on function public.take_back(bigint, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Attendance
-- ---------------------------------------------------------------------------------------------

create or replace function public.can_confirm_attendance()
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_full_leader() or public.leads_track('events')
$$;

create or replace function public.set_attendance(slug text, person uuid, attended boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  award bigint;
begin
  if not public.can_confirm_attendance() then
    raise exception 'not_allowed' using errcode = 'insufficient_privilege';
  end if;
  if slug is null or slug !~ '^[a-z0-9-]{1,120}$' then
    raise exception 'bad event' using errcode = 'check_violation';
  end if;
  if attended then
    perform public.write_points(person, 'event_attended',
      (select points from public.point_rules where kind = 'event_attended'), slug, null, null);
  else
    award := public.active_award(person, 'event_attended', slug);
    if award is not null then
      perform public.take_back(award, null);
    end if;
  end if;
end $$;

-- For someone who came without pressing "I'm going": by student ID or university email.
-- Returns their name.
create or replace function public.add_attendee(slug text, student text)
returns text language plpgsql security definer set search_path = public as $$
declare
  p public.profiles;
begin
  if not public.can_confirm_attendance() then
    raise exception 'not_allowed' using errcode = 'insufficient_privilege';
  end if;
  select * into p from public.profiles
    where student_id = split_part(lower(trim(student)), '@', 1);
  if p.id is null then
    raise exception 'member_not_found' using errcode = 'no_data_found';
  end if;
  perform public.set_attendance(slug, p.id, true);
  return coalesce(nullif(p.full_name, ''), p.email);
end $$;

-- Everyone who said they're going or who came. Leaders see the same people as in
-- event_attendees (0006).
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
    and (public.can_confirm_attendance() or public.leads_track(p.track))
  order by nullif(p.full_name, '') nulls last, p.email
$$;

-- ---------------------------------------------------------------------------------------------
-- Workshop tasks
-- ---------------------------------------------------------------------------------------------

create or replace function public.review_task(task uuid, person uuid, approved boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  award bigint;
begin
  if not (public.is_full_leader() or public.leads_track(public.member_track(person))) then
    raise exception 'not_allowed' using errcode = 'insufficient_privilege';
  end if;
  if approved then
    if not exists (select 1 from public.submissions s
                   where s.task_id = task and s.member_id = person and s.status = 'done') then
      raise exception 'not_done' using errcode = 'check_violation';
    end if;
    perform public.write_points(person, 'task_approved',
      (select points from public.point_rules where kind = 'task_approved'), task::text,
      (select title from public.tasks where id = task), null);
  else
    award := public.active_award(person, 'task_approved', task::text);
    if award is not null then
      perform public.take_back(award, null);
    end if;
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Awards and corrections by hand: leaders of every committee
-- ---------------------------------------------------------------------------------------------

create or replace function public.award_points(person uuid, what text, how_many integer, why text)
returns void language plpgsql security definer set search_path = public as $$
declare
  r public.point_rules;
begin
  if not public.is_full_leader() then
    raise exception 'not_allowed' using errcode = 'insufficient_privilege';
  end if;
  select * into r from public.point_rules where kind = what and max_points is not null;
  if r.kind is null or how_many is null or how_many not between r.points and r.max_points then
    raise exception 'bad_amount' using errcode = 'check_violation';
  end if;
  if char_length(trim(coalesce(why, ''))) < 3 then
    raise exception 'reason_needed' using errcode = 'check_violation';
  end if;
  perform public.write_points(person, what, how_many, null, trim(why), null);
end $$;

create or replace function public.reverse_points(award bigint, why text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_full_leader() then
    raise exception 'not_allowed' using errcode = 'insufficient_privilege';
  end if;
  if char_length(trim(coalesce(why, ''))) < 3 then
    raise exception 'reason_needed' using errcode = 'check_violation';
  end if;
  perform public.take_back(award, trim(why));
end $$;

revoke all on function public.can_confirm_attendance(), public.set_attendance(text, uuid, boolean),
  public.add_attendee(text, text), public.event_roster(text),
  public.review_task(uuid, uuid, boolean), public.award_points(uuid, text, integer, text),
  public.reverse_points(bigint, text) from public, anon;
grant execute on function public.can_confirm_attendance(),
  public.set_attendance(text, uuid, boolean), public.add_attendee(text, text),
  public.event_roster(text), public.review_task(uuid, uuid, boolean),
  public.award_points(uuid, text, integer, text), public.reverse_points(bigint, text)
  to authenticated;

-- ---------------------------------------------------------------------------------------------
-- A member's page: what other signed-in people see when they open someone's name
-- ---------------------------------------------------------------------------------------------

-- Anyone can hide their page. Then only they and the leaders of their committee can open it.
alter table public.profiles add column if not exists public_profile boolean not null default true;

-- Name, role, committee, points, and the events and workshops they took part in. Never their
-- email, student ID, tasks, links or notes. Null when there is no such person or it is hidden.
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
    'hidden', not p.public_profile,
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
    and auth.uid() is not null
    and (p.public_profile or p.id = auth.uid() or public.is_full_leader()
         or public.leads_track(p.track))
$$;
revoke all on function public.member_card(uuid) from public, anon;
grant execute on function public.member_card(uuid) to authenticated;

-- The committee heads list from 0005 with each person's account id, so their name can open their
-- page. A separate function because 0005 has to stay safe to run again.
create or replace function public.committee_team()
returns table (committee text, email text, full_name text, title text, member_id uuid)
language sql stable security definer set search_path = public as $$
  select l.committee, l.email, l.full_name, l.title, p.id
  from public.committee_leaders() with ordinality as l (committee, email, full_name, title, n)
  left join public.profiles p on p.email = l.email
  order by l.n
$$;
revoke all on function public.committee_team() from public, anon;
grant execute on function public.committee_team() to authenticated;
