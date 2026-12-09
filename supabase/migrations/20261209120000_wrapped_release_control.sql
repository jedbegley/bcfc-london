begin;

create function public.set_wrapped_2026_publication(p_publish boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_published boolean;
begin
  if auth.uid() is null or public.current_user_is_admin() is not true then
    raise exception 'Manager access required' using errcode = '42501';
  end if;
  if p_publish is null then raise exception 'A publication state is required'; end if;
  update public.wrapped_editions set published = p_publish where edition = 2026
  returning published into v_published;
  if not found then raise exception 'Wrapped edition unavailable'; end if;
  return v_published;
end;
$$;
revoke all on function public.set_wrapped_2026_publication(boolean) from public, anon;
grant execute on function public.set_wrapped_2026_publication(boolean) to authenticated;

create function public.require_published_wrapped_announcement()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_published boolean;
begin
  if new.kind = 'news' and new.target = 'bcfc-london-2026-wrapped' then
    select published into v_published from public.wrapped_editions where edition = 2026 for share;
    if v_published is not true then raise exception 'Publish Club Wrapped before announcing it'; end if;
  end if;
  return new;
end;
$$;
revoke all on function public.require_published_wrapped_announcement() from public, anon, authenticated;
create trigger require_published_wrapped_announcement
before insert on public.app_push_messages
for each row execute function public.require_published_wrapped_announcement();

commit;
