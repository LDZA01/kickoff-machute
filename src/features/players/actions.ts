'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser } from '@/lib/auth';
import { rpc } from '@/lib/data';
import { profileSchema } from '@/lib/validation/schemas';
export async function updatePlayer(id: string, input: unknown) {
  await requireUser();
  await rpc('update_player', { p_player: z.uuid().parse(id), p_data: profileSchema.parse(input) });
  revalidatePath(`/players/${id}`);
}
export async function groupRating(group: string, player: string, rating: number) {
  await requireUser();
  await rpc('group_rating', {
    p_group: z.uuid().parse(group),
    p_player: z.uuid().parse(player),
    p_rating: z.number().min(1).max(10).parse(rating),
  });
}
