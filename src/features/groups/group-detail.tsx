'use client';
import { Select } from '@/components/ui/select';
import Link from 'next/link';
import Image from 'next/image';
import { AvatarForm } from './avatar-form';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Users, CalendarDays } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Share } from '@/components/shared/share';
import { useLocale } from '@/components/shared/locale';
import { MatchCard } from '@/features/matches/match-card';
import { GroupForm } from './group-form';
import { createSession, createTemplate, memberRole } from './actions';
import type { Group, Match } from '@/types/domain';
import { initials } from '@/lib/utils';
interface Template {
  id: string;
  title: string;
  weekday: number;
  local_time: string;
  location_name: string;
}
export interface GroupDetailData {
  group: Group;
  can_manage: boolean;
  invite: string | null;
  members: { id: string; display_name: string; role: string }[];
  matches: Match[];
  templates: Template[];
}
export function GroupDetail({ data, userId }: { data: GroupDetailData; userId: string }) {
  const { t } = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [tab, setTab] = useState('sessions');
  const days = t(
    'อาทิตย์,จันทร์,อังคาร,พุธ,พฤหัสบดี,ศุกร์,เสาร์',
    'Sunday,Monday,Tuesday,Wednesday,Thursday,Friday,Saturday',
  ).split(',');
  const run = (fn: () => Promise<void>) =>
    start(async () => {
      try {
        await fn();
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  return (
    <div className="container page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR FOOTBALL PEOPLE</p>
          <div className="profile-header">
            <span className="avatar">
              {data.group.avatar_url ? (
                <Image
                  src={data.group.avatar_url}
                  alt={data.group.name}
                  width={90}
                  height={90}
                  unoptimized
                  className="rounded-full object-cover w-full h-full"
                />
              ) : (
                initials(data.group.name)
              )}
            </span>
            <div>
              <h1>{data.group.name}</h1>
              <p className="muted mb-0">{data.group.description}</p>
            </div>
          </div>
        </div>
        {data.can_manage && (
          <Button asChild>
            <Link href="/matches/new">
              <Plus size={17} />
              {t('สร้างแมตช์', 'Create match')}
            </Link>
          </Button>
        )}
      </div>
      <div className="tab-list">
        {[
          ['sessions', 'แมตช์', 'Sessions'],
          ['members', 'สมาชิก', 'Members'],
          ...(data.can_manage ? [['settings', 'ตั้งค่า', 'Settings']] : []),
        ].map((v) => (
          <button key={v[0]} className={tab === v[0] ? 'active' : ''} onClick={() => setTab(v[0])}>
            {t(v[1], v[2])}
          </button>
        ))}
      </div>
      {tab === 'sessions' && (
        <div className="split">
          <div className="stack">
            <h2 className="text-xl">{t('แมตช์ของกลุ่ม', 'Group sessions')}</h2>
            {data.matches.length ? (
              <div className="grid-2">
                {data.matches.map((m) => (
                  <MatchCard key={m.id} match={m} />
                ))}
              </div>
            ) : (
              <div className="empty">
                <CalendarDays className="mx-auto accent mb-4" />
                <h2>{t('ยังไม่มีแมตช์', 'No sessions yet')}</h2>
                <p>{t('สร้างแมตช์แล้วเลือกกลุ่มนี้', 'Create a match and select this group.')}</p>
              </div>
            )}
            <h2 className="text-xl mt-5">{t('เตะประจำสัปดาห์', 'Weekly playbook')}</h2>
            {data.templates.map((tm) => (
              <form
                key={tm.id}
                className="card"
                onSubmit={(e) => {
                  e.preventDefault();
                  const date = String(new FormData(e.currentTarget).get('date'));
                  run(async () => {
                    const id = await createSession(tm.id, date);
                    router.push(`/matches/${id}`);
                  });
                }}
              >
                <h3>{tm.title}</h3>
                <p className="hint">
                  {days[tm.weekday]} · {tm.local_time.slice(0, 5)} · {tm.location_name}
                </p>
                {data.can_manage && (
                  <div className="actions">
                    <div className="flex-1">
                      <label htmlFor={`date-${tm.id}`}>
                        {t('วันที่นัดถัดไป', 'Next session date')}
                      </label>
                      <input id={`date-${tm.id}`} name="date" type="date" required />
                    </div>
                    <Button className="mt-6" disabled={pending}>
                      {t('สร้างนัด', 'Create session')}
                    </Button>
                  </div>
                )}
              </form>
            ))}
          </div>
          <aside className="stack content-start">
            {data.invite && (
              <section className="card">
                <Users className="accent mb-4" />
                <h3>{t('ชวนเพื่อนเข้ากลุ่ม', 'Invite your people')}</h3>
                <Share path={`/groups/invite/${data.invite}`} title={data.group.name} />
              </section>
            )}
            {data.can_manage && (
              <form
                className="card"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  run(async () => {
                    await createTemplate(data.group.id, {
                      title: String(f.get('title')),
                      location_name: String(f.get('location')),
                      weekday: Number(f.get('weekday')),
                      local_time: String(f.get('time')),
                      timezone: 'Asia/Bangkok',
                      capacity: Number(f.get('capacity')),
                      players_per_team: data.group.default_players_per_team,
                      team_count: Number(f.get('teams')),
                    });
                    toast.success(t('บันทึกตารางประจำแล้ว', 'Weekly template saved'));
                  });
                }}
              >
                <h3>{t('สร้างนัดประจำ', 'New weekly template')}</h3>
                <div className="field">
                  <label htmlFor="rt-title">{t('ชื่อแมตช์', 'Match title')}</label>
                  <input id="rt-title" name="title" required minLength={3} maxLength={100} />
                </div>
                <div className="field">
                  <label htmlFor="rt-location">{t('สนาม', 'Pitch')}</label>
                  <input id="rt-location" name="location" required minLength={2} />
                </div>
                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="rt-day">{t('วัน', 'Day')}</label>
                    <Select
                      name="weekday"
                      id="rt-day"
                      defaultValue="4"
                      options={[...days.map((d, i) => ({ value: i, label: d }))]}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="rt-time">{t('เวลา', 'Time')}</label>
                    <input type="time" id="rt-time" name="time" required defaultValue="19:00" />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="rt-cap">{t('จำนวนคน', 'Capacity')}</label>
                    <input
                      type="number"
                      name="capacity"
                      id="rt-cap"
                      defaultValue={15}
                      min={2}
                      max={100}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="rt-teams">{t('ทีม', 'Teams')}</label>
                    <input
                      type="number"
                      name="teams"
                      id="rt-teams"
                      defaultValue={3}
                      min={2}
                      max={10}
                    />
                  </div>
                </div>
                <Button disabled={pending} className="w-full">
                  {t('บันทึกตารางประจำ', 'Save weekly template')}
                </Button>
                <p className="hint mt-4 mb-0">
                  {t(
                    'ไม่ลงชื่อผู้เล่นให้อัตโนมัติ ทุกคนต้องยืนยันแต่ละนัด',
                    'Players opt in to each session. No automatic enrollment.',
                  )}
                </p>
              </form>
            )}
          </aside>
        </div>
      )}
      {tab === 'members' && (
        <div className="card max-w-3xl">
          {data.members.map((m) => (
            <div className="player-row" key={m.id}>
              <span className="avatar">{initials(m.display_name)}</span>
              <div className="player-name">
                <strong>{m.display_name}</strong>
                <small>{m.role}</small>
              </div>
              {data.group.owner_id === userId && m.role !== 'owner' ? (
                <Select
                  aria-label={`Role for ${m.display_name}`}
                  className="max-w-32"
                  value={m.role}
                  onValueChange={(nextValue) =>
                    run(() => memberRole(data.group.id, m.id, nextValue))
                  }
                  options={[
                    { value: 'member', label: t('สมาชิก', 'Member') },
                    { value: 'admin', label: t('ผู้ดูแล', 'Admin') },
                  ]}
                />
              ) : (
                <span className="badge">{m.role}</span>
              )}
            </div>
          ))}
        </div>
      )}
      {tab === 'settings' && data.can_manage && (
        <div className="max-w-2xl">
          <GroupForm group={data.group} />
          <AvatarForm group={data.group.id} />
        </div>
      )}
    </div>
  );
}
