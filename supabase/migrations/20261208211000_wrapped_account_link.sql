begin;

-- The existing dashboard identifies registered players using user_id.
-- The legacy approved bit is false for ordinary linked accounts.
alter policy "Own published Wrapped snapshot" on public.wrapped_player_snapshots using (
  exists (
    select 1 from public."Players" p
    where p.id = player_id and p.user_id = (select auth.uid()) and p.is_guest is not true
  )
  and exists (select 1 from public.wrapped_editions e where e.edition = wrapped_player_snapshots.edition and e.published)
);
alter policy "Manager can review own Wrapped snapshot" on public.wrapped_player_snapshots using (
  (select public.current_user_is_admin()) and exists (
    select 1 from public."Players" p
    where p.id = player_id and p.user_id = (select auth.uid()) and p.is_guest is not true
  )
);

commit;
