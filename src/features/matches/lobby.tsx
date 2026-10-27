'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState, useTransition } from 'react';
import {
  CalendarDays,
  MapPin,
  Users,
  ArrowUpRight,
  Shuffle,
  Trash2,
  RefreshCw,
  Wifi,
  PenLine,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import type { Lobby as LobbyData, Participant } from '@/types/domain';
import { Button } from '@/components/ui/button';
import { Confirm } from '@/components/shared/feedback';
import { Share } from '@/components/shared/share';
import { useLocale, Status } from '@/components/shared/locale';
import { browserClient } from '@/lib/supabase/client';
import { initials, dateTime } from '@/lib/utils';
import { cancelParticipant, updateMatch, promoteParticipant } from './actions';
import { LateParticipant } from '@/features/participants/late-participant';
import { EditParticipant } from '@/features/participants/edit-participant';
import { ExportPanel } from '@/features/export/export-panel';
export function useMatchRefresh(id: string) {
  const router = useRouter();
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    const sb = browserClient();
    let timeout: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => router.refresh(), 250);
    };
    const events = new EventSource(`/api/matches/${id}/events`);
    let lastVersion: string | undefined;
    events.onopen = () => setConnected(true);
    events.onerror = () => setConnected(false);
    events.onmessage = (e) => {
      if (lastVersion !== undefined && lastVersion !== e.data) refresh();
      lastVersion = e.data;
    };
    const channel = sb
      .channel(`match:${id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'match_events', filter: `match_id=eq.${id}` },
        refresh,
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') refresh();
      });
    const visible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', visible);
    const fallback = setInterval(refresh, 30000);
    return () => {
      events.close();
      clearInterval(fallback);
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange', visible);
      void sb.removeChannel(channel);
    };
  }, [id, router]);
  return connected;
}
export function Lobby({ data }: { data: LobbyData }) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const connected = useMatchRefresh(data.match.id);
  const [busy, start] = useTransition();
  const m = data.match;
  const confirmed = data.participants.filter((p) => p.status === 'confirmed'),
    waiting = data.participants.filter((p) => p.status === 'waitlisted');
  const mine = data.participants.find((p) => p.mine);
  const run = useCallback(
    (f: () => Promise<void>) =>
      start(async () => {
        try {
          await f();
          router.refresh();
        } catch (e) {
          toast.error((e as Error).message);
        }
      }),
    [router],
  );
  const row = (p: Participant) => (
    <div className="player-row" key={p.id}>
      <Link href={`/players/${p.player_id}`} className="avatar">
        {initials(p.display_name)}
      </Link>
      <Link href={`/players/${p.player_id}`} className="player-name">
        <strong>
          {p.display_name} {p.mine && <span className="accent text-xs">({t('คุณ', 'you')})</span>}
        </strong>
        <small>
          {p.preferred_position}
          {data.can_manage && p.overall_rating !== null ? ` · ${p.overall_rating}/10` : ''}
        </small>
      </Link>
      {(data.can_manage || p.mine) && (
        <EditParticipant match={m.id} player={p} groupId={m.group_id} canManage={data.can_manage} />
      )}
      {data.can_manage && (
        <div className="actions">
          {p.status === 'waitlisted' && confirmed.length < m.capacity && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => run(() => promoteParticipant(m.id, p.id))}
            >
              {t('เลื่อนขึ้น', 'Promote')}
            </Button>
          )}
          <Confirm
            title={t(`ลบ ${p.display_name} ออกจากแมตช์?`, `Remove ${p.display_name}?`)}
            onConfirm={async () => {
              await cancelParticipant(m.id, p.id);
              router.refresh();
            }}
          >
            <button className="icon-btn" aria-label={t('ลบผู้เล่น', 'Remove player')}>
              <Trash2 size={15} />
            </button>
          </Confirm>
        </div>
      )}
    </div>
  );
  return (
    <div className="container page">
      <div className="flex justify-between items-center mb-5">
        <Link href="/dashboard" className="hint">
          ← {t('แดชบอร์ด', 'Dashboard')}
        </Link>
        <span className="hint flex gap-2 items-center">
          <Wifi size={13} className={connected ? 'accent' : ''} />
          {connected
            ? t('อัปเดตสด', 'Live updates')
            : t('กำลังเชื่อมต่อ · รีเฟรชทุก 30 วินาที', 'Reconnecting · refreshes every 30s')}
        </span>
      </div>
      <div className="lobby-hero">
        <div className="flex justify-between gap-3">
          <Status
            value={m.status === 'open' && confirmed.length >= m.capacity ? 'full' : m.status}
          />
          <span className="hint">MACHUTE / MATCH DAY</span>
        </div>
        <h1>{m.title}</h1>
        <div className="match-meta">
          <span>
            <CalendarDays size={17} />
            {dateTime(m.starts_at, locale)}
          </span>
          {m.location_url ? (
            <a href={m.location_url} target="_blank" rel="noopener noreferrer">
              <MapPin size={17} />
              {m.location_name}
              <ArrowUpRight size={14} />
            </a>
          ) : (
            <span>
              <MapPin size={17} />
              {m.location_name}
            </span>
          )}
          <span>
            <Users size={17} />
            {t('จัดโดย', 'Hosted by')} {m.organizer_name}
          </span>
        </div>
      </div>
      <div className="split">
        <div className="stack">
          <section className="card">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-lg m-0">
                {t('เพื่อนร่วมสนาม', 'The squad')}{' '}
                <span className="accent">{confirmed.length}</span>
                <span className="muted text-sm"> / {m.capacity}</span>
              </h2>
              <span className="badge">{m.players_per_team} A SIDE</span>
            </div>
            {!confirmed.length ? (
              <p className="muted text-sm py-5">
                {t('ยังไม่มีผู้เล่น เป็นคนแรกกันไหม?', 'The pitch is empty. Be the first to join.')}
              </p>
            ) : (
              confirmed.map(row)
            )}
            <div className="progress">
              <span style={{ width: `${(confirmed.length / m.capacity) * 100}%` }} />
            </div>
          </section>
          {waiting.length > 0 && (
            <section className="card">
              <h2 className="text-lg">
                {t('รายชื่อสำรอง', 'Waiting list')} <span className="muted">{waiting.length}</span>
              </h2>
              <p className="hint">
                {t(
                  'เมื่อมีคนยกเลิก คนแรกในคิวจะได้สิทธิ์อัตโนมัติ',
                  'The first in line gets promoted automatically when a spot opens.',
                )}
              </p>
              {waiting.map(row)}
            </section>
          )}
          {m.description && (
            <section className="card">
              <h2 className="text-lg">{t('รายละเอียดแมตช์', 'Match details')}</h2>
              <p className="muted whitespace-pre-wrap text-sm">{m.description}</p>
            </section>
          )}
          {m.teams_published && (
            <section className="card">
              <p className="eyebrow">THE TEAMS ARE IN</p>
              <h2>{t('จัดทีมเรียบร้อยแล้ว', 'Your teams are ready')}</h2>
              <Button asChild>
                <Link href={`/matches/${m.id}/teams`}>
                  {t('ดูทีมและไลน์อัป', 'View teams & lineup')}
                  <ArrowUpRight size={18} />
                </Link>
              </Button>
            </section>
          )}
        </div>
        <aside className="stack content-start">
          <div className="card">
            <p className="eyebrow">SEE YOU ON THE PITCH</p>
            <h2 className="text-2xl">
              {Math.max(0, m.capacity - confirmed.length)}{' '}
              <span className="muted text-base">{t('ที่ว่าง', 'spots left')}</span>
            </h2>
            {mine ? (
              <>
                <div className="notice">
                  <p className="mb-2">
                    {t('คุณอยู่ในรายชื่อแล้ว', 'You’re on the list')}, {mine.display_name}
                  </p>
                  <Status value={mine.status} />
                </div>
                <Confirm
                  title={t('ยกเลิกการเข้าร่วม?', 'Cancel your spot?')}
                  onConfirm={async () => {
                    await cancelParticipant(m.id, mine.id);
                    router.refresh();
                  }}
                >
                  <Button variant="outline" className="w-full">
                    {t('ยกเลิกการเข้าร่วม', 'Cancel participation')}
                  </Button>
                </Confirm>
              </>
            ) : m.status === 'open' ? (
              <Button asChild className="w-full">
                <Link href={`/matches/${m.id}/join`}>
                  {confirmed.length >= m.capacity
                    ? t('เข้ารายชื่อสำรอง', 'Join waiting list')
                    : t('เข้าร่วมแมตช์นี้', 'Count me in')}
                  <ArrowUpRight size={18} />
                </Link>
              </Button>
            ) : (
              <p className="notice">{t('แมตช์นี้ปิดรับสมัครแล้ว', 'Registration is closed')}</p>
            )}
            <div className="mt-6">
              <Share path={`/matches/${m.id}`} title={m.title} />
            </div>
            {m.estimated_cost !== null && (
              <p className="hint mt-4 mb-0">
                {t('ค่าสนามโดยประมาณ', 'Estimated field cost')}: ฿
                {m.estimated_cost.toLocaleString()}
              </p>
            )}
          </div>
          {data.can_manage && (
            <div className="card">
              <p className="eyebrow">CAPTAIN’S CORNER</p>
              <h3>{t('จัดการแมตช์', 'Organizer controls')}</h3>
              <div className="stack">
                {['open', 'closed'].includes(m.status) && <LateParticipant match={m.id} />}
                <Button asChild disabled={!confirmed.length}>
                  <Link href={`/matches/${m.id}/teams`}>
                    <Shuffle size={17} />
                    {t('จัดทีม / จัดการทีม', 'Generate & manage teams')}
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href={`/matches/${m.id}/edit`}>
                    <PenLine size={16} />
                    {t('แก้ไขแมตช์', 'Edit match')}
                  </Link>
                </Button>
                {['open', 'closed', 'draft'].includes(m.status) && (
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      run(() =>
                        updateMatch(m.id, m.version, {
                          status: m.status === 'open' ? 'closed' : 'open',
                        }),
                      )
                    }
                  >
                    {t(
                      m.status === 'open' ? 'ปิดรับสมัคร' : 'เปิดรับสมัคร',
                      m.status === 'open' ? 'Close registration' : 'Open registration',
                    )}
                  </Button>
                )}
                {['open', 'closed'].includes(m.status) && (
                  <Confirm
                    title={t('จบแมตช์นี้?', 'Mark this match completed?')}
                    onConfirm={async () => {
                      await updateMatch(m.id, m.version, { status: 'completed' });
                      router.refresh();
                    }}
                  >
                    <Button variant="outline">{t('จบแมตช์', 'Complete match')}</Button>
                  </Confirm>
                )}
                {!['cancelled', 'completed'].includes(m.status) && (
                  <Confirm
                    title={t('ยกเลิกแมตช์นี้?', 'Cancel this match?')}
                    onConfirm={async () => {
                      await updateMatch(m.id, m.version, { status: 'cancelled' });
                      router.refresh();
                    }}
                  >
                    <Button variant="destructive">{t('ยกเลิกแมตช์', 'Cancel match')}</Button>
                  </Confirm>
                )}
                {data.organizer_notes && (
                  <p className="hint whitespace-pre-wrap">
                    {t('บันทึกส่วนตัว', 'Private notes')}: {data.organizer_notes}
                  </p>
                )}
              </div>
            </div>
          )}
          <ExportPanel lobby={data} invitationOnly />
          <Button variant="ghost" size="sm" onClick={() => router.refresh()}>
            <RefreshCw size={15} />
            {t('รีเฟรชข้อมูล', 'Refresh')}
          </Button>
        </aside>
      </div>
    </div>
  );
}
