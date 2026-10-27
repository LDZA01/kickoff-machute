import Link from 'next/link';
import { Plus, ArrowUpRight, Users } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { getDashboard } from '@/lib/data';
import { Text } from '@/components/shared/locale';
import { Button } from '@/components/ui/button';
import { MatchCard } from '@/features/matches/match-card';
export default async function Dashboard() {
  const user = await requireUser();
  const data = await getDashboard();
  const upcoming = data.matches.filter(
    (m) => !['completed', 'cancelled'].includes(m.status) && new Date(m.starts_at) >= new Date(),
  );
  const recent = data.matches.filter((m) => !upcoming.some((u) => u.id === m.id));
  return (
    <div className="container page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR FOOTBALL HQ</p>
          <h1>
            <Text th="พร้อมลงสนามไหม" en="Ready for the next game" />,{' '}
            {String(user.user_metadata.display_name || 'Captain')}
            <span className="accent">?</span>
          </h1>
          <p className="muted">
            <Text
              th="รวมแก๊ง จัดทีม แล้วไปเตะกัน"
              en="Your people, your matches, all in one place."
            />
          </p>
        </div>
        <div className="actions">
          <Button variant="outline" asChild>
            <Link href="/groups/new">
              <Users size={17} />
              <Text th="สร้างกลุ่ม" en="New group" />
            </Link>
          </Button>
          <Button asChild>
            <Link href="/matches/new">
              <Plus size={18} />
              <Text th="สร้างแมตช์" en="Create match" />
            </Link>
          </Button>
        </div>
      </div>
      <div className="stat-grid">
        {[
          [upcoming.length, 'แมตช์ที่กำลังจะมาถึง', 'Upcoming matches'],
          [data.groups.length, 'กลุ่มฟุตบอลของคุณ', 'Your football groups'],
          [
            data.matches.filter((m) => m.status === 'completed').length,
            'แมตช์ที่จบแล้ว',
            'Completed matches',
          ],
        ].map((v, i) => (
          <div className="stat" key={i}>
            <small>
              <Text th={String(v[1])} en={String(v[2])} />
            </small>
            <strong>{v[0]}</strong>
          </div>
        ))}
      </div>
      <div className="section-heading">
        <h2>
          <Text th="นัดถัดไป" en="UP NEXT" />
        </h2>
        {data.player && (
          <Link href={`/players/${data.player.id}`} className="hint accent">
            <Text th="โปรไฟล์นักเตะของฉัน" en="My player profile" /> ↗
          </Link>
        )}
      </div>
      {upcoming.length ? (
        <div className="grid-3">
          {upcoming.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h2>
            <Text th="สนามกำลังรอคุณอยู่" en="The pitch is waiting." />
          </h2>
          <p>
            <Text
              th="สร้างแมตช์แรก แล้วส่งลิงก์ชวนเพื่อน"
              en="Create your first match and invite your crew."
            />
          </p>
          <Button asChild>
            <Link href="/matches/new">
              <Plus size={17} />
              <Text th="สร้างแมตช์แรก" en="Create first match" />
            </Link>
          </Button>
        </div>
      )}
      <section className="section">
        <div className="section-heading">
          <h2>
            <Text th="แก๊งของคุณ" en="YOUR PEOPLE" />
          </h2>
          <Link href="/groups" className="hint accent">
            <Text th="ดูกลุ่มทั้งหมด" en="All groups" /> ↗
          </Link>
        </div>
        <div className="grid-3">
          {data.groups.map((g) => (
            <Link href={`/groups/${g.id}`} className="card match-card" key={g.id}>
              <Users className="accent mb-4" />
              <h3>{g.name}</h3>
              <p className="hint">{g.description || g.role}</p>
              <ArrowUpRight size={18} />
            </Link>
          ))}
          {!data.groups.length && (
            <Link href="/groups/new" className="card border-dashed flex gap-4 items-center">
              <Plus className="accent" />
              <Text th="สร้างกลุ่มฟุตบอลของคุณ" en="Create your football group" />
            </Link>
          )}
        </div>
      </section>
      {recent.length > 0 && (
        <section>
          <div className="section-heading">
            <h2>
              <Text th="แมตช์ที่ผ่านมา" en="RECENT GAMES" />
            </h2>
          </div>
          <div className="grid-3">
            {recent.map((m) => (
              <MatchCard key={m.id} match={m} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
