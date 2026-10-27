'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { matchSchema, joinSchema, teamStateSchema } from '@/lib/validation/schemas';
import { rpc } from '@/lib/data';
import { guestToken, requireUser } from '@/lib/auth';
import { generateTeams, metrics, type GenerateInput } from '@/features/teams/engine';
import { getLobby } from '@/lib/data';
import type { GenerationSettings } from '@/features/teams/types';
import type { TeamState, Mode } from '@/types/domain';
export async function createMatch(input: unknown) {
  await requireUser();
  const data = matchSchema.parse(input);
  const id = await rpc<string>('create_match', { p_data: data });
  revalidatePath('/dashboard');
  return id;
}
export async function joinMatch(matchId: string, input: unknown) {
  const data = joinSchema.parse(input);
  return rpc<{ id: string; status: string }>('join_match', {
    p_match: z.uuid().parse(matchId),
    p_token: await guestToken(true),
    p_name: data.display_name,
    p_position: data.preferred_position,
    p_rating: data.overall_rating,
  });
}
export async function cancelParticipant(matchId: string, id: string) {
  await rpc('cancel_participant', {
    p_match: z.uuid().parse(matchId),
    p_participant: z.uuid().parse(id),
    p_token: await guestToken(),
  });
  revalidatePath(`/matches/${matchId}`);
}
export async function updateMatch(id: string, version: number, input: unknown) {
  await requireUser();
  const parsed = z
    .object({
      status: z.enum(['draft', 'open', 'closed', 'completed', 'cancelled']).optional(),
      title: z.string().min(3).max(100).optional(),
      description: z.string().max(2000).optional(),
      organizer_notes: z.string().max(2000).optional(),
      location_name: z.string().min(2).max(150).optional(),
      location_url: z
        .union([z.literal(''), z.url().refine((v) => /^https?:\/\//.test(v))])
        .optional(),
      starts_at: z.iso.datetime({ offset: true }).optional(),
      capacity: z.number().int().min(2).max(100).optional(),
    })
    .parse(input);
  await rpc('update_match', { p_match: z.uuid().parse(id), p_version: version, p_data: parsed });
  revalidatePath(`/matches/${id}`);
}
export async function proposeTeams(
  id: string,
  settings: GenerationSettings & { preserve: boolean; state: TeamState },
) {
  await requireUser();
  const lobby = await getLobby(id);
  if (!lobby?.can_manage) throw new Error('ไม่มีสิทธิ์จัดทีม / Not authorized');
  const parsed = z
    .object({
      teamCount: z.number().int().min(2).max(10),
      teamSize: z.number().int().min(1).max(20),
      mode: z.enum(['random', 'skill', 'position', 'advanced']),
      seed: z.number().int(),
      preserve: z.boolean(),
      bench: z.boolean(),
      selectedIds: z.array(z.uuid()).max(100),
      requireGoalkeepers: z.boolean(),
      state: teamStateSchema,
      together: z
        .array(z.tuple([z.uuid(), z.uuid()]))
        .max(50)
        .optional(),
      apart: z
        .array(z.tuple([z.uuid(), z.uuid()]))
        .max(50)
        .optional(),
    })
    .parse(settings);
  for (const a of parsed.state.assignments)
    if (
      (a.is_locked || parsed.state.teams[a.team_index]?.is_locked) &&
      lobby.participants.some((p) => p.id === a.participant_id && p.status === 'confirmed') &&
      !parsed.selectedIds.includes(a.participant_id)
    )
      throw new Error('ปลดล็อกผู้เล่นก่อนนำออกจากการจัดทีม / Unlock players before excluding them');
  const input: GenerateInput = {
    players: lobby.participants.filter(
      (p) => p.status === 'confirmed' && parsed.selectedIds.includes(p.id),
    ),
    ...parsed,
    previous: parsed.state,
  };
  return generateTeams(input);
}
export async function saveTeams(
  id: string,
  version: number,
  state: TeamState,
  publish: boolean,
  mode: Mode | 'manual',
) {
  await requireUser();
  teamStateSchema.parse(state);
  const lobby = await getLobby(id);
  if (!lobby?.can_manage) throw new Error('ไม่มีสิทธิ์จัดทีม');
  const quality = metrics(
    {
      players: lobby.participants.filter((p) => p.status === 'confirmed'),
      teamCount: state.teams.length,
      teamSize: lobby.match.players_per_team,
      mode: mode === 'manual' ? 'advanced' : mode,
      seed: 0,
      previous: lobby.team_state,
    },
    state,
  );
  return rpc<{ version: number }>('save_teams', {
    p_match: id,
    p_version: version,
    p_state: state,
    p_publish: publish,
    p_mode: mode,
    p_metrics: quality,
  });
}
export async function promoteParticipant(id: string, participant: string) {
  await requireUser();
  await rpc('promote_participant', { p_match: id, p_participant: participant });
  revalidatePath(`/matches/${id}`);
}
export async function editParticipant(match: string, participant: string, input: unknown) {
  const data = joinSchema.parse(input);
  await rpc('edit_participant', {
    p_match: z.uuid().parse(match),
    p_participant: z.uuid().parse(participant),
    p_name: data.display_name,
    p_position: data.preferred_position,
    p_rating: data.overall_rating,
    p_token: await guestToken(),
  });
  revalidatePath(`/matches/${match}`);
}
export async function addParticipant(match: string, input: unknown) {
  await requireUser();
  const data = joinSchema.parse(input);
  await rpc('add_participant', {
    p_match: z.uuid().parse(match),
    p_name: data.display_name,
    p_position: data.preferred_position,
    p_rating: data.overall_rating,
  });
  revalidatePath(`/matches/${match}`);
}
