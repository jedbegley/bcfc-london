create function public.get_public_motm_winner(p_match_id bigint)
returns table(full_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.full_name
  from public.matches m
  join public.match_stats s on s.match_id = m.id
  join public."Players" p on p.id = s.player_id
  where m.id = p_match_id
    and m.status = 'Completed'
    and m.motm_voting_closed is true
    and s.motm is true;
$$;

revoke all on function public.get_public_motm_winner(bigint) from public;
grant execute on function public.get_public_motm_winner(bigint) to anon, authenticated;
