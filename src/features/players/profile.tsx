'use client';
import { Select } from '@/components/ui/select';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/components/shared/locale';
import { initials, dateTime } from '@/lib/utils';
import type { Player } from '@/types/domain';
import { updatePlayer } from './actions';
export interface PlayerData {
  player: Player;
  can_edit: boolean;
  attended: number;
  history: { id: string; title: string; starts_at: string; team_name: string | null }[];
}
export function Profile({ data }: { data: PlayerData }) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  const [pending, start] = useTransition();
  const p = data.player;
  return (
    <div className="container page max-w-4xl">
      <p className="eyebrow">PLAYER CARD / MACHUTE</p>
      <div className="page-heading">
        <div className="profile-header">
          <span className="avatar">{initials(p.display_name)}</span>
          <div>
            <h1>{p.display_name}</h1>
            <p className="muted mb-0">
              {p.preferred_position}
              {p.secondary_position ? ` / ${p.secondary_position}` : ''}
            </p>
          </div>
        </div>
        {data.can_edit && (
          <Button variant="outline" onClick={() => setEdit(!edit)}>
            {edit ? t('กลับ', 'Back') : t('แก้ไขโปรไฟล์', 'Edit profile')}
          </Button>
        )}
      </div>
      {edit ? (
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const num = (key: string) => (f.get(key) ? Number(f.get(key)) : null);
            start(async () => {
              try {
                await updatePlayer(p.id, {
                  display_name: String(f.get('display_name')),
                  preferred_position: String(f.get('preferred_position')),
                  secondary_position: f.get('secondary_position') || null,
                  overall_rating: num('overall_rating'),
                  attack_rating: num('attack_rating'),
                  defense_rating: num('defense_rating'),
                  passing_rating: num('passing_rating'),
                  stamina_rating: num('stamina_rating'),
                  preferred_foot: f.get('preferred_foot') || null,
                });
                toast.success(t('บันทึกแล้ว', 'Saved'));
                setEdit(false);
                router.refresh();
              } catch (e) {
                toast.error((e as Error).message);
              }
            });
          }}
        >
          <div className="field">
            <label htmlFor="p-name">{t('ชื่อเล่น', 'Nickname')}</label>
            <input
              id="p-name"
              name="display_name"
              defaultValue={p.display_name}
              required
              maxLength={40}
            />
          </div>
          <div className="grid-2">
            {['preferred_position', 'secondary_position'].map((key, i) => (
              <div className="field" key={key}>
                <label htmlFor={key}>
                  {i
                    ? t('ตำแหน่งรอง', 'Secondary position')
                    : t('ตำแหน่งหลัก', 'Preferred position')}
                </label>
                <Select
                  id={key}
                  name={key}
                  defaultValue={i ? (p.secondary_position ?? '') : p.preferred_position}
                  options={[
                    ...(i ? [{ value: '', label: '—' }] : []),
                    ...['GK', 'DEF', 'MID', 'FWD'].map((pos) => ({ value: pos, label: pos })),
                  ]}
                />
              </div>
            ))}
            {(
              [
                'overall_rating',
                'attack_rating',
                'defense_rating',
                'passing_rating',
                'stamina_rating',
              ] as const
            ).map((key, i) => (
              <div className="field" key={key}>
                <label htmlFor={key}>
                  {t(
                    ['รวม', 'เกมรุก', 'เกมรับ', 'การส่งบอล', 'ความอึด'][i],
                    ['Overall', 'Attack', 'Defense', 'Passing', 'Stamina'][i],
                  )}{' '}
                  (1–10)
                </label>
                <input
                  id={key}
                  name={key}
                  type="number"
                  min={1}
                  max={10}
                  step={0.5}
                  defaultValue={p[key] ?? ''}
                />
              </div>
            ))}
            <div className="field">
              <label htmlFor="foot">{t('เท้าถนัด', 'Preferred foot')}</label>
              <Select
                id="foot"
                name="preferred_foot"
                defaultValue={p.preferred_foot ?? ''}
                options={[
                  { value: '', label: '—' },
                  { value: 'right', label: t('ขวา', 'Right') },
                  { value: 'left', label: t('ซ้าย', 'Left') },
                  { value: 'both', label: t('ทั้งสองข้าง', 'Both') },
                ]}
              />
            </div>
          </div>
          <Button disabled={pending}>{t('บันทึกโปรไฟล์', 'Save profile')}</Button>
        </form>
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat">
              <small>{t('ทักษะโดยรวม', 'Overall skill')}</small>
              <strong className="accent">
                {p.overall_rating ?? '—'}
                <span className="text-base muted"> / 10</span>
              </strong>
            </div>
            <div className="stat">
              <small>{t('ลงสนามแล้ว', 'Matches attended')}</small>
              <strong>{data.attended}</strong>
            </div>
            <div className="stat">
              <small>{t('เท้าถนัด', 'Preferred foot')}</small>
              <strong className="text-2xl!">{p.preferred_foot ?? '—'}</strong>
            </div>
          </div>
          <div className="card grid-2">
            {(['attack_rating', 'defense_rating', 'passing_rating', 'stamina_rating'] as const).map(
              (key, i) => (
                <div key={key}>
                  <div className="flex justify-between">
                    <span className="hint">
                      {t(
                        ['เกมรุก', 'เกมรับ', 'การส่งบอล', 'ความอึด'][i],
                        ['Attack', 'Defense', 'Passing', 'Stamina'][i],
                      )}
                    </span>
                    <b className="accent">{p[key] ?? '—'}</b>
                  </div>
                  <div className="progress">
                    <span style={{ width: `${(p[key] ?? 0) * 10}%` }} />
                  </div>
                </div>
              ),
            )}
          </div>
        </>
      )}
      <section className="mt-10">
        <h2 className="text-xl">{t('ประวัติทีมและแมตช์', 'Match & team history')}</h2>
        {data.history.length ? (
          <div className="card">
            {data.history.map((h) => (
              <Link className="player-row" href={`/matches/${h.id}`} key={h.id}>
                <div className="player-name">
                  <strong>{h.title}</strong>
                  <small>{dateTime(h.starts_at, locale)}</small>
                </div>
                <span className="badge">{h.team_name ?? '—'}</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="muted">{t('ยังไม่มีประวัติ', 'No match history yet.')}</p>
        )}
      </section>
    </div>
  );
}
