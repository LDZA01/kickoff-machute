import { notFound } from 'next/navigation';
import { rpc } from '@/lib/data';
import { Profile, type PlayerData } from '@/features/players/profile';
export default async function Player({ params }: { params: Promise<{ playerId: string }> }) {
  const { playerId } = await params;
  const data = await rpc<PlayerData | null>('player_detail', { p_player: playerId });
  if (!data) notFound();
  return <Profile data={data} />;
}
