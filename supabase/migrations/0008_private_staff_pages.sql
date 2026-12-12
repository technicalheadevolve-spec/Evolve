-- EVOLVE accounts: pages of supervisors and advisors are private
--
-- A member's page (0007) opens for anyone signed in unless its owner hid it. The pages of the
-- doctors and teaching assistants who supervise or advise EVOLVE never do: only they and the
-- leaders of every committee can open them. For everyone else the page doesn't exist.
--
-- Run after 0007. Safe to run more than once. If 0007 is ever run again, run this one after it.

-- A staff email (not a student one), or the Supervision or Executive Board Advisor role.
create or replace function public.is_staff_account(person uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = person
      and (student_id is null or coalesce(title::text in ('supervisor', 'advisor'), false))
  )
$$;
revoke all on function public.is_staff_account(uuid) from public, anon, authenticated;

-- The same as in 0007, except for who can open a staff page.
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
    and auth.uid() is not null
    and (p.id = auth.uid() or public.is_full_leader()
         or (not public.is_staff_account(p.id)
             and (p.public_profile or public.leads_track(p.track))))
$$;
revoke all on function public.member_card(uuid) from public, anon;
grant execute on function public.member_card(uuid) to authenticated;
