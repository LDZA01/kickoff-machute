import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { getLobby, getDashboard } from '@/lib/data';
import { MatchForm } from '@/features/matches/match-form';
import { Text } from '@/components/shared/locale';
export default async function Edit({ params }: { params: Promise<{ matchId: string }> }) {
  await requireUser();
  const { matchId } = await params;
  const data = await getLobby(matchId);
  if (!data?.can_manage) notFound();
  const dash = await getDashboard();
  return (
    <div className="container page">
      <div className="page-heading">
        <h1>
          <Text th="แก้ไขแมตช์" en="Edit match" />
        </h1>
      </div>
      <MatchForm match={data.match} notes={data.organizer_notes} groups={dash.groups} />
    </div>
  );
}
