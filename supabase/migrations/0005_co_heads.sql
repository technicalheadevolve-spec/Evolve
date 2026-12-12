-- EVOLVE accounts: committee co-heads, and a log of role changes
--
-- A co-head is a leader of one committee with the title 'co_head'. They can do what the head of
-- that committee can: see its members and progress, manage its tasks and decide requests to join
-- it. Only leaders of every committee assign or remove heads and co-heads (already the rule in
-- 0002: they alone manage leader_allowlist and change roles).
--
-- Every change to who leads what is written to role_changes by a trigger, so the log can't be
-- skipped, edited or cleared from the website.
--
-- Run after 0001 to 0004. Safe to run more than once.

alter type public.leader_title add value if not exists 'co_head';

-- The new value can't be used as an enum literal in the transaction that adds it, so everything
-- below compares the title as text.

-- A co-head always belongs to one committee. Staff emails see every committee, so they can't be
-- co-heads.
alter table public.leader_allowlist drop constraint if exists co_head_needs_committee;
alter table public.leader_allowlist add constraint co_head_needs_committee
  check (title::text <> 'co_head'
         or (committee_scope is not null and public.is_student_email(email)));

-- ---------------------------------------------------------------------------------------------
-- Who leads each committee
-- ---------------------------------------------------------------------------------------------

-- Heads first, then co-heads, including people on the Board list who haven't signed up yet
-- (full_name is null). Leaders of every committee get them all; a head or co-head gets their own
-- committee; members get nothing.
create or replace function public.committee_leaders()
returns table (committee text, email text, full_name text, title text)
language sql stable security definer set search_path = public as $$
  select a.committee_scope, a.email, nullif(p.full_name, ''), a.title::text
  from public.leader_allowlist a
  left join public.profiles p on p.email = a.email
  where a.committee_scope is not null
    and public.is_student_email(a.email)
    and public.leads_track(a.committee_scope)
  order by a.committee_scope, (a.title::text = 'co_head'), a.added_at
$$;

revoke all on function public.committee_leaders() from public, anon;
grant execute on function public.committee_leaders() to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Log of role changes
-- ---------------------------------------------------------------------------------------------

create table if not exists public.role_changes (
  id bigint generated always as identity primary key,
  email text not null,
  full_name text,
  action text not null check (action in ('added', 'changed', 'removed')),
  old_title text,
  new_title text,
  old_committee text,
  new_committee text,
  -- who did it; empty when it was done in the Supabase SQL editor
  changed_by uuid references public.profiles (id) on delete set null,
  changed_by_name text,
  changed_at timestamptz not null default now()
);

create index if not exists role_changes_changed_at on public.role_changes (changed_at desc);

create or replace function public.log_role_change(
  person text, what text, old_t text, new_t text, old_c text, new_c text
)
returns void language sql security definer set search_path = public as $$
  insert into public.role_changes
    (email, full_name, action, old_title, new_title, old_committee, new_committee,
     changed_by, changed_by_name)
  values (
    person,
    (select nullif(full_name, '') from public.profiles where email = person),
    what, old_t, new_t, old_c, new_c,
    (select id from public.profiles where id = auth.uid()),
    (select coalesce(nullif(full_name, ''), email) from public.profiles where id = auth.uid())
  )
$$;
-- only the triggers below may write to the log
revoke all on function public.log_role_change(text, text, text, text, text, text)
  from public, anon, authenticated;

create or replace function public.log_allowlist_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.log_role_change(
      new.email, 'added', null, new.title::text, null, new.committee_scope);
  elsif tg_op = 'DELETE' then
    perform public.log_role_change(
      old.email, 'removed', old.title::text, null, old.committee_scope, null);
  elsif new.title is distinct from old.title
        or new.committee_scope is distinct from old.committee_scope then
    perform public.log_role_change(
      new.email, 'changed', old.title::text, new.title::text,
      old.committee_scope, new.committee_scope);
  end if;
  return null;
end $$;

drop trigger if exists log_allowlist_change on public.leader_allowlist;
create trigger log_allowlist_change
  after insert or update or delete on public.leader_allowlist
  for each row execute function public.log_allowlist_change();

-- A role changed directly on an account (Dashboard -> Leaders -> Current leaders). Changes that
-- come from the Board list arrive through a trigger (depth > 1) and are logged above.
create or replace function public.log_profile_role_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.log_role_change(
    new.email, 'changed', old.title::text, new.title::text,
    old.committee_scope, new.committee_scope);
  return null;
end $$;

drop trigger if exists log_profile_role_change on public.profiles;
create trigger log_profile_role_change
  after update on public.profiles
  for each row
  when (pg_trigger_depth() = 0
        and (new.role is distinct from old.role
             or new.title is distinct from old.title
             or new.committee_scope is distinct from old.committee_scope))
  execute function public.log_profile_role_change();

alter table public.role_changes enable row level security;
revoke all on public.role_changes from anon, authenticated;
grant select on public.role_changes to authenticated;

drop policy if exists "full leaders read role changes" on public.role_changes;
create policy "full leaders read role changes" on public.role_changes
  for select to authenticated using (public.is_full_leader());
