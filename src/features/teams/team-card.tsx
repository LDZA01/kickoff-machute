'use client';
import { Select } from '@/components/ui/select';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Lock, LockOpen } from 'lucide-react';
import type { Participant, Assignment, Team } from '@/types/domain';
import { useLocale } from '@/components/shared/locale';
import { initials } from '@/lib/utils';
export function PlayerTile({
  player,
  assignment,
  teams,
  editable,
  onMove,
  onLock,
  onSelect,
  selected,
}: {
  player: Participant;
  assignment: Assignment;
  teams: Team[];
  editable: boolean;
  onMove: (id: string, team: number) => void;
  onLock: (id: string) => void;
  onSelect: (id: string) => void;
  selected: boolean;
}) {
  const { t } = useLocale();
  const locked = assignment.is_locked || teams[assignment.team_index].is_locked;
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: player.id,
    disabled: !editable || locked,
  });
  return (
    <div
      ref={setNodeRef}
      className={`draggable ${locked ? 'locked' : ''}`}
      style={{
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.45 : 1,
        outline: selected ? '2px solid var(--accent)' : undefined,
      }}
    >
      {editable && (
        <button
          className="drag-handle player-drag-handle"
          {...attributes}
          {...listeners}
          aria-label={`${t('ลาก', 'Drag')} ${player.display_name}`}
          disabled={locked}
        >
          <GripVertical size={15} />
        </button>
      )}
      <button
        className="avatar"
        disabled={!editable || locked}
        onClick={() => onSelect(player.id)}
        aria-label={t(
          `เลือก ${player.display_name} เพื่อสลับ`,
          `Select ${player.display_name} to swap`,
        )}
      >
        {initials(player.display_name)}
      </button>
      <div className="player-name">
        <strong>{player.display_name}</strong>
        <small>
          {player.preferred_position} · {player.overall_rating ?? '5.5*'}
        </small>
      </div>
      {editable && (
        <>
          <Select
            className="tiny-select"
            aria-label={t(
              `ย้าย ${player.display_name} ไปทีม`,
              `Move ${player.display_name} to team`,
            )}
            disabled={locked}
            value={assignment.team_index}
            onValueChange={(nextValue) => onMove(player.id, Number(nextValue))}
            options={[
              ...teams.map((team, i) => ({ value: i, label: team.name, disabled: team.is_locked })),
            ]}
          />
          <button
            className="drag-handle player-lock-toggle"
            onClick={() => onLock(player.id)}
            aria-label={t('ล็อก / ปลดล็อกผู้เล่น', 'Lock / unlock player')}
            disabled={teams[assignment.team_index].is_locked}
          >
            {assignment.is_locked ? <Lock size={14} className="accent" /> : <LockOpen size={14} />}
          </button>
        </>
      )}
    </div>
  );
}
export function TeamCard({
  index,
  team,
  assignments,
  players,
  teams,
  editable,
  onTeam,
  onMove,
  onLock,
  onSelect,
  selected,
}: {
  index: number;
  team: Team;
  assignments: Assignment[];
  players: Participant[];
  teams: Team[];
  editable: boolean;
  onTeam: (i: number, patch: Partial<Team>) => void;
  onMove: (id: string, team: number) => void;
  onLock: (id: string) => void;
  onSelect: (id: string) => void;
  selected: string | null;
}) {
  const { t } = useLocale();
  const { setNodeRef, isOver } = useDroppable({
    id: `team-${index}`,
    disabled: !editable || team.is_locked,
  });
  const total = assignments.reduce(
    (sum, a) => sum + (players.find((p) => p.id === a.participant_id)?.overall_rating ?? 5.5),
    0,
  );
  return (
    <section
      ref={setNodeRef}
      className={`card team-card ${isOver ? 'over' : ''}`}
      style={{ '--team-color': team.color } as React.CSSProperties}
    >
      <div className="team-header">
        {editable ? (
          <input
            className="team-name-input"
            aria-label={t('ชื่อทีม', 'Team name')}
            maxLength={40}
            value={team.name}
            onChange={(e) => onTeam(index, { name: e.target.value })}
          />
        ) : (
          <h2 className="display text-2xl m-0" style={{ color: team.color }}>
            {team.name}
          </h2>
        )}
        {editable && (
          <div className="team-controls">
            <input
              type="color"
              aria-label={t('สีทีม', 'Team color')}
              value={team.color}
              onChange={(e) => onTeam(index, { color: e.target.value })}
            />
            <button
              onClick={() => onTeam(index, { is_locked: !team.is_locked })}
              aria-label={t('ล็อกทีม', 'Lock team')}
            >
              {team.is_locked ? <Lock size={17} className="accent" /> : <LockOpen size={17} />}
            </button>
          </div>
        )}
      </div>
      <div className="flex justify-between hint mb-4">
        <span>
          {assignments.length} {t('คน', 'players')}
        </span>
        <span>
          AVG{' '}
          <b style={{ color: team.color }}>
            {assignments.length ? (total / assignments.length).toFixed(2) : '—'}
          </b>{' '}
          · Σ {total.toFixed(1)}
        </span>
      </div>
      <div className="actions mb-3">
        {(['GK', 'DEF', 'MID', 'FWD'] as const).map((pos) => (
          <span className="badge" key={pos}>
            {pos}{' '}
            {
              assignments.filter(
                (a) => players.find((p) => p.id === a.participant_id)?.preferred_position === pos,
              ).length
            }
          </span>
        ))}
      </div>
      {assignments.map((a) => {
        const player = players.find((p) => p.id === a.participant_id);
        return player ? (
          <PlayerTile
            key={a.participant_id}
            player={player}
            assignment={a}
            teams={teams}
            editable={editable}
            onMove={onMove}
            onLock={onLock}
            onSelect={onSelect}
            selected={selected === player.id}
          />
        ) : null;
      })}
      {!assignments.length && (
        <p className="hint py-8 text-center">{t('ลากผู้เล่นมาที่นี่', 'Drop players here')}</p>
      )}
    </section>
  );
}
