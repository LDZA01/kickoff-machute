import { notFound } from 'next/navigation';
import { getLobby } from '@/lib/data';
import { JoinForm } from '@/features/participants/join-form';
export default async function Join({ params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params;
  const data = await getLobby(matchId);
  if (!data) notFound();
  return <JoinForm lobby={data} />;
}
