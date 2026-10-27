-- Prevent profile history from discovering unrelated unlisted invitation IDs.
-- Also reject null versions and create the group owner's public display profile.
create or replace function private.player_detail(p_player uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$declare p public.players; own boolean;begin
 select * into p from public.players where id=p_player;if not found then return null;end if;
 own=coalesce(p.owner_user_id=auth.uid(),false);
 if not own and not exists(select 1 from public.match_participants mp where mp.player_id=p.id and private.can_view(mp.match_id)) then return null;end if;
 return jsonb_build_object('player',to_jsonb(p)-'guest_identity_id'-'owner_user_id','can_edit',own,'attended',(select count(*) from public.match_participants mp join public.matches m on m.id=mp.match_id where mp.player_id=p.id and mp.status='confirmed' and m.status='completed'),'history',coalesce((select jsonb_agg(x) from (select m.id,m.title,m.starts_at,t.name team_name from public.match_participants mp join public.matches m on m.id=mp.match_id left join public.team_assignments a on a.participant_id=mp.id left join public.teams t on t.id=a.team_id where mp.player_id=p.id and (own or private.manages(m.id) or private.is_member(m.group_id)) and (m.teams_published or private.manages(m.id)) order by m.starts_at desc limit 50) x),'[]'));end$$;
create or replace function private.create_group(p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$declare gid uuid;begin
 if auth.uid() is null then raise exception 'กรุณาเข้าสู่ระบบ';end if;perform private.limit_hit('group:'||auth.uid(),10,3600);
 insert into public.profiles(id,display_name) values(auth.uid(),coalesce(auth.jwt()->'user_metadata'->>'display_name','Organizer')) on conflict(id) do nothing;
 insert into public.groups(owner_id,name,description,default_players_per_team) values(auth.uid(),p_data->>'name',coalesce(p_data->>'description',''),(p_data->>'default_players_per_team')::int) returning id into gid;
 insert into public.group_members(group_id,user_id,role) values(gid,auth.uid(),'owner');insert into public.group_invites(group_id) values(gid);return to_jsonb(gid);end$$;
create or replace function private.update_match(p_match uuid,p_version int,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare m public.matches; target text;begin
 select * into m from public.matches where id=p_match for update;if not private.manages(p_match) then raise exception 'ไม่มีสิทธิ์จัดการ';end if;if p_version is null or m.version<>p_version then raise exception 'มีการแก้ไขใหม่ กรุณาโหลดอีกครั้ง';end if;
 target=coalesce(p_data->>'status',m.status);
 if target<>m.status and not ((m.status='draft' and target in ('open','cancelled')) or (m.status='open' and target in ('closed','completed','cancelled')) or (m.status='closed' and target in ('open','completed','cancelled'))) then raise exception 'เปลี่ยนสถานะไม่ได้';end if;
 if coalesce((p_data->>'capacity')::int,m.capacity)<(select count(*) from public.match_participants where match_id=p_match and status='confirmed') then raise exception 'จำนวนที่นั่งน้อยกว่าผู้เข้าร่วม';end if;
 update public.matches set title=coalesce(p_data->>'title',title),description=coalesce(p_data->>'description',description),organizer_notes=coalesce(p_data->>'organizer_notes',organizer_notes),location_name=coalesce(p_data->>'location_name',location_name),location_url=case when p_data?'location_url' then nullif(p_data->>'location_url','') else location_url end,starts_at=coalesce((p_data->>'starts_at')::timestamptz,starts_at),capacity=coalesce((p_data->>'capacity')::int,capacity),status=target,version=version+1 where id=p_match;
 return jsonb_build_object('ok',true);end$$;
create or replace function private.save_teams(p_match uuid,p_version int,p_state jsonb,p_publish boolean default false,p_mode text default 'manual',p_metrics jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare m public.matches; t jsonb; a jsonb; tid uuid; ix int=0; ids uuid[]='{}';begin
 select * into m from public.matches where id=p_match for update;
 if not private.manages(p_match) then raise exception 'ไม่มีสิทธิ์จัดทีม';end if;
 if p_version is null or m.version<>p_version then raise exception 'ทีมมีการเปลี่ยนแปลง กรุณาโหลดข้อมูลใหม่';end if;
 if m.status not in ('open','closed','draft') then raise exception 'แมตช์สิ้นสุดแล้ว';end if;
 if jsonb_typeof(p_state->'teams')<>'array' or jsonb_typeof(p_state->'assignments')<>'array' or jsonb_array_length(p_state->'teams') not between 2 and 10 or jsonb_array_length(p_state->'assignments')=0 then raise exception 'ข้อมูลทีมไม่ถูกต้อง';end if;
 for a in select value from jsonb_array_elements(p_state->'assignments') loop
 if (a->>'participant_id')::uuid=any(ids) or not exists(select 1 from public.match_participants where id=(a->>'participant_id')::uuid and match_id=p_match and status='confirmed') or (a->>'team_index')::int not between 0 and jsonb_array_length(p_state->'teams')-1 then raise exception 'ผู้เล่นซ้ำหรือไม่มีสิทธิ์ลงทีม';end if;
 ids=array_append(ids,(a->>'participant_id')::uuid);end loop;
 -- Locks are enforced on the server as well as in the optimizer.
 for a in select value from jsonb_array_elements(m.team_state->'assignments') loop
 if coalesce((a->>'is_locked')::boolean,false) or coalesce((m.team_state->'teams'->((a->>'team_index')::int)->>'is_locked')::boolean,false) then
 if not exists(select 1 from jsonb_array_elements(p_state->'assignments') n where n->>'participant_id'=a->>'participant_id' and n->>'team_index'=a->>'team_index') then raise exception 'ปลดล็อกทีมและบันทึกก่อนย้ายผู้เล่น';end if;end if;end loop;
 delete from public.teams where match_id=p_match;
 for t in select value from jsonb_array_elements(p_state->'teams') loop
 if length(t->>'name') not between 1 and 40 then raise exception 'ชื่อทีมไม่ถูกต้อง';end if;
 insert into public.teams(match_id,name,color,display_order,is_locked) values(p_match,t->>'name',t->>'color',ix,coalesce((t->>'is_locked')::boolean,false)) returning id into tid;
 for a in select value from jsonb_array_elements(p_state->'assignments') where (value->>'team_index')::int=ix loop
 insert into public.team_assignments(match_id,team_id,participant_id,position,is_locked,pitch_x,pitch_y) values(p_match,tid,(a->>'participant_id')::uuid,a->>'position',coalesce((a->>'is_locked')::boolean,false),(a->>'pitch_x')::numeric,(a->>'pitch_y')::numeric);end loop;
 ix=ix+1;end loop;
 update public.matches set previous_state=team_state,team_state=p_state,teams_published=p_publish,version=version+1 where id=p_match;
 insert into public.team_generation_runs(match_id,generation_mode,algorithm_version,input_snapshot,quality_metrics,created_by) values(p_match,p_mode,'1.0.0',p_state,p_metrics,auth.uid());return jsonb_build_object('version',m.version+1);end$$;
