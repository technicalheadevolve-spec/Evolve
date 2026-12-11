-- EVOLVE accounts: create the profile only once the email is confirmed
--
-- Until now the profile was created as soon as someone pressed "Create account", before they
-- entered the emailed code. So an account made with an email the person doesn't own (a
-- classmate's student number, a made-up staff address) showed up in the dashboard lists and
-- held a committee choice, even though it could never sign in.
--
-- Now the profile is created when the email is confirmed (the code is entered or the old link
-- opened). Accounts that were never confirmed are removed from the lists.
--
-- Run after 0001, 0002 and 0003. Safe to run more than once.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  listed public.leader_allowlist;
  addr text := lower(new.email);
begin
  -- not confirmed yet: no profile until the person proves they own the email
  if new.email_confirmed_at is null then
    return new;
  end if;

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
  )
  on conflict (id) do nothing;
  return new;
end $$;

-- Accounts created already confirmed (for example by hand in the Supabase dashboard)
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- The usual case: the person enters the emailed code
drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row
  when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.handle_new_user();

-- Remove the profiles of accounts that were never confirmed (their tasks progress and
-- requests go with them). If the real owner confirms later, a fresh profile is created.
delete from public.profiles p
using auth.users u
where u.id = p.id and u.email_confirmed_at is null;
