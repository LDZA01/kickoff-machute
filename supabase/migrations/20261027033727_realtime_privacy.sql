-- Event IDs must not enumerate unlisted invitation URLs.
revoke select on public.match_events from anon;
drop policy event_read on public.match_events;
create policy event_read on public.match_events for select to authenticated using(private.manages(match_id) or exists(select 1 from public.matches m where m.id=match_id and private.is_member(m.group_id)));
-- Guest clients only receive a version for the exact invitation they opened.
create function private.match_version(p_match uuid) returns jsonb language sql stable security definer set search_path='' as $$select to_jsonb(version) from public.matches where id=p_match and private.can_view(p_match)$$;
revoke all on function private.match_version(uuid) from public,anon,authenticated;
grant execute on function private.match_version(uuid) to anon,authenticated;
create function public.match_version(p_match uuid) returns jsonb language sql security invoker set search_path='' as $$select private.match_version(p_match)$$;
revoke all on function public.match_version(uuid) from public;
grant execute on function public.match_version(uuid) to anon,authenticated;
-- The public player projection checks visibility and omits account / guest IDs.
grant execute on function private.player_detail(uuid),public.player_detail(uuid) to anon;
-- Explicit deny documents intentional credential-table isolation.
create policy guest_no_direct_access on public.guest_identities for all to anon,authenticated using(false) with check(false);
