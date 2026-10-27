-- Database constraints also protect callers who bypass the Next.js forms.
alter table public.matches add constraint matches_text_bounds check(length(description)<=2000 and length(organizer_notes)<=2000 and length(location_name) between 2 and 150 and team_count<=capacity and (estimated_cost is null or estimated_cost<=100000));
alter table public.groups add constraint group_description_bounds check(length(description)<=1000);
alter table public.recurring_templates add constraint template_bounds check(length(title) between 3 and 100 and length(location_name) between 2 and 150 and team_count<=capacity);
alter table public.match_participants add column display_name_override text check(length(display_name_override) between 1 and 40),add column position_override text check(position_override in ('GK','DEF','MID','FWD')),add column rating_override numeric check(rating_override between 1 and 10);
create function private.edit_participant(p_match uuid,p_participant uuid,p_name text,p_position text,p_rating numeric,p_token text default null) returns jsonb language plpgsql security definer set search_path='' as $$declare p public.match_participants;gid uuid;begin
 perform 1 from public.matches where id=p_match for update;
 select * into p from public.match_participants where id=p_participant and match_id=p_match;
 select id into gid from public.guest_identities where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex');
 if p.id is null or not(private.manages(p_match) or coalesce(p.guest_identity_id=gid,false) or exists(select 1 from public.players where id=p.player_id and owner_user_id=auth.uid())) then raise exception 'ไม่มีสิทธิ์แก้ไขผู้เล่น';end if;
 update public.match_participants set display_name_override=trim(p_name),position_override=p_position,rating_override=p_rating where id=p.id;
 update public.matches set version=version+1 where id=p_match;return jsonb_build_object('ok',true);end$$;
revoke all on function private.edit_participant(uuid,uuid,text,text,numeric,text) from public;
grant execute on function private.edit_participant(uuid,uuid,text,text,numeric,text) to anon,authenticated;
create function public.edit_participant(p_match uuid,p_participant uuid,p_name text,p_position text,p_rating numeric,p_token text default null) returns jsonb language sql security invoker set search_path='' as $$select private.edit_participant(p_match,p_participant,p_name,p_position,p_rating,p_token)$$;
revoke all on function public.edit_participant(uuid,uuid,text,text,numeric,text) from public;
grant execute on function public.edit_participant(uuid,uuid,text,text,numeric,text) to anon,authenticated;

create or replace function private.match_lobby(p_match uuid,p_token text default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare m public.matches; allowed boolean; g uuid; result jsonb; begin
 select * into m from public.matches where id=p_match;if not found or not private.can_view(p_match) then return null;end if;
 allowed=private.manages(p_match);
 select id into g from public.guest_identities where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex');
 select jsonb_build_object('match',(to_jsonb(m)-'organizer_notes'-'team_state'-'previous_state')||jsonb_build_object('organizer_name',coalesce((select display_name from public.profiles where id=m.organizer_id),'Organizer'),'confirmed_count',(select count(*) from public.match_participants where match_id=p_match and status='confirmed')),'can_manage',allowed,'organizer_notes',case when allowed then m.organizer_notes else null end,'previous_state',case when allowed then m.previous_state else null end,'team_state',case when allowed or m.teams_published then m.team_state else '{"teams":[],"assignments":[]}'::jsonb end,'participants',coalesce((select jsonb_agg(jsonb_build_object('id',mp.id,'player_id',p.id,'display_name',coalesce(mp.display_name_override,p.display_name),'preferred_position',coalesce(mp.position_override,p.preferred_position),'overall_rating',coalesce(r.overall_rating,mp.rating_override,p.overall_rating),'status',mp.status,'joined_at',mp.joined_at,'mine',coalesce(p.owner_user_id=auth.uid() or mp.guest_identity_id=g,false)) order by mp.waitlist_order) from public.match_participants mp join public.players p on p.id=mp.player_id left join public.player_group_ratings r on r.player_id=p.id and r.group_id=m.group_id where mp.match_id=p_match and mp.status<>'cancelled'),'[]')) into result;return result;end$$;

create or replace function private.join_match(p_match uuid,p_token text,p_name text,p_position text,p_rating numeric default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare m public.matches; gid uuid; pid uuid; part public.match_participants; n int; s text; begin
 select * into m from public.matches where id=p_match for update;
 if not found or not private.can_view(p_match) then raise exception 'ไม่พบแมตช์';end if;
 if m.status<>'open' then raise exception 'แมตช์ปิดรับสมัครแล้ว';end if;
 if length(trim(p_name)) not between 1 and 40 or p_position not in ('GK','DEF','MID','FWD') or (p_rating is not null and p_rating not between 1 and 10) then raise exception 'ข้อมูลผู้เล่นไม่ถูกต้อง';end if;
 if p_token is null or length(p_token)<40 or length(p_token)>128 then raise exception 'Invalid guest credential';end if;
 perform private.limit_hit('matchburst:'||p_match,100,60);
 perform private.limit_hit('join:'||encode(extensions.digest(p_token,'sha256'),'hex'),20,3600);
 insert into public.guest_identities(token_hash) values(encode(extensions.digest(p_token,'sha256'),'hex')) on conflict(token_hash) do update set token_hash=excluded.token_hash returning id into gid;
 if auth.uid() is not null then select id into pid from public.players where owner_user_id=auth.uid();end if;
 if pid is null then select id into pid from public.players where guest_identity_id=gid;end if;
 if pid is null then insert into public.players(owner_user_id,guest_identity_id,display_name,preferred_position,overall_rating) values(auth.uid(),gid,trim(p_name),p_position,p_rating) returning id into pid;end if;
 select * into part from public.match_participants where match_id=p_match and player_id=pid;
 if found and part.status<>'cancelled' then return jsonb_build_object('id',part.id,'status',part.status);end if;
 select count(*) into n from public.match_participants where match_id=p_match and status='confirmed';s=case when n<m.capacity then 'confirmed' else 'waitlisted' end;
 insert into public.match_participants(match_id,player_id,guest_identity_id,status) values(p_match,pid,gid,s) on conflict(match_id,player_id) do update set status=excluded.status,joined_at=now(),checked_out_at=null,waitlist_order=default returning * into part;
 update public.match_participants set display_name_override=trim(p_name),position_override=p_position,rating_override=p_rating where id=part.id;update public.matches set version=version+1 where id=p_match;return jsonb_build_object('id',part.id,'status',s);end$$;
