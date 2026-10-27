-- KickOff v1. Additive schema. No existing records are replaced.
create schema if not exists private;
create extension if not exists pgcrypto with schema extensions;
create table public.profiles(id uuid primary key references auth.users(id) on delete cascade, display_name text not null check(length(display_name) between 1 and 80),avatar_url text,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.groups(id uuid primary key default gen_random_uuid(),owner_id uuid not null references auth.users(id),name text not null check(length(name) between 2 and 80),description text not null default '',avatar_url text,default_players_per_team int not null default 5 check(default_players_per_team between 2 and 20),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.group_members(id uuid primary key default gen_random_uuid(),group_id uuid not null references public.groups on delete cascade,user_id uuid not null references auth.users,role text not null check(role in ('owner','admin','member')),joined_at timestamptz not null default now(),unique(group_id,user_id));
create table public.group_invites(id uuid primary key default gen_random_uuid(),group_id uuid not null references public.groups on delete cascade,token uuid unique not null default gen_random_uuid(),expires_at timestamptz not null default now()+interval '90 days',created_at timestamptz not null default now());
create table public.guest_identities(id uuid primary key default gen_random_uuid(),token_hash text unique not null,linked_user_id uuid references auth.users,created_at timestamptz not null default now());
create table public.players(id uuid primary key default gen_random_uuid(),owner_user_id uuid unique references auth.users,guest_identity_id uuid unique references public.guest_identities,display_name text not null check(length(display_name) between 1 and 40),preferred_position text not null default 'MID' check(preferred_position in ('GK','DEF','MID','FWD')),secondary_position text check(secondary_position in ('GK','DEF','MID','FWD')),overall_rating numeric check(overall_rating between 1 and 10),attack_rating numeric check(attack_rating between 1 and 10),defense_rating numeric check(defense_rating between 1 and 10),passing_rating numeric check(passing_rating between 1 and 10),stamina_rating numeric check(stamina_rating between 1 and 10),preferred_foot text check(preferred_foot in ('left','right','both')),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),check(owner_user_id is not null or guest_identity_id is not null));
create table public.matches(id uuid primary key default gen_random_uuid(),group_id uuid references public.groups,organizer_id uuid not null references auth.users,title text not null check(length(title) between 3 and 100),description text not null default '',organizer_notes text not null default '',location_name text not null,location_url text check(location_url is null or location_url ~ '^https?://'),starts_at timestamptz not null,timezone text not null default 'Asia/Bangkok',capacity int not null check(capacity between 2 and 100),players_per_team int not null check(players_per_team between 2 and 20),team_count int not null check(team_count between 2 and 10),status text not null default 'open' check(status in ('draft','open','closed','completed','cancelled')),visibility text not null default 'unlisted' check(visibility in ('unlisted','group')),estimated_cost numeric check(estimated_cost>=0),version int not null default 0,teams_published boolean not null default false,team_state jsonb not null default '{"teams":[],"assignments":[]}',previous_state jsonb,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),check(visibility='unlisted' or group_id is not null));
create table public.match_participants(id uuid primary key default gen_random_uuid(),match_id uuid not null references public.matches on delete cascade,player_id uuid not null references public.players,guest_identity_id uuid references public.guest_identities,status text not null check(status in ('confirmed','waitlisted','cancelled')),joined_at timestamptz not null default now(),checked_out_at timestamptz,waitlist_order bigint generated always as identity,unique(match_id,player_id),unique(match_id,id));
create table public.player_group_ratings(id uuid primary key default gen_random_uuid(),group_id uuid not null references public.groups on delete cascade,player_id uuid not null references public.players,overall_rating numeric check(overall_rating between 1 and 10),attack_rating numeric check(attack_rating between 1 and 10),defense_rating numeric check(defense_rating between 1 and 10),passing_rating numeric check(passing_rating between 1 and 10),stamina_rating numeric check(stamina_rating between 1 and 10),updated_by uuid not null references auth.users,updated_at timestamptz not null default now(),unique(group_id,player_id));
create table public.teams(id uuid primary key default gen_random_uuid(),match_id uuid not null references public.matches on delete cascade,name text not null,color text not null check(color ~ '^#[0-9a-fA-F]{6}$'),display_order int not null,is_locked boolean not null default false,created_at timestamptz not null default now(),unique(match_id,display_order),unique(match_id,id));
create table public.team_assignments(id uuid primary key default gen_random_uuid(),match_id uuid not null,team_id uuid not null,participant_id uuid not null,position text,is_locked boolean not null default false,pitch_x numeric check(pitch_x between 0 and 100),pitch_y numeric check(pitch_y between 0 and 100),created_at timestamptz not null default now(),unique(participant_id),foreign key(match_id,team_id) references public.teams(match_id,id) on delete cascade,foreign key(match_id,participant_id) references public.match_participants(match_id,id) on delete cascade);
create table public.team_generation_runs(id uuid primary key default gen_random_uuid(),match_id uuid not null references public.matches on delete cascade,generation_mode text not null,algorithm_version text not null,input_snapshot jsonb not null,quality_metrics jsonb not null,created_by uuid not null references auth.users,created_at timestamptz not null default now());
create table public.match_events(id bigint generated always as identity primary key,match_id uuid not null references public.matches on delete cascade,version int not null,created_at timestamptz not null default now());
create table public.recurring_templates(id uuid primary key default gen_random_uuid(),group_id uuid not null references public.groups on delete cascade,created_by uuid not null references auth.users,title text not null,location_name text not null,weekday int not null check(weekday between 0 and 6),local_time time not null,timezone text not null default 'Asia/Bangkok',capacity int not null check(capacity between 2 and 100),players_per_team int not null check(players_per_team between 2 and 20),team_count int not null check(team_count between 2 and 10),created_at timestamptz not null default now());
create table private.rate_limits(bucket text primary key,hits int not null default 1,window_start timestamptz not null default now());
create index on public.matches(organizer_id,starts_at);create index on public.matches(group_id,starts_at);create index on public.group_members(user_id);create index on public.match_participants(match_id,status,waitlist_order);create index on public.match_participants(player_id);create index on public.team_assignments(team_id);create index on public.match_events(match_id,id);create index on public.player_group_ratings(player_id);create index on public.teams(match_id);create index on public.team_generation_runs(match_id);
create function private.is_member(g uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.group_members where group_id=g and user_id=(select auth.uid()))$$;
create function private.is_admin(g uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.group_members where group_id=g and user_id=(select auth.uid()) and role in ('owner','admin'))$$;
create function private.manages(m uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.matches where id=m and (organizer_id=(select auth.uid()) or private.is_admin(group_id)))$$;
create function private.can_view(m uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.matches where id=m and (visibility='unlisted' or private.is_member(group_id) or organizer_id=(select auth.uid())))$$;
create function private.touch() returns trigger language plpgsql set search_path='' as $$begin new.updated_at=now();return new;end$$;
create function private.event() returns trigger language plpgsql security definer set search_path='' as $$begin insert into public.match_events(match_id,version) values(new.id,new.version);return new;end$$;
create trigger matches_event after update on public.matches for each row execute function private.event();
create function private.limit_hit(b text, max_hits int, seconds int) returns void language plpgsql security definer set search_path='' as $$declare r private.rate_limits;begin insert into private.rate_limits(bucket) values(b) on conflict(bucket) do update set hits=case when private.rate_limits.window_start<now()-make_interval(secs=>seconds) then 1 else private.rate_limits.hits+1 end,window_start=case when private.rate_limits.window_start<now()-make_interval(secs=>seconds) then now() else private.rate_limits.window_start end returning * into r;if r.hits>max_hits then raise exception 'กรุณารอสักครู่แล้วลองใหม่ / Too many requests';end if;end$$;
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
alter table public.groups enable row level security;
revoke all on public.groups from anon, authenticated;
alter table public.group_members enable row level security;
revoke all on public.group_members from anon, authenticated;
alter table public.group_invites enable row level security;
revoke all on public.group_invites from anon, authenticated;
alter table public.guest_identities enable row level security;
revoke all on public.guest_identities from anon, authenticated;
alter table public.players enable row level security;
revoke all on public.players from anon, authenticated;
alter table public.matches enable row level security;
revoke all on public.matches from anon, authenticated;
alter table public.match_participants enable row level security;
revoke all on public.match_participants from anon, authenticated;
alter table public.player_group_ratings enable row level security;
revoke all on public.player_group_ratings from anon, authenticated;
alter table public.teams enable row level security;
revoke all on public.teams from anon, authenticated;
alter table public.team_assignments enable row level security;
revoke all on public.team_assignments from anon, authenticated;
alter table public.team_generation_runs enable row level security;
revoke all on public.team_generation_runs from anon, authenticated;
alter table public.match_events enable row level security;
revoke all on public.match_events from anon, authenticated;
alter table public.recurring_templates enable row level security;
revoke all on public.recurring_templates from anon, authenticated;
create trigger profiles_touch before update on public.profiles for each row execute function private.touch();
create trigger groups_touch before update on public.groups for each row execute function private.touch();
create trigger players_touch before update on public.players for each row execute function private.touch();
create trigger matches_touch before update on public.matches for each row execute function private.touch();
grant usage on schema private to anon, authenticated;
grant select on public.match_events to anon, authenticated;
create policy event_read on public.match_events for select to anon,authenticated using(private.can_view(match_id));
grant select on public.profiles to authenticated;
create policy profiles_read on public.profiles for select to authenticated using(id=(select auth.uid()));
grant select on public.groups to authenticated;
create policy groups_read on public.groups for select to authenticated using(private.is_member(id));
grant select on public.group_members to authenticated;
create policy group_members_read on public.group_members for select to authenticated using(private.is_member(group_id));
grant select on public.group_invites to authenticated;
create policy group_invites_read on public.group_invites for select to authenticated using(private.is_admin(group_id));
grant select on public.players to authenticated;
create policy players_read on public.players for select to authenticated using(owner_user_id=(select auth.uid()));
grant select on public.matches to authenticated;
create policy matches_read on public.matches for select to authenticated using(private.manages(id));
grant select on public.match_participants to authenticated;
create policy match_participants_read on public.match_participants for select to authenticated using(private.manages(match_id));
grant select on public.player_group_ratings to authenticated;
create policy player_group_ratings_read on public.player_group_ratings for select to authenticated using(private.is_member(group_id));
grant select on public.teams to authenticated;
create policy teams_read on public.teams for select to authenticated using(private.manages(match_id));
grant select on public.team_assignments to authenticated;
create policy team_assignments_read on public.team_assignments for select to authenticated using(private.manages(match_id));
grant select on public.team_generation_runs to authenticated;
create policy team_generation_runs_read on public.team_generation_runs for select to authenticated using(private.manages(match_id));
grant select on public.recurring_templates to authenticated;
create policy recurring_templates_read on public.recurring_templates for select to authenticated using(private.is_member(group_id));
do $$begin if exists(select 1 from pg_publication where pubname='supabase_realtime') then alter publication supabase_realtime add table public.match_events;end if;end$$;
create function private.match_lobby(p_match uuid,p_token text default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare m public.matches; allowed boolean; g uuid; result jsonb; begin
 select * into m from public.matches where id=p_match;if not found or not private.can_view(p_match) then return null;end if;
 allowed=private.manages(p_match);
 select id into g from public.guest_identities where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex');
 select jsonb_build_object('match',(to_jsonb(m)-'organizer_notes'-'team_state'-'previous_state')||jsonb_build_object('organizer_name',coalesce((select display_name from public.profiles where id=m.organizer_id),'Organizer'),'confirmed_count',(select count(*) from public.match_participants where match_id=p_match and status='confirmed')),'can_manage',allowed,'organizer_notes',case when allowed then m.organizer_notes else null end,'previous_state',case when allowed then m.previous_state else null end,'team_state',case when allowed or m.teams_published then m.team_state else '{"teams":[],"assignments":[]}'::jsonb end,'participants',coalesce((select jsonb_agg(jsonb_build_object('id',mp.id,'player_id',p.id,'display_name',p.display_name,'preferred_position',p.preferred_position,'overall_rating',coalesce(r.overall_rating,p.overall_rating),'status',mp.status,'joined_at',mp.joined_at,'mine',coalesce(p.owner_user_id=auth.uid() or mp.guest_identity_id=g,false)) order by mp.waitlist_order) from public.match_participants mp join public.players p on p.id=mp.player_id left join public.player_group_ratings r on r.player_id=p.id and r.group_id=m.group_id where mp.match_id=p_match and mp.status<>'cancelled'),'[]')) into result;return result;end$$;
create function private.create_match(p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare mid uuid; g uuid; begin
 if auth.uid() is null then raise exception 'กรุณาเข้าสู่ระบบ';end if;
 perform private.limit_hit('create:'||auth.uid(),20,3600);
 g=nullif(p_data->>'group_id','')::uuid;if g is not null and not private.is_admin(g) then raise exception 'ไม่มีสิทธิ์จัดการกลุ่ม';end if;
 insert into public.profiles(id,display_name) values(auth.uid(),coalesce(auth.jwt()->'user_metadata'->>'display_name','Organizer')) on conflict(id) do nothing;
 insert into public.matches(organizer_id,group_id,title,description,organizer_notes,location_name,location_url,starts_at,timezone,capacity,players_per_team,team_count,visibility,estimated_cost) values(auth.uid(),g,p_data->>'title',coalesce(p_data->>'description',''),coalesce(p_data->>'organizer_notes',''),p_data->>'location_name',nullif(p_data->>'location_url',''),(p_data->>'starts_at')::timestamptz,coalesce(p_data->>'timezone','Asia/Bangkok'),(p_data->>'capacity')::int,(p_data->>'players_per_team')::int,(p_data->>'team_count')::int,p_data->>'visibility',nullif(p_data->>'estimated_cost','')::numeric) returning id into mid;return to_jsonb(mid);end$$;
create function private.join_match(p_match uuid,p_token text,p_name text,p_position text,p_rating numeric default null) returns jsonb language plpgsql security definer set search_path='' as $$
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
 update public.matches set version=version+1 where id=p_match;return jsonb_build_object('id',part.id,'status',s);end$$;
create function private.cancel_participant(p_match uuid,p_participant uuid,p_token text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare m public.matches; p public.match_participants; gid uuid; was_confirmed boolean;begin
 select * into m from public.matches where id=p_match for update;if not found then raise exception 'ไม่พบแมตช์';end if;
 select * into p from public.match_participants where id=p_participant and match_id=p_match;
 select id into gid from public.guest_identities where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex');
 if p.id is null or not(private.manages(p_match) or coalesce(p.guest_identity_id=gid,false) or exists(select 1 from public.players where id=p.player_id and owner_user_id=auth.uid())) then raise exception 'ไม่มีสิทธิ์ยกเลิกผู้เล่นนี้';end if;
 was_confirmed=p.status='confirmed';
 update public.match_participants set status='cancelled',checked_out_at=now() where id=p.id;
 delete from public.team_assignments where participant_id=p.id;
 update public.matches set previous_state=team_state,team_state=jsonb_set(team_state,'{assignments}',coalesce((select jsonb_agg(a) from jsonb_array_elements(team_state->'assignments') a where a->>'participant_id'<>p.id::text),'[]')),version=version+1 where id=p_match;
 if was_confirmed and m.status in ('open','closed') then update public.match_participants set status='confirmed' where id=(select id from public.match_participants where match_id=p_match and status='waitlisted' order by waitlist_order limit 1);end if;return jsonb_build_object('ok',true);end$$;
create function private.update_match(p_match uuid,p_version int,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare m public.matches; target text;begin
 select * into m from public.matches where id=p_match for update;if not private.manages(p_match) then raise exception 'ไม่มีสิทธิ์จัดการ';end if;if m.version<>p_version then raise exception 'มีการแก้ไขใหม่ กรุณาโหลดอีกครั้ง';end if;
 target=coalesce(p_data->>'status',m.status);
 if target<>m.status and not ((m.status='draft' and target in ('open','cancelled')) or (m.status='open' and target in ('closed','completed','cancelled')) or (m.status='closed' and target in ('open','completed','cancelled'))) then raise exception 'เปลี่ยนสถานะไม่ได้';end if;
 if coalesce((p_data->>'capacity')::int,m.capacity)<(select count(*) from public.match_participants where match_id=p_match and status='confirmed') then raise exception 'จำนวนที่นั่งน้อยกว่าผู้เข้าร่วม';end if;
 update public.matches set title=coalesce(p_data->>'title',title),description=coalesce(p_data->>'description',description),organizer_notes=coalesce(p_data->>'organizer_notes',organizer_notes),location_name=coalesce(p_data->>'location_name',location_name),location_url=case when p_data?'location_url' then nullif(p_data->>'location_url','') else location_url end,starts_at=coalesce((p_data->>'starts_at')::timestamptz,starts_at),capacity=coalesce((p_data->>'capacity')::int,capacity),status=target,version=version+1 where id=p_match;
 return jsonb_build_object('ok',true);end$$;
create function private.save_teams(p_match uuid,p_version int,p_state jsonb,p_publish boolean default false,p_mode text default 'manual',p_metrics jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare m public.matches; t jsonb; a jsonb; tid uuid; ix int=0; ids uuid[]='{}';begin
 select * into m from public.matches where id=p_match for update;
 if not private.manages(p_match) then raise exception 'ไม่มีสิทธิ์จัดทีม';end if;
 if m.version<>p_version then raise exception 'ทีมมีการเปลี่ยนแปลง กรุณาโหลดข้อมูลใหม่';end if;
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
create function private.my_dashboard() returns jsonb language plpgsql stable security definer set search_path='' as $$begin
 if auth.uid() is null then raise exception 'กรุณาเข้าสู่ระบบ';end if;
 return jsonb_build_object('matches',coalesce((select jsonb_agg(x order by x.starts_at) from (select m.id,m.title,m.location_name,m.starts_at,m.status,m.capacity,m.players_per_team,m.team_count,(select count(*) from public.match_participants where match_id=m.id and status='confirmed') confirmed_count from public.matches m where m.organizer_id=auth.uid() or private.is_member(m.group_id) or exists(select 1 from public.match_participants mp join public.players p on p.id=mp.player_id where mp.match_id=m.id and p.owner_user_id=auth.uid()) order by m.starts_at desc limit 100) x),'[]'),'groups',coalesce((select jsonb_agg(to_jsonb(g)||jsonb_build_object('role',gm.role)) from public.groups g join public.group_members gm on gm.group_id=g.id and gm.user_id=auth.uid()),'[]'),'player',(select to_jsonb(p)-'guest_identity_id' from public.players p where owner_user_id=auth.uid()));end$$;
create function private.create_group(p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$declare gid uuid;begin
 if auth.uid() is null then raise exception 'กรุณาเข้าสู่ระบบ';end if;perform private.limit_hit('group:'||auth.uid(),10,3600);
 insert into public.groups(owner_id,name,description,default_players_per_team) values(auth.uid(),p_data->>'name',coalesce(p_data->>'description',''),(p_data->>'default_players_per_team')::int) returning id into gid;
 insert into public.group_members(group_id,user_id,role) values(gid,auth.uid(),'owner');insert into public.group_invites(group_id) values(gid);return to_jsonb(gid);end$$;
create function private.group_detail(p_group uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$begin
 if not private.is_member(p_group) then return null;end if;
 return jsonb_build_object('group',(select to_jsonb(g) from public.groups g where id=p_group),'can_manage',private.is_admin(p_group),'invite',case when private.is_admin(p_group) then (select token from public.group_invites where group_id=p_group order by created_at desc limit 1) end,'members',coalesce((select jsonb_agg(jsonb_build_object('id',gm.user_id,'role',gm.role,'display_name',coalesce(p.display_name,'Player'))) from public.group_members gm left join public.profiles p on p.id=gm.user_id where gm.group_id=p_group),'[]'),'matches',coalesce((select jsonb_agg(jsonb_build_object('id',id,'title',title,'starts_at',starts_at,'location_name',location_name,'status',status,'capacity',capacity,'confirmed_count',(select count(*) from public.match_participants where match_id=m.id and status='confirmed')) order by starts_at desc) from (select * from public.matches where group_id=p_group order by starts_at desc limit 100) m),'[]'),'templates',coalesce((select jsonb_agg(t) from public.recurring_templates t where group_id=p_group),'[]'));end$$;
create function private.redeem_invite(p_token uuid) returns jsonb language plpgsql security definer set search_path='' as $$declare gid uuid;begin
 if auth.uid() is null then raise exception 'กรุณาเข้าสู่ระบบ';end if;perform private.limit_hit('invite:'||auth.uid(),10,3600);
 select group_id into gid from public.group_invites where token=p_token and expires_at>now();if gid is null then raise exception 'คำเชิญหมดอายุ';end if;
 insert into public.profiles(id,display_name) values(auth.uid(),coalesce(auth.jwt()->'user_metadata'->>'display_name','Player')) on conflict do nothing;
 insert into public.group_members(group_id,user_id,role) values(gid,auth.uid(),'member') on conflict do nothing;return to_jsonb(gid);end$$;
create function private.update_group(p_group uuid,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$begin
 if not private.is_admin(p_group) then raise exception 'ไม่มีสิทธิ์จัดการกลุ่ม';end if;
 update public.groups set name=p_data->>'name',description=p_data->>'description',default_players_per_team=(p_data->>'default_players_per_team')::int where id=p_group;return jsonb_build_object('ok',true);end$$;
create function private.member_role(p_group uuid,p_user uuid,p_role text) returns jsonb language plpgsql security definer set search_path='' as $$begin
 if not exists(select 1 from public.groups where id=p_group and owner_id=auth.uid()) or p_role not in ('admin','member') then raise exception 'เฉพาะเจ้าของกลุ่มเท่านั้น';end if;
 update public.group_members set role=p_role where group_id=p_group and user_id=p_user and role<>'owner';return jsonb_build_object('ok',true);end$$;
create function private.player_detail(p_player uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$declare p public.players; own boolean;begin
 select * into p from public.players where id=p_player;if not found then return null;end if;
 own=coalesce(p.owner_user_id=auth.uid(),false);
 if not own and not exists(select 1 from public.match_participants mp where mp.player_id=p.id and private.can_view(mp.match_id)) then return null;end if;
 return jsonb_build_object('player',to_jsonb(p)-'guest_identity_id'-'owner_user_id','can_edit',own,'attended',(select count(*) from public.match_participants mp join public.matches m on m.id=mp.match_id where mp.player_id=p.id and mp.status='confirmed' and m.status='completed'),'history',coalesce((select jsonb_agg(x) from (select m.id,m.title,m.starts_at,t.name team_name from public.match_participants mp join public.matches m on m.id=mp.match_id left join public.team_assignments a on a.participant_id=mp.id left join public.teams t on t.id=a.team_id where mp.player_id=p.id and private.can_view(m.id) and (m.teams_published or private.manages(m.id)) order by m.starts_at desc limit 50) x),'[]'));end$$;
create function private.update_player(p_player uuid,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$begin
 if auth.uid() is null or not exists(select 1 from public.players where id=p_player and owner_user_id=auth.uid()) then raise exception 'ไม่มีสิทธิ์แก้ไขโปรไฟล์';end if;
 update public.players set display_name=p_data->>'display_name',preferred_position=p_data->>'preferred_position',secondary_position=p_data->>'secondary_position',overall_rating=(p_data->>'overall_rating')::numeric,attack_rating=(p_data->>'attack_rating')::numeric,defense_rating=(p_data->>'defense_rating')::numeric,passing_rating=(p_data->>'passing_rating')::numeric,stamina_rating=(p_data->>'stamina_rating')::numeric,preferred_foot=p_data->>'preferred_foot' where id=p_player;
 insert into public.profiles(id,display_name) values(auth.uid(),p_data->>'display_name') on conflict(id) do update set display_name=excluded.display_name;return jsonb_build_object('ok',true);end$$;
create function private.link_guest(p_token text) returns jsonb language plpgsql security definer set search_path='' as $$declare gid uuid; existing uuid;begin
 if auth.uid() is null then raise exception 'กรุณาเข้าสู่ระบบ';end if;
 select id into gid from public.guest_identities where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and linked_user_id is null for update;
 if gid is null then return jsonb_build_object('ok',true);end if;
 select id into existing from public.players where owner_user_id=auth.uid();
 if existing is not null then raise exception 'บัญชีนี้มีโปรไฟล์แล้ว โปรดใช้โปรไฟล์ปัจจุบัน';end if;
 update public.players set owner_user_id=auth.uid() where guest_identity_id=gid;update public.guest_identities set linked_user_id=auth.uid() where id=gid;return jsonb_build_object('ok',true);end$$;
create function private.create_template(p_group uuid,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$declare tid uuid;begin
 if not private.is_admin(p_group) then raise exception 'ไม่มีสิทธิ์จัดการกลุ่ม';end if;
 insert into public.recurring_templates(group_id,created_by,title,location_name,weekday,local_time,timezone,capacity,players_per_team,team_count) values(p_group,auth.uid(),p_data->>'title',p_data->>'location_name',(p_data->>'weekday')::int,(p_data->>'local_time')::time,coalesce(p_data->>'timezone','Asia/Bangkok'),(p_data->>'capacity')::int,(p_data->>'players_per_team')::int,(p_data->>'team_count')::int) returning id into tid;return to_jsonb(tid);end$$;
create function private.session_from_template(p_template uuid,p_date date) returns jsonb language plpgsql security definer set search_path='' as $$declare t public.recurring_templates; mid uuid;begin
 select * into t from public.recurring_templates where id=p_template;if not private.is_admin(t.group_id) then raise exception 'ไม่มีสิทธิ์สร้างนัด';end if;
 if extract(dow from p_date)<>t.weekday then raise exception 'วันที่ไม่ตรงกับวันประจำสัปดาห์';end if;
 insert into public.matches(organizer_id,group_id,title,location_name,starts_at,timezone,capacity,players_per_team,team_count,visibility) values(auth.uid(),t.group_id,t.title,t.location_name,(p_date+t.local_time) at time zone t.timezone,t.timezone,t.capacity,t.players_per_team,t.team_count,'group') returning id into mid;return to_jsonb(mid);end$$;
create function private.promote_participant(p_match uuid,p_participant uuid) returns jsonb language plpgsql security definer set search_path='' as $$declare m public.matches;begin
 select * into m from public.matches where id=p_match for update;if not private.manages(p_match) then raise exception 'ไม่มีสิทธิ์จัดการ';end if;
 if m.status not in ('open','closed') or (select count(*) from public.match_participants where match_id=p_match and status='confirmed')>=m.capacity then raise exception 'ทีมเต็มแล้ว';end if;
 update public.match_participants set status='confirmed' where id=p_participant and match_id=p_match and status='waitlisted';update public.matches set version=version+1 where id=p_match;return jsonb_build_object('ok',true);end$$;
create function private.group_rating(p_group uuid,p_player uuid,p_rating numeric) returns jsonb language plpgsql security definer set search_path='' as $$begin
 if not private.is_admin(p_group) or not exists(select 1 from public.match_participants mp join public.matches m on m.id=mp.match_id where mp.player_id=p_player and m.group_id=p_group) then raise exception 'ไม่มีสิทธิ์ปรับเรตติ้ง';end if;
 insert into public.player_group_ratings(group_id,player_id,overall_rating,updated_by) values(p_group,p_player,p_rating,auth.uid()) on conflict(group_id,player_id) do update set overall_rating=excluded.overall_rating,updated_by=auth.uid(),updated_at=now();return jsonb_build_object('ok',true);end$$;

create function public.match_lobby(p_match uuid,p_token text default null) returns jsonb language sql security invoker set search_path='' as $$select private.match_lobby(p_match, p_token)$$;
revoke all on function public.match_lobby(uuid, text) from public,anon,authenticated;
grant execute on function public.match_lobby(uuid, text) to anon, authenticated;

create function public.create_match(p_data jsonb) returns jsonb language sql security invoker set search_path='' as $$select private.create_match(p_data)$$;
revoke all on function public.create_match(jsonb) from public,anon,authenticated;
grant execute on function public.create_match(jsonb) to authenticated;

create function public.join_match(p_match uuid,p_token text,p_name text,p_position text,p_rating numeric default null) returns jsonb language sql security invoker set search_path='' as $$select private.join_match(p_match, p_token, p_name, p_position, p_rating)$$;
revoke all on function public.join_match(uuid, text, text, text, numeric) from public,anon,authenticated;
grant execute on function public.join_match(uuid, text, text, text, numeric) to anon, authenticated;

create function public.cancel_participant(p_match uuid,p_participant uuid,p_token text default null) returns jsonb language sql security invoker set search_path='' as $$select private.cancel_participant(p_match, p_participant, p_token)$$;
revoke all on function public.cancel_participant(uuid, uuid, text) from public,anon,authenticated;
grant execute on function public.cancel_participant(uuid, uuid, text) to anon, authenticated;

create function public.update_match(p_match uuid,p_version int,p_data jsonb) returns jsonb language sql security invoker set search_path='' as $$select private.update_match(p_match, p_version, p_data)$$;
revoke all on function public.update_match(uuid, int, jsonb) from public,anon,authenticated;
grant execute on function public.update_match(uuid, int, jsonb) to authenticated;

create function public.save_teams(p_match uuid,p_version int,p_state jsonb,p_publish boolean default false,p_mode text default 'manual',p_metrics jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select private.save_teams(p_match, p_version, p_state, p_publish, p_mode, p_metrics)$$;
revoke all on function public.save_teams(uuid, int, jsonb, boolean, text, jsonb) from public,anon,authenticated;
grant execute on function public.save_teams(uuid, int, jsonb, boolean, text, jsonb) to authenticated;

create function public.my_dashboard() returns jsonb language sql security invoker set search_path='' as $$select private.my_dashboard()$$;
revoke all on function public.my_dashboard() from public,anon,authenticated;
grant execute on function public.my_dashboard() to authenticated;

create function public.create_group(p_data jsonb) returns jsonb language sql security invoker set search_path='' as $$select private.create_group(p_data)$$;
revoke all on function public.create_group(jsonb) from public,anon,authenticated;
grant execute on function public.create_group(jsonb) to authenticated;

create function public.group_detail(p_group uuid) returns jsonb language sql security invoker set search_path='' as $$select private.group_detail(p_group)$$;
revoke all on function public.group_detail(uuid) from public,anon,authenticated;
grant execute on function public.group_detail(uuid) to authenticated;

create function public.redeem_invite(p_token uuid) returns jsonb language sql security invoker set search_path='' as $$select private.redeem_invite(p_token)$$;
revoke all on function public.redeem_invite(uuid) from public,anon,authenticated;
grant execute on function public.redeem_invite(uuid) to authenticated;

create function public.update_group(p_group uuid,p_data jsonb) returns jsonb language sql security invoker set search_path='' as $$select private.update_group(p_group, p_data)$$;
revoke all on function public.update_group(uuid, jsonb) from public,anon,authenticated;
grant execute on function public.update_group(uuid, jsonb) to authenticated;

create function public.member_role(p_group uuid,p_user uuid,p_role text) returns jsonb language sql security invoker set search_path='' as $$select private.member_role(p_group, p_user, p_role)$$;
revoke all on function public.member_role(uuid, uuid, text) from public,anon,authenticated;
grant execute on function public.member_role(uuid, uuid, text) to authenticated;

create function public.player_detail(p_player uuid) returns jsonb language sql security invoker set search_path='' as $$select private.player_detail(p_player)$$;
revoke all on function public.player_detail(uuid) from public,anon,authenticated;
grant execute on function public.player_detail(uuid) to authenticated;

create function public.update_player(p_player uuid,p_data jsonb) returns jsonb language sql security invoker set search_path='' as $$select private.update_player(p_player, p_data)$$;
revoke all on function public.update_player(uuid, jsonb) from public,anon,authenticated;
grant execute on function public.update_player(uuid, jsonb) to authenticated;

create function public.link_guest(p_token text) returns jsonb language sql security invoker set search_path='' as $$select private.link_guest(p_token)$$;
revoke all on function public.link_guest(text) from public,anon,authenticated;
grant execute on function public.link_guest(text) to authenticated;

create function public.create_template(p_group uuid,p_data jsonb) returns jsonb language sql security invoker set search_path='' as $$select private.create_template(p_group, p_data)$$;
revoke all on function public.create_template(uuid, jsonb) from public,anon,authenticated;
grant execute on function public.create_template(uuid, jsonb) to authenticated;

create function public.session_from_template(p_template uuid,p_date date) returns jsonb language sql security invoker set search_path='' as $$select private.session_from_template(p_template, p_date)$$;
revoke all on function public.session_from_template(uuid, date) from public,anon,authenticated;
grant execute on function public.session_from_template(uuid, date) to authenticated;

create function public.promote_participant(p_match uuid,p_participant uuid) returns jsonb language sql security invoker set search_path='' as $$select private.promote_participant(p_match, p_participant)$$;
revoke all on function public.promote_participant(uuid, uuid) from public,anon,authenticated;
grant execute on function public.promote_participant(uuid, uuid) to authenticated;

create function public.group_rating(p_group uuid,p_player uuid,p_rating numeric) returns jsonb language sql security invoker set search_path='' as $$select private.group_rating(p_group, p_player, p_rating)$$;
revoke all on function public.group_rating(uuid, uuid, numeric) from public,anon,authenticated;
grant execute on function public.group_rating(uuid, uuid, numeric) to authenticated;

revoke all on all functions in schema private from public,anon,authenticated;
grant execute on function private.match_lobby(uuid, text) to anon, authenticated;
grant execute on function private.create_match(jsonb) to authenticated;
grant execute on function private.join_match(uuid, text, text, text, numeric) to anon, authenticated;
grant execute on function private.cancel_participant(uuid, uuid, text) to anon, authenticated;
grant execute on function private.update_match(uuid, int, jsonb) to authenticated;
grant execute on function private.save_teams(uuid, int, jsonb, boolean, text, jsonb) to authenticated;
grant execute on function private.my_dashboard() to authenticated;
grant execute on function private.create_group(jsonb) to authenticated;
grant execute on function private.group_detail(uuid) to authenticated;
grant execute on function private.redeem_invite(uuid) to authenticated;
grant execute on function private.update_group(uuid, jsonb) to authenticated;
grant execute on function private.member_role(uuid, uuid, text) to authenticated;
grant execute on function private.player_detail(uuid) to authenticated;
grant execute on function private.update_player(uuid, jsonb) to authenticated;
grant execute on function private.link_guest(text) to authenticated;
grant execute on function private.create_template(uuid, jsonb) to authenticated;
grant execute on function private.session_from_template(uuid, date) to authenticated;
grant execute on function private.promote_participant(uuid, uuid) to authenticated;
grant execute on function private.group_rating(uuid, uuid, numeric) to authenticated;
grant execute on function private.can_view(uuid) to anon,authenticated;
grant execute on function private.is_member(uuid),private.is_admin(uuid),private.manages(uuid) to authenticated;
