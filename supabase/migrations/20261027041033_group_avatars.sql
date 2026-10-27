insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('kickoff-group-avatars','kickoff-group-avatars',false,800000,array['image/png','image/jpeg','image/webp']) on conflict(id) do nothing;
create policy kickoff_avatar_read on storage.objects for select to authenticated using(bucket_id='kickoff-group-avatars' and private.is_member((storage.foldername(name))[1]::uuid));
create policy kickoff_avatar_insert on storage.objects for insert to authenticated with check(bucket_id='kickoff-group-avatars' and private.is_admin((storage.foldername(name))[1]::uuid));
create policy kickoff_avatar_delete on storage.objects for delete to authenticated using(bucket_id='kickoff-group-avatars' and private.is_admin((storage.foldername(name))[1]::uuid));
create function private.update_group_avatar(p_group uuid,p_path text) returns jsonb language plpgsql security definer set search_path='' as $$begin
 if not private.is_admin(p_group) then raise exception 'ไม่มีสิทธิ์แก้ไขรูปกลุ่ม';end if;
 if split_part(p_path,'/',1)<>p_group::text or not exists(select 1 from storage.objects where bucket_id='kickoff-group-avatars' and name=p_path) then raise exception 'รูปไม่ถูกต้อง';end if;
 perform private.limit_hit('avatar:'||auth.uid(),20,3600);
 update public.groups set avatar_url=p_path where id=p_group;return jsonb_build_object('ok',true);end$$;
revoke all on function private.update_group_avatar(uuid,text) from public;
grant execute on function private.update_group_avatar(uuid,text) to authenticated;
create function public.update_group_avatar(p_group uuid,p_path text) returns jsonb language sql security invoker set search_path='' as $$select private.update_group_avatar(p_group,p_path)$$;
revoke all on function public.update_group_avatar(uuid,text) from public;
grant execute on function public.update_group_avatar(uuid,text) to authenticated;
