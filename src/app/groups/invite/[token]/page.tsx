import { requireUser } from '@/lib/auth';
import { InviteForm } from '@/features/groups/invite-form';
export default async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  await requireUser(`/groups/invite/${token}`);
  return <InviteForm token={token} />;
}
