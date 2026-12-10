-- EVOLVE accounts, part 3: Head of Technology, the new committee list, and committee change
-- requests.
--
-- Run once in the Supabase SQL editor, after 0002_committee_scope.sql.
--
--   * New leader title head_of_tech (Head of Technology). Like every leader without a
--     committee, they see all committees; the technical committee heads work under them.
--   * Content Creation joined Media as "Media & Content" (slug media): accounts, tasks and
--     Board entries on 'content' move to 'media'.
--   * A member chooses a committee once (at sign-up or later). After that they cannot change it
--     themselves: they send a request, and the head of the committee they want to join, or a
--     leader of every committee, approves or rejects it.

alter type public.leader_title add value if not exists 'head_of_tech' before 'board';

-- ---------------------------------------------------------------------------------------------
-- Media and Content Creation are one committee now
-- ---------------------------------------------------------------------------------------------

update public.profiles set track = 'media' where track = 'content';
update public.profiles set committee_scope = 'media' where committee_scope = 'content';
update public.leader_allowlist set committee_scope = 'media' where committee_scope = 'content';
update public.tasks set track = 'media' where track = 'content';

-- ---------------------------------------------------------------------------------------------
-- Committee change requests
-- ---------------------------------------------------------------------------------------------

create type public.request_status as enum ('pending', 'approved', 'rejected');

create table public.track_requests (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  -- copied from the profile, so the head of the committee asked for (who cannot read profiles
  -- outside their committee) knows who is asking
  member_name text,
  member_email text,
  student_id text,
  from_track text,
  to_track text not null check (to_track ~ '^[a-z0-9-]+$'),
  reason text check (reason is null or char_length(reason) <= 500),
  status public.request_status not null default 'pending',
  decided_by uuid references public.profiles (id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (from_track is distinct from to_track)
);
-- one open request per member at a time
create unique index track_requests_one_pending on public.track_requests (member_id)
  where status = 'pending';

-- A request always starts as pending, from the member's current committee.
create or replace function public.prepare_track_request()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.member_id := auth.uid();
  select full_name, email, student_id, track
    into new.member_name, new.member_email, new.student_id, new.from_track
    from public.profiles where id = auth.uid();
  new.status := 'pending';
  new.decided_by := null;
  new.decided_at := null;
  new.created_at := now();
  if new.from_track is not distinct from new.to_track then
    raise exception 'you are already in this committee' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger prepare_track_request
  before insert on public.track_requests
  for each row execute function public.prepare_track_request();

-- Approve or reject a request: the head of the committee asked for, or a leader of every
-- committee. Approving moves the member.
create or replace function public.decide_track_request(request uuid, approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  r public.track_requests;
begin
  select * into r from public.track_requests where id = request for update;
  if r.id is null or r.status <> 'pending' then
    raise exception 'this request is no longer open' using errcode = 'check_violation';
  end if;
  if not (public.is_full_leader() or public.leads_track(r.to_track)) then
    raise exception 'only the head of that committee can decide' using errcode = 'insufficient_privilege';
  end if;

  update public.track_requests
    set status = case when approve then 'approved'::public.request_status
                      else 'rejected'::public.request_status end,
        decided_by = auth.uid(), decided_at = now()
    where id = request;
  if approve then
    update public.profiles set track = r.to_track where id = r.member_id;
  end if;
end $$;

revoke all on function public.decide_track_request(uuid, boolean) from public, anon;
grant execute on function public.decide_track_request(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Members choose a committee once; after that only an approved request (or a leader of every
-- committee, or the project admin in the SQL editor) changes it.
-- ---------------------------------------------------------------------------------------------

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
  -- current_user is 'authenticated' for a change sent from the website, and the function owner
  -- inside decide_track_request
  if new.track is distinct from old.track and old.track is not null
     and current_user = 'authenticated' and not public.is_full_leader() then
    raise exception 'send a request to change your committee' using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------------------------

alter table public.track_requests enable row level security;
revoke all on public.track_requests from anon;
grant select, insert, delete on public.track_requests to authenticated;

create policy "read own requests" on public.track_requests
  for select to authenticated using (member_id = auth.uid());
-- heads see requests to join their committee and to leave it
create policy "leaders read requests of their committees" on public.track_requests
  for select to authenticated
  using (public.is_full_leader() or public.leads_track(to_track) or public.leads_track(from_track));
create policy "members send requests" on public.track_requests
  for insert to authenticated with check (member_id = auth.uid());
create policy "members cancel open requests" on public.track_requests
  for delete to authenticated using (member_id = auth.uid() and status = 'pending');
