-- EVOLVE accounts: profiles, leader list, workshop tasks and member progress.
--
-- Run once in the Supabase SQL editor (or `supabase db push`). See docs/accounts.md.
--
-- Who gets which account:
--   * Only @horus.edu.eg emails can sign up (checked here, not only in the browser).
--   * Student emails (82 + 5 or 6 digits) are members, unless the email is on leader_allowlist
--     (the Board).
--   * Every other @horus.edu.eg email (staff-style, e.g. name@horus.edu.eg) is a leader:
--     Supervision and Executive Board Advisors.
--
-- Security: the website is public static files, so every rule lives here as Row Level Security.

-- ---------------------------------------------------------------------------------------------
-- Email rules (keep in sync with src/lib/accounts.ts)
-- ---------------------------------------------------------------------------------------------

create or replace function public.is_student_email(email text)
returns boolean language sql immutable as $$
  select lower(email) ~ '^82[0-9]{5,6}@horus\.edu\.eg$'
$$;

-- A student address, or a staff-style one with letters (name@horus.edu.eg). A mistyped student
-- number such as 821234@horus.edu.eg is refused rather than treated as staff.
create or replace function public.is_horus_email(email text)
returns boolean language sql immutable as $$
  select public.is_student_email(email)
    or (lower(email) ~ '^[a-z0-9._%+-]+@horus\.edu\.eg$'
        and split_part(lower(email), '@', 1) ~ '[a-z]')
$$;

-- ---------------------------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------------------------

create type public.account_role as enum ('leader', 'member');
create type public.leader_title as enum ('supervisor', 'advisor', 'board');
create type public.task_status as enum ('todo', 'in_progress', 'done');

-- Board members are students (82… emails), so they are listed here to become leaders.
create table public.leader_allowlist (
  email text primary key check (public.is_horus_email(email) and email = lower(email)),
  title public.leader_title not null default 'board',
  added_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default '' check (char_length(full_name) <= 120),
  student_id text,
  track text check (track is null or track ~ '^[a-z0-9-]+$'),
  role public.account_role not null default 'member',
  title public.leader_title,
  created_at timestamptz not null default now()
);

-- A task belongs to an event on the website, by its slug (content/events/<slug>.mdx).
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  event_slug text not null check (event_slug ~ '^[a-z0-9-]+$'),
  title text not null check (char_length(title) between 3 and 200),
  description text not null default '' check (char_length(description) <= 4000),
  due_on date,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index tasks_event_slug_idx on public.tasks (event_slug);

create table public.submissions (
  task_id uuid not null references public.tasks (id) on delete cascade,
  member_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  status public.task_status not null default 'todo',
  link text check (link is null or (link ~ '^https?://' and char_length(link) <= 500)),
  note text check (note is null or char_length(note) <= 2000),
  updated_at timestamptz not null default now(),
  primary key (task_id, member_id)
);
create index submissions_member_idx on public.submissions (member_id);

-- ---------------------------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------------------------

-- security definer so policies on profiles can call it without recursing into themselves.
create or replace function public.is_leader()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'leader')
$$;

-- ---------------------------------------------------------------------------------------------
-- Sign-up: block non-university emails, then create the profile with the right role
-- ---------------------------------------------------------------------------------------------

create or replace function public.check_signup_email()
returns trigger language plpgsql as $$
begin
  if not public.is_horus_email(new.email) then
    raise exception 'EVOLVE accounts need a @horus.edu.eg email' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger check_signup_email
  before insert on auth.users
  for each row execute function public.check_signup_email();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  listed public.leader_allowlist;
  addr text := lower(new.email);
begin
  select * into listed from public.leader_allowlist where email = addr;

  insert into public.profiles (id, email, full_name, student_id, track, role, title)
  values (
    new.id,
    addr,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120),
    case when public.is_student_email(addr) then split_part(addr, '@', 1) end,
    nullif(new.raw_user_meta_data ->> 'track', ''),
    case when listed.email is not null or not public.is_student_email(addr)
      then 'leader'::public.account_role else 'member'::public.account_role end,
    listed.title
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Adding or removing a Board email also updates an account that already exists.
create or replace function public.sync_allowlist()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    update public.profiles set role = 'member', title = null
      where email = old.email and public.is_student_email(email);
    update public.profiles set title = null
      where email = old.email and not public.is_student_email(email);
    return old;
  end if;
  update public.profiles set role = 'leader', title = new.title where email = new.email;
  return new;
end $$;

create trigger sync_allowlist
  after insert or update or delete on public.leader_allowlist
  for each row execute function public.sync_allowlist();

-- Members can edit their name and track, but not their role, title, email or student ID.
create or replace function public.guard_profile_update()
returns trigger language plpgsql as $$
begin
  if new.email is distinct from old.email or new.student_id is distinct from old.student_id then
    raise exception 'email and student ID cannot be changed' using errcode = 'insufficient_privilege';
  end if;
  -- auth.uid() is null in the SQL editor, where the project admin may set roles directly
  if (new.role is distinct from old.role or new.title is distinct from old.title)
     and auth.uid() is not null and not public.is_leader() then
    raise exception 'only leaders can change roles' using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;

create trigger guard_profile_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger submissions_touch
  before update on public.submissions
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.leader_allowlist enable row level security;
alter table public.tasks enable row level security;
alter table public.submissions enable row level security;

-- Signed-out visitors (the anon key) get nothing.
revoke all on public.profiles, public.leader_allowlist, public.tasks, public.submissions from anon;

-- Signed-in users reach the tables through the Data API; the policies below decide which rows.
-- Granted explicitly so it works even when "Grant API access to new tables automatically" is off.
grant select, insert, update, delete
  on public.profiles, public.leader_allowlist, public.tasks, public.submissions to authenticated;
grant execute on function public.is_leader(), public.is_horus_email(text), public.is_student_email(text)
  to authenticated;

-- profiles
create policy "read own profile" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "leaders read all profiles" on public.profiles
  for select to authenticated using (public.is_leader());
create policy "update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "leaders update profiles" on public.profiles
  for update to authenticated using (public.is_leader()) with check (public.is_leader());

-- leader_allowlist: leaders only
create policy "leaders manage allowlist" on public.leader_allowlist
  for all to authenticated using (public.is_leader()) with check (public.is_leader());

-- tasks: everyone signed in reads, leaders write
create policy "signed-in read tasks" on public.tasks
  for select to authenticated using (true);
create policy "leaders insert tasks" on public.tasks
  for insert to authenticated with check (public.is_leader());
create policy "leaders update tasks" on public.tasks
  for update to authenticated using (public.is_leader()) with check (public.is_leader());
create policy "leaders delete tasks" on public.tasks
  for delete to authenticated using (public.is_leader());

-- submissions: members own theirs, leaders read all
create policy "read own submissions" on public.submissions
  for select to authenticated using (member_id = auth.uid());
create policy "leaders read submissions" on public.submissions
  for select to authenticated using (public.is_leader());
create policy "insert own submission" on public.submissions
  for insert to authenticated with check (member_id = auth.uid());
create policy "update own submission" on public.submissions
  for update to authenticated using (member_id = auth.uid()) with check (member_id = auth.uid());
create policy "delete own submission" on public.submissions
  for delete to authenticated using (member_id = auth.uid());
