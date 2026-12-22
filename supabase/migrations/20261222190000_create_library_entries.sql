begin;

create table public.library_entries (
  user_id uuid not null references auth.users (id) on delete cascade,
  media_type text not null check (media_type in ('movie', 'tv')),
  tmdb_id bigint not null check (tmdb_id > 0),
  title text not null,
  status text not null check (status in ('planned', 'watching', 'completed')),
  watched_episode_count integer,
  total_episode_count integer,
  added_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revision bigint not null default 0,
  primary key (user_id, media_type, tmdb_id),
  constraint library_entry_progress check (
    (media_type = 'movie' and status <> 'watching'
      and watched_episode_count is null and total_episode_count is null)
    or (
      media_type = 'tv'
      and watched_episode_count is not null
      and watched_episode_count >= 0
      and (total_episode_count is null
        or (total_episode_count > 0 and watched_episode_count <= total_episode_count))
      and status = case
        when watched_episode_count = total_episode_count then 'completed'
        when watched_episode_count > 0 then 'watching'
        else 'planned'
      end
    )
  )
);

create function public.bump_library_entry_revision() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.revision := old.revision + 1;
  return new;
end;
$$;

create trigger bump_library_entry_revision
before update on public.library_entries
for each row execute function public.bump_library_entry_revision();

revoke execute on function public.bump_library_entry_revision() from public, anon, authenticated;

alter table public.library_entries enable row level security;
revoke all on table public.library_entries from public, anon, authenticated;
grant select, insert, update, delete on table public.library_entries to authenticated;

create policy "Read own library entries" on public.library_entries
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Add own library entries" on public.library_entries
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Update own library entries" on public.library_entries
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Delete own library entries" on public.library_entries
  for delete to authenticated using ((select auth.uid()) = user_id);

commit;
