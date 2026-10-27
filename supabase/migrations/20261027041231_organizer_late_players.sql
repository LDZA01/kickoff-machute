create function private.add_participant(p_match uuid,p_name text,p_position text,p_rating numeric default null) returns jsonb language plpgsql security definer set search_path='' as $$declare m public.matches;gid uuid;pid uuid;part uuid;s text;begin
 select * into m from public.matches where id=p_match for update;
 if not private.manages(p_match) then raise exception 'ไม่มีสิทธิ์เพิ่มผู้เล่น';end if;
 if m.status not in ('open','closed') then raise exception 'แมตช์นี้เพิ่มผู้เล่นไม่ได้';end if;
 perform private.limit_hit('late:'||auth.uid(),50,3600);
 insert into public.guest_identities(token_hash) values(encode(extensions.digest(extensions.gen_random_bytes(32),'sha256'),'hex')) returning id into gid;
 insert into public.players(guest_identity_id,display_name,preferred_position,overall_rating) values(gid,trim(p_name),p_position,p_rating) returning id into pid;
 s=case when (select count(*) from public.match_participants where match_id=p_match and status='confirmed')<m.capacity then 'confirmed' else 'waitlisted' end;
 insert into public.match_participants(match_id,player_id,guest_identity_id,status) values(p_match,pid,gid,s) returning id into part;
 update public.matches set version=version+1 where id=p_match;return jsonb_build_object('id',part,'status',s);end$$;
revoke all on function private.add_participant(uuid,text,text,numeric) from public;
grant execute on function private.add_participant(uuid,text,text,numeric) to authenticated;
create function public.add_participant(p_match uuid,p_name text,p_position text,p_rating numeric default null) returns jsonb language sql security invoker set search_path='' as $$select private.add_participant(p_match,p_name,p_position,p_rating)$$;
revoke all on function public.add_participant(uuid,text,text,numeric) from public;
grant execute on function public.add_participant(uuid,text,text,numeric) to authenticated;
