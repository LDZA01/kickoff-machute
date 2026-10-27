'use client';
import { Select } from '@/components/ui/select';
import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/components/shared/locale';
import { joinMatch } from '@/features/matches/actions';
import type { Lobby } from '@/types/domain';
export function JoinForm({ lobby }: { lobby: Lobby }) {
  const { t } = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [mine] = useState(lobby.participants.find((p) => p.mine));
  const full = lobby.match.confirmed_count >= lobby.match.capacity;
  return (
    <div className="container page max-w-xl">
      <Link className="hint" href={`/matches/${lobby.match.id}`}>
        ← {t('กลับไปที่แมตช์', 'Back to match')}
      </Link>
      <div className="mt-8 mb-6">
        <p className="eyebrow">YOU’RE INVITED</p>
        <h1 className="text-3xl">{lobby.match.title}</h1>
        <p className="muted">
          {t('กรอกชื่อเล่น แล้วพร้อมลงสนาม', 'Your nickname. That’s all we need.')}
        </p>
      </div>
      {mine ? (
        <div className="card">
          <h2>{t('คุณอยู่ในรายชื่อแล้ว', 'You’re already on the list')}</h2>
          <p>{mine.display_name}</p>
          <Button asChild>
            <Link href={`/matches/${lobby.match.id}`}>{t('ดูแมตช์ของคุณ', 'View your match')}</Link>
          </Button>
        </div>
      ) : (
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () => {
              try {
                await joinMatch(lobby.match.id, {
                  display_name: String(f.get('name')),
                  preferred_position: String(f.get('position')),
                  overall_rating: f.get('rating') ? Number(f.get('rating')) : null,
                });
                router.push(`/matches/${lobby.match.id}`);
                router.refresh();
              } catch (e) {
                setError((e as Error).message);
              }
            });
          }}
        >
          <div className="field">
            <label htmlFor="name">{t('ชื่อเล่น *', 'Nickname *')}</label>
            <input
              name="name"
              id="name"
              required
              maxLength={40}
              autoComplete="nickname"
              placeholder={t('เพื่อนเรียกคุณว่าอะไร?', 'What do your friends call you?')}
              autoFocus
            />
          </div>
          <div className="field">
            <label htmlFor="position">{t('ตำแหน่งที่ชอบ', 'Preferred position')}</label>
            <Select
              name="position"
              id="position"
              defaultValue="MID"
              options={[
                { value: 'GK', label: <>{t('ผู้รักษาประตู', 'Goalkeeper')}· GK</> },
                { value: 'DEF', label: <>{t('กองหลัง', 'Defender')}· DEF</> },
                { value: 'MID', label: <>{t('กองกลาง', 'Midfielder')}· MID</> },
                { value: 'FWD', label: <>{t('กองหน้า', 'Forward')}· FWD</> },
              ]}
            />
          </div>
          <details className="mb-5">
            <summary className="hint cursor-pointer py-3">
              {t('เรตติ้งตัวเอง (ไม่บังคับ)', 'Self rating (optional)')}
            </summary>
            <label htmlFor="rating" className="mt-3">
              {t('ทักษะโดยรวม 1–10', 'Overall skill, 1–10')}
            </label>
            <input
              id="rating"
              name="rating"
              type="number"
              min={1}
              max={10}
              step={0.5}
              placeholder="5.5"
            />
            <p className="hint">
              {t(
                'ไม่แน่ใจ? เว้นว่างได้ ระบบใช้ค่ากลาง 5.5',
                'Not sure? Leave blank. We use a neutral 5.5.',
              )}
            </p>
          </details>
          {full && (
            <p className="notice">
              {t(
                'แมตช์เต็มแล้ว คุณจะอยู่ในรายชื่อสำรอง',
                'This match is full. You’ll join the waiting list.',
              )}
            </p>
          )}
          {error && (
            <p className="notice error" role="alert">
              {error}
            </p>
          )}
          <Button className="w-full" disabled={pending || lobby.match.status !== 'open'}>
            {pending
              ? t('กำลังลงชื่อ…', 'Joining…')
              : full
                ? t('เข้ารายชื่อสำรอง', 'Join waiting list')
                : t('ลงชื่อเลย', 'I’m in')}
            <ArrowUpRight size={18} />
          </Button>
          <p className="hint flex gap-2 mt-5 mb-0">
            <ShieldCheck size={17} className="shrink-0 accent" />
            {t(
              'ไม่ต้องสมัครสมาชิก เก็บคุกกี้อุปกรณ์นี้ไว้เพื่อจัดการการเข้าร่วมของคุณ',
              'No account needed. Keep this device’s cookie to manage your spot.',
            )}
          </p>
        </form>
      )}
    </div>
  );
}
