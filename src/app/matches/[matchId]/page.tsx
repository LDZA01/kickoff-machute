import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { z } from 'zod';
import { getLobby } from '@/lib/data';
import { Lobby } from '@/features/matches/lobby';
export async function generateMetadata({
  params,
}: {
  params: Promise<{ matchId: string }>;
}): Promise<Metadata> {
  const { matchId } = await params;
  if (!z.uuid().safeParse(matchId).success) return {};
  const data = await getLobby(matchId);
  if (!data || data.match.visibility === 'group')
    return { title: 'Private match', robots: { index: false, follow: false } };
  return {
    title: data.match.title,
    description: `${data.match.location_name} · Join your friends on Machute`,
    robots: { index: false, follow: false },
  };
}
export default async function MatchPage({ params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params;
  if (!z.uuid().safeParse(matchId).success) notFound();
  const data = await getLobby(matchId);
  if (!data) notFound();
  return <Lobby data={data} />;
}
