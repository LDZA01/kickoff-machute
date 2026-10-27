import 'server-only';
import { serverClient } from './supabase/server';
import { guestToken } from './auth';
import type { Lobby, Match, Group, Player } from '@/types/domain';
export async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const sb = await serverClient();
  const { data, error } = await sb.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}
export async function getLobby(id: string) {
  return rpc<Lobby | null>('match_lobby', { p_match: id, p_token: await guestToken() });
}
export async function getDashboard() {
  return rpc<{ matches: Match[]; groups: Group[]; player: Player | null }>('my_dashboard');
}
