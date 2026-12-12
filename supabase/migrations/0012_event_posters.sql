-- EVOLVE accounts: a poster for events added from the dashboard
--
-- The pictures live in Supabase Storage, in the public bucket "event-posters". The browser makes
-- them small JPEGs before sending them; events.poster holds the file's name.
--
--   * Everyone can see a poster.
--   * Any leader (heads and co-heads included) can add a picture. Putting it on an event still
--     follows the rules of the events table (0011).
--   * Any leader can remove a picture that no event uses. One that is in use can't be removed.
--
-- Run after 0001 to 0011, and before the website that uses it goes live. Safe to run more than once.

-- The name carries the size, so the page can keep room for the picture: <uuid>-<width>x<height>.jpg
alter table public.events add column if not exists poster text;
alter table public.events drop constraint if exists events_poster;
alter table public.events add constraint events_poster
  check (poster ~ '^[0-9a-f-]{36}-[1-9][0-9]{0,3}x[1-9][0-9]{0,3}\.jpg$');

grant select (poster), insert (poster), update (poster) on public.events to authenticated;
grant select (poster) on public.events to anon;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-posters', 'event-posters', true, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.poster_in_use(file text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.events where poster = file)
$$;
revoke all on function public.poster_in_use(text) from public, anon;
grant execute on function public.poster_in_use(text) to authenticated;

drop policy if exists "leaders add posters" on storage.objects;
create policy "leaders add posters" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'event-posters'
    and public.is_leader()
    and name ~ '^[0-9a-f-]{36}-[1-9][0-9]{0,3}x[1-9][0-9]{0,3}\.jpg$'
  );

-- Storage looks a file up before removing it. Visitors don't need this: the bucket is public.
drop policy if exists "leaders list posters" on storage.objects;
create policy "leaders list posters" on storage.objects
  for select to authenticated
  using (bucket_id = 'event-posters' and public.is_leader());

drop policy if exists "leaders remove unused posters" on storage.objects;
create policy "leaders remove unused posters" on storage.objects
  for delete to authenticated
  using (bucket_id = 'event-posters' and public.is_leader() and not public.poster_in_use(name));
