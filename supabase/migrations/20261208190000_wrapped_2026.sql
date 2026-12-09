begin;

create table public.wrapped_editions (
  edition integer primary key check (edition = 2026),
  published boolean not null default false,
  club jsonb not null check (jsonb_typeof(club -> 'slides') is not distinct from 'array')
);
create table public.wrapped_player_snapshots (
  edition integer not null references public.wrapped_editions,
  player_id bigint not null references public."Players",
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  primary key (edition, player_id)
);

alter table public.wrapped_editions enable row level security;
alter table public.wrapped_player_snapshots enable row level security;
revoke all on public.wrapped_editions, public.wrapped_player_snapshots from public, anon, authenticated;
grant select on public.wrapped_editions to anon, authenticated;
grant select on public.wrapped_player_snapshots to authenticated;
grant all on public.wrapped_editions, public.wrapped_player_snapshots to service_role;

create policy "Published Wrapped edition" on public.wrapped_editions
  for select to anon, authenticated using (published);
create policy "Manager Wrapped edition preview" on public.wrapped_editions
  for select to authenticated using ((select public.current_user_is_admin()));

create policy "Own published Wrapped snapshot" on public.wrapped_player_snapshots
  for select to authenticated using (
    exists (
      select 1 from public."Players" p
      where p.id = player_id and p.user_id = (select auth.uid())
        and p.approved is true and p.is_guest is not true
    )
    and exists (select 1 from public.wrapped_editions e where e.edition = wrapped_player_snapshots.edition and e.published)
  );
create policy "Manager can review own Wrapped snapshot" on public.wrapped_player_snapshots
  for select to authenticated using (
    (select public.current_user_is_admin()) and exists (
      select 1 from public."Players" p
      where p.id = player_id and p.user_id = (select auth.uid())
        and p.approved is true and p.is_guest is not true
    )
  );

insert into storage.buckets (id, name, public, allowed_mime_types)
values ('wrapped-2026', 'wrapped-2026', false, array['image/jpeg','image/png','image/webp','video/mp4']);

-- Publish only files explicitly referenced by the reviewed edition.
create policy "Read Wrapped media listed in published edition" on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'wrapped-2026'
    and exists (
      select 1 from public.wrapped_editions e
      cross join lateral jsonb_array_elements(e.club -> 'slides') slide
      cross join lateral jsonb_array_elements(
        jsonb_build_array(slide -> 'media') || coalesce(slide -> 'gallery', '[]'::jsonb)
      ) asset
      where e.published and asset ->> 'object' = storage.objects.name
    )
  );
create policy "Manager preview Wrapped media" on storage.objects
  for select to authenticated using (
    bucket_id = 'wrapped-2026' and (select public.current_user_is_admin())
  );

commit;
