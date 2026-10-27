'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/components/shared/locale';
export default function Join() {
  const { t } = useLocale();
  const router = useRouter();
  const [error, setError] = useState('');
  return (
    <div className="container page max-w-xl">
      <p className="eyebrow">FIND YOUR GAME</p>
      <h1>{t('มีลิงก์นัดเตะแล้ว?', 'Got an invitation?')}</h1>
      <p className="muted">
        {t(
          'วางลิงก์ที่เพื่อนส่งมา แล้วเจอกันที่สนาม',
          'Paste the link your friend shared. See you on the pitch.',
        )}
      </p>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          const v = String(new FormData(e.currentTarget).get('link')).trim();
          const id = v.match(
            /(?:matches\/)?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i,
          )?.[1];
          if (!id) {
            setError(t('ลิงก์ไม่ถูกต้อง', 'Invalid invitation link'));
            return;
          }
          router.push(`/matches/${id}`);
        }}
      >
        <div className="field">
          <label htmlFor="link">{t('ลิงก์หรือรหัสแมตช์', 'Match link or ID')}</label>
          <input name="link" id="link" required placeholder="https://…/matches/…" />
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <Button className="w-full">{t('เปิดแมตช์', 'Open match')}</Button>
      </form>
    </div>
  );
}
