import Link from 'next/link';
import { CalendarDays, MapPin, ArrowUpRight } from 'lucide-react';
import { Text, Status } from '@/components/shared/locale';
import { dateTime } from '@/lib/utils';
import type { Match } from '@/types/domain';
export function MatchCard({ match: m }: { match: Match }) {
  return (
    <Link href={`/matches/${m.id}`} className="card match-card">
      <div className="flex justify-between">
        <Status
          value={m.status === 'open' && m.confirmed_count >= m.capacity ? 'full' : m.status}
        />
        <ArrowUpRight size={19} className="muted" />
      </div>
      <h3>{m.title}</h3>
      <div className="meta">
        <CalendarDays size={15} />
        {dateTime(m.starts_at)}
      </div>
      <div className="meta">
        <MapPin size={15} />
        {m.location_name}
      </div>
      <div className="progress">
        <span style={{ width: `${Math.min(100, (m.confirmed_count / m.capacity) * 100)}%` }} />
      </div>
      <div className="match-card-bottom">
        <span className="text-sm">
          <b className="accent">{m.confirmed_count}</b>
          <span className="muted">
            {' '}
            / {m.capacity} <Text th="คน" en="players" />
          </span>
        </span>
        <span className="hint">
          {m.team_count ?? 2} <Text th="ทีม" en="teams" />
        </span>
      </div>
    </Link>
  );
}
