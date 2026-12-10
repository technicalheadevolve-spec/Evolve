-- EVOLVE accounts, part 2: committee heads see only their committee.
--
-- Run once in the Supabase SQL editor, after 0001_accounts.sql. Safe on a project that already
-- has accounts: existing leaders keep access to every committee.
--
-- A leader's committee_scope says which committee they lead:
--   * empty (null): every committee. Supervision, Executive Board Advisors, the Head of
--     Technology and the rest of the leadership. Staff-style emails are always this.
--   * a committee slug (e.g. 'game-dev'): a committee head. They see only the members of that
--     committee and their progress, and add or edit tasks only for that committee.
-- Only leaders with every committee manage the Board list and change roles.
--
-- A task's track says who it is for: empty means every member of the workshop, a slug means
-- only that committee's members.

-- ---------------------------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------------------------

alter table public.leader_allowlist
  add column committee_scope text check (committee_scope is null or committee_scope ~ '^[a-z0-9-]+$');
alter table public.profiles
  add column committee_scope text check (committee_scope is null or committee_scope ~ '^[a-z0-9-]+$');
alter table public.tasks
  add column track text check (track is null or track ~ '^[a-z0-9-]+$');

-- ---------------------------------------------------------------------------------------------
-- Helpers (security definer so policies can read profiles without recursing)
-- ---------------------------------------------------------------------------------------------

-- A leader for every committee.
create or replace function public.is_full_leader()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'leader' and committee_scope is null
  )
$$;

-- May the signed-in leader see and manage this committee?
create or replace function public.leads_track(t text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'leader'
      and (committee_scope is null or committee_scope = t)
  )
$$;

-- The signed-in person's own committee.
create or replace function public.my_track()
returns text language sql stable security definer set search_path = public as $$
  select track from public.profiles where id = auth.uid()
$$;

-- A member's committee, for the submissions policy.
create or replace function public.member_track(member uuid)
returns text language sql stable security definer set search_path = public as $$
  select track from public.profiles where id = member
$$;

grant execute on function public.is_full_leader(), public.leads_track(text), public.my_track(),
  public.member_track(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Triggers: carry the committee from the Board list to the account
-- ---------------------------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  listed public.leader_allowlist;
  addr text := lower(new.email);
begin
  select * into listed from public.leader_allowlist where email = addr;

  insert into public.profiles (id, email, full_name, student_id, track, role, title, committee_scope)
  values (
    new.id,
    addr,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120),
    case when public.is_student_email(addr) then split_part(addr, '@', 1) end,
    nullif(new.raw_user_meta_data ->> 'track', ''),
    case when listed.email is not null or not public.is_student_email(addr)
      then 'leader'::public.account_role else 'member'::public.account_role end,
    listed.title,
    -- staff-style emails always see every committee
    case when public.is_student_email(addr) then listed.committee_scope end
  );
  return new;
end $$;

create or replace function public.sync_allowlist()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    update public.profiles set role = 'member', title = null, committee_scope = null
      where email = old.email and public.is_student_email(email);
    update public.profiles set title = null, committee_scope = null
      where email = old.email and not public.is_student_email(email);
    return old;
  end if;
  update public.profiles
    set role = 'leader', title = new.title,
        committee_scope = case when public.is_student_email(email) then new.committee_scope end
    where email = new.email;
  return new;
end $$;

-- Members edit their name and track. Role, title and committee scope are for leaders with every
-- committee (or the project admin in the SQL editor, where auth.uid() is null).
create or replace function public.guard_profile_update()
returns trigger language plpgsql as $$
begin
  if new.email is distinct from old.email or new.student_id is distinct from old.student_id then
    raise exception 'email and student ID cannot be changed' using errcode = 'insufficient_privilege';
  end if;
  if (new.role is distinct from old.role or new.title is distinct from old.title
      or new.committee_scope is distinct from old.committee_scope)
     and auth.uid() is not null and not public.is_full_leader() then
    raise exception 'only leaders of every committee can change roles' using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Policies
-- ---------------------------------------------------------------------------------------------

-- profiles: a committee head reads only their committee's members
drop policy "leaders read all profiles" on public.profiles;
create policy "leaders read profiles of their committees" on public.profiles
  for select to authenticated using (public.is_full_leader() or public.leads_track(track));
drop policy "leaders update profiles" on public.profiles;
create policy "full leaders update profiles" on public.profiles
  for update to authenticated using (public.is_full_leader()) with check (public.is_full_leader());

-- leader_allowlist: leaders of every committee only
drop policy "leaders manage allowlist" on public.leader_allowlist;
create policy "full leaders manage allowlist" on public.leader_allowlist
  for all to authenticated using (public.is_full_leader()) with check (public.is_full_leader());

-- tasks: members read tasks for everyone and for their committee; leaders read and manage the
-- tasks of the committees they lead (workshop-wide tasks are for leaders of every committee)
drop policy "signed-in read tasks" on public.tasks;
create policy "read tasks for me" on public.tasks
  for select to authenticated
  using (track is null or track = public.my_track() or public.leads_track(track));
drop policy "leaders insert tasks" on public.tasks;
drop policy "leaders update tasks" on public.tasks;
drop policy "leaders delete tasks" on public.tasks;
create policy "leaders insert tasks" on public.tasks
  for insert to authenticated
  with check (public.is_full_leader() or (track is not null and public.leads_track(track)));
create policy "leaders update tasks" on public.tasks
  for update to authenticated
  using (public.is_full_leader() or (track is not null and public.leads_track(track)))
  with check (public.is_full_leader() or (track is not null and public.leads_track(track)));
create policy "leaders delete tasks" on public.tasks
  for delete to authenticated
  using (public.is_full_leader() or (track is not null and public.leads_track(track)));

-- submissions: a committee head reads the progress of their committee's members
drop policy "leaders read submissions" on public.submissions;
create policy "leaders read submissions of their committees" on public.submissions
  for select to authenticated
  using (public.is_full_leader() or public.leads_track(public.member_track(member_id)));
