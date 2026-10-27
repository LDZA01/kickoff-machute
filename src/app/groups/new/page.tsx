import { requireUser } from '@/lib/auth';
import { GroupForm } from '@/features/groups/group-form';
import { Text } from '@/components/shared/locale';
export default async function NewGroup() {
  await requireUser();
  return (
    <div className="container page max-w-2xl">
      <p className="eyebrow">BUILD YOUR CLUB</p>
      <h1 className="text-3xl mb-8">
        <Text th="สร้างกลุ่มฟุตบอล" en="Create your football group" />
      </h1>
      <GroupForm />
    </div>
  );
}
