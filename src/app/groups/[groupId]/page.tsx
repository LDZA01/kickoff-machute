import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { serverClient } from '@/lib/supabase/server';
import { rpc } from '@/lib/data';
import { GroupDetail, type GroupDetailData } from '@/features/groups/group-detail';
export default async function GroupPage({ params }: { params: Promise<{ groupId: string }> }) {
  const user = await requireUser();
  const { groupId } = await params;
  const data = await rpc<GroupDetailData | null>('group_detail', { p_group: groupId });
  if (!data) notFound();
  if (data.group.avatar_url) {
    const sb = await serverClient();
    const { data: signed } = await sb.storage
      .from('kickoff-group-avatars')
      .createSignedUrl(data.group.avatar_url, 600);
    data.group.avatar_url = signed?.signedUrl ?? null;
  }
  return <GroupDetail data={data} userId={user.id} />;
}
