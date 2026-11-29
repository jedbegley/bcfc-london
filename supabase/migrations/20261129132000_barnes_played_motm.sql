create policy "Barnes Stormers played nominations"
on public.motm_votes as restrictive for insert to authenticated
with check (
  match_id <> 14 or exists (
    select 1 from public.matches m
    join public.match_stats s on s.match_id = m.id
    where m.id = motm_votes.match_id
      and m.status = 'Completed' and m.motm_voting_closed = false
      and s.player_id = motm_votes.voted_player_id
  )
);
