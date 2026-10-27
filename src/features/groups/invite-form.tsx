'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/components/shared/locale';
import { redeemInvite } from './actions';
export function InviteForm({ token }: { token: string }) {
  const { t } = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  return (
    <div className="container page max-w-lg">
      <div className="card">
        <p className="eyebrow">YOU’RE PART OF THE CREW</p>
        <h1>{t('เข้าร่วมกลุ่มฟุตบอล', 'Join this football group')}</h1>
        <p className="muted">
          {t(
            'ยืนยันเพื่อดูแมตช์และนัดประจำของกลุ่ม',
            'Confirm to see the group’s matches and weekly sessions.',
          )}
        </p>
        {error && <p className="notice error">{error}</p>}
        <Button
          disabled={pending}
          onClick={() =>
            start(async () => {
              try {
                const id = await redeemInvite(token);
                router.push(`/groups/${id}`);
              } catch (e) {
                setError((e as Error).message);
              }
            })
          }
        >
          {pending ? t('กำลังเข้าร่วม…', 'Joining…') : t('ยืนยันเข้าร่วมกลุ่ม', 'Join group')}
        </Button>
      </div>
    </div>
  );
}
