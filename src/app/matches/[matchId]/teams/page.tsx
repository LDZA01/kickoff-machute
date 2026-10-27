import { notFound } from 'next/navigation';
import { getLobby } from '@/lib/data';
import { TeamManager } from '@/features/teams/team-manager';
export default async function Teams({ params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params;
  const data = await getLobby(matchId);
  if (!data) notFound();
  return <TeamManager lobby={data} />;
}
