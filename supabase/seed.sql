-- Local development ONLY. scripts/seed-local.mjs enforces a loopback database URL.
-- This file is deliberately disabled in config.toml's automatic seed settings.
begin;
do $$begin if current_setting('kickoff.allow_demo_seed',true) is distinct from 'yes' then raise exception 'Demo seed is disabled. Use npm run db:seed:local with a loopback database.';end if;end$$;
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change) values('00000000-0000-0000-0000-000000000000','11111111-1111-4111-8111-111111111111','authenticated','authenticated','captain@kickoff.local',extensions.crypt('LocalFootball123!',extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}','{"display_name":"Demo Captain"}',now(),now(),'','','','') on conflict(id) do nothing;
insert into auth.identities(id,user_id,provider_id,identity_data,provider,created_at,updated_at) values('11111111-1111-4111-8111-111111111112','11111111-1111-4111-8111-111111111111','11111111-1111-4111-8111-111111111111','{"sub":"11111111-1111-4111-8111-111111111111","email":"captain@kickoff.local","email_verified":true}','email',now(),now()) on conflict do nothing;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',true);
do $$declare gid uuid; mid uuid; past uuid; pid uuid; gu uuid; i int; names text[]:=array['นนท์','บอล','เต้','เจ','มิกซ์','ปอนด์','บาส','อาร์ม','ก้อง','ต้น','บิ๊ก','ฟิล์ม','โอ๊ต','แบงค์','พีท']; positions text[]:=array['GK','DEF','MID','FWD']; state jsonb;begin
 gid=(private.create_group('{"name":"[DEMO] Thursday Night Club","description":"ข้อมูลตัวอย่างสำหรับการพัฒนาเท่านั้น","default_players_per_team":5}')#>>'{}')::uuid;
 mid=(private.create_match(jsonb_build_object('title','[DEMO] บอลวันพฤหัส','description','ข้อมูลตัวอย่าง — demonstration only','location_name','Machute Arena','starts_at',now()+interval '7 days','capacity',12,'players_per_team',4,'team_count',3,'visibility','unlisted','group_id',gid))#>>'{}')::uuid;
 past=(private.create_match(jsonb_build_object('title','[DEMO] นัดสัปดาห์ก่อน','location_name','Machute Arena','starts_at',now()-interval '7 days','capacity',15,'players_per_team',5,'team_count',3,'visibility','unlisted','group_id',gid))#>>'{}')::uuid;
 for i in 1..15 loop
 insert into public.guest_identities(token_hash) values(encode(extensions.digest('local-demo-'||gid||'-'||i,'sha256'),'hex')) returning id into gu;
 insert into public.players(guest_identity_id,display_name,preferred_position,overall_rating,attack_rating,defense_rating,passing_rating,stamina_rating) values(gu,names[i],positions[case when i<=3 then 1 else 2+i%3 end],4+i%6,4+i%5,4+(i+2)%5,5+i%4,4+(i+1)%6) returning id into pid;
 insert into public.match_participants(match_id,player_id,guest_identity_id,status) values(mid,pid,gu,case when i<=12 then 'confirmed' else 'waitlisted' end),(past,pid,gu,'confirmed');
 insert into public.player_group_ratings(group_id,player_id,overall_rating,updated_by) values(gid,pid,4+i%6,auth.uid());
 end loop;
 select jsonb_build_object('teams','[{"name":"BLUE SQUAD","color":"#65B8FF","is_locked":false},{"name":"RED SQUAD","color":"#FF827A","is_locked":false},{"name":"LIME SQUAD","color":"#B7F65A","is_locked":false}]'::jsonb,'assignments',jsonb_agg(jsonb_build_object('participant_id',id,'team_index',(rn-1)%3,'is_locked',false))) into state from (select id,row_number()over(order by waitlist_order)::int rn from public.match_participants where match_id=mid and status='confirmed') p;
 perform private.save_teams(mid,0,state,true,'demo','{}');
 select jsonb_set(state,'{assignments}',jsonb_agg(jsonb_build_object('participant_id',id,'team_index',(rn-1)%3,'is_locked',false))) into state from (select id,row_number()over(order by waitlist_order)::int rn from public.match_participants where match_id=past and status='confirmed') p;
 perform private.save_teams(past,0,state,true,'demo','{}');
 update public.matches set status='completed',version=version+1 where id=past;
 end$$;
commit;
