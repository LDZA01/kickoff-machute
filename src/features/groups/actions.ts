'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { rpc } from '@/lib/data';
import { groupSchema } from '@/lib/validation/schemas';
export async function createGroup(input: unknown) {
  await requireUser();
  return rpc<string>('create_group', { p_data: groupSchema.parse(input) });
}
export async function updateGroup(id: string, input: unknown) {
  await requireUser();
  await rpc('update_group', { p_group: z.uuid().parse(id), p_data: groupSchema.parse(input) });
  revalidatePath(`/groups/${id}`);
}
export async function redeemInvite(token: string) {
  await requireUser();
  return rpc<string>('redeem_invite', { p_token: z.uuid().parse(token) });
}
export async function memberRole(group: string, user: string, role: string) {
  await requireUser();
  await rpc('member_role', {
    p_group: z.uuid().parse(group),
    p_user: z.uuid().parse(user),
    p_role: z.enum(['admin', 'member']).parse(role),
  });
  revalidatePath(`/groups/${group}`);
}
export async function createTemplate(group: string, input: unknown) {
  await requireUser();
  const data = z
    .object({
      title: z.string().min(3).max(100),
      location_name: z.string().min(2).max(150),
      weekday: z.number().int().min(0).max(6),
      local_time: z.string().regex(/^\d{2}:\d{2}$/),
      timezone: z.string().default('Asia/Bangkok'),
      capacity: z.number().int().min(2).max(100),
      players_per_team: z.number().int().min(2).max(20),
      team_count: z.number().int().min(2).max(10),
    })
    .parse(input);
  await rpc('create_template', { p_group: z.uuid().parse(group), p_data: data });
  revalidatePath(`/groups/${group}`);
}
export async function createSession(template: string, date: string) {
  await requireUser();
  return rpc<string>('session_from_template', {
    p_template: z.uuid().parse(template),
    p_date: z.iso.date().parse(date),
  });
}
export async function uploadGroupAvatar(group: string, form: FormData) {
  await requireUser();
  z.uuid().parse(group);
  const file = form.get('avatar');
  if (
    !(file instanceof File) ||
    file.size > 800000 ||
    !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
  )
    throw new Error('ใช้ PNG, JPEG หรือ WebP ไม่เกิน 800 KB / Use PNG, JPEG or WebP, max 800 KB');
  const { serverClient } = await import('@/lib/supabase/server');
  const { randomUUID } = await import('node:crypto');
  const sb = await serverClient();
  const extension = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[file.type];
  const path = `${group}/${randomUUID()}.${extension}`;
  const { error } = await sb.storage
    .from('kickoff-group-avatars')
    .upload(path, await file.arrayBuffer(), { contentType: file.type, upsert: false });
  if (error) throw new Error('อัปโหลดรูปไม่สำเร็จ / Upload failed');
  try {
    await rpc('update_group_avatar', { p_group: group, p_path: path });
  } catch (e) {
    await sb.storage.from('kickoff-group-avatars').remove([path]);
    throw e;
  }
  revalidatePath(`/groups/${group}`);
}
