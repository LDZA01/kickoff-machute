'use client';
import { useRef } from 'react';
import { initials } from '@/lib/utils';
import type { Assignment, Participant, Team } from '@/types/domain';
export const formations: Record<number, string[]> = {
  5: ['1-2-1', '2-1-1'],
  6: ['2-2-1', '1-3-1'],
  7: ['2-3-1', '3-2-1'],
  8: ['3-3-1', '2-3-2'],
  11: ['4-3-3', '4-4-2', '3-5-2'],
};
export function coordinates(
  index: number,
  count: number,
  formation?: string,
): { x: number; y: number } {
  if (index === 0) return { x: 50, y: 88 };
  const lines = (formation ?? formations[count]?.[0])?.split('-').map(Number);
  if (lines && lines.reduce((s, v) => s + v, 0) === count - 1) {
    let remaining = index - 1;
    for (let row = 0; row < lines.length; row++) {
      if (remaining < lines[row])
        return {
          x: ((remaining + 1) * 100) / (lines[row] + 1),
          y: 68 - row * (48 / Math.max(1, lines.length - 1)),
        };
      remaining -= lines[row];
    }
  }
  const cols = Math.ceil(Math.sqrt(count - 1));
  return {
    x: ((((index - 1) % cols) + 1) * 100) / (cols + 1),
    y: 65 - Math.floor((index - 1) / cols) * 23,
  };
}
export function Pitch({
  players,
  assignments,
  team,
  formation,
  onPosition,
}: {
  players: Participant[];
  assignments: Assignment[];
  team: Team;
  formation?: string;
  onPosition?: (id: string, x: number, y: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const sorted = [...assignments].sort(
    (a, b) =>
      Number(players.find((p) => p.id === b.participant_id)?.preferred_position === 'GK') -
      Number(players.find((p) => p.id === a.participant_id)?.preferred_position === 'GK'),
  );
  return (
    <div className="pitch" ref={ref} aria-label={`${team.name} lineup`}>
      <div className="pitch-lines" />
      <div className="pitch-circle" />
      <div className="pitch-box top" />
      <div className="pitch-box bottom" />
      {sorted.map((a, i) => {
        const p = players.find((p) => p.id === a.participant_id);
        if (!p) return null;
        const pos = coordinates(i, sorted.length, formation);
        return (
          <div
            key={a.participant_id}
            className="pitch-player"
            style={{
              left: `${a.pitch_x ?? pos.x}%`,
              top: `${a.pitch_y ?? pos.y}%`,
              cursor: onPosition ? 'grab' : undefined,
            }}
            tabIndex={onPosition ? 0 : undefined}
            role={onPosition ? 'slider' : undefined}
            aria-valuemin={onPosition ? 8 : undefined}
            aria-valuemax={onPosition ? 92 : undefined}
            aria-valuenow={onPosition ? Math.round(a.pitch_x ?? pos.x) : undefined}
            aria-label={onPosition ? `${p.display_name}: use arrow keys to move` : undefined}
            aria-valuetext={
              onPosition
                ? `${Math.round(a.pitch_x ?? pos.x)}, ${Math.round(a.pitch_y ?? pos.y)}`
                : undefined
            }
            onKeyDown={(e) => {
              if (!onPosition) return;
              const delta: { [key: string]: number[] } = {
                ArrowUp: [0, -3],
                ArrowDown: [0, 3],
                ArrowLeft: [-3, 0],
                ArrowRight: [3, 0],
              };
              if (delta[e.key]) {
                e.preventDefault();
                onPosition(
                  a.participant_id,
                  Math.max(8, Math.min(92, (a.pitch_x ?? pos.x) + delta[e.key][0])),
                  Math.max(8, Math.min(92, (a.pitch_y ?? pos.y) + delta[e.key][1])),
                );
              }
            }}
            onPointerDown={(e) => {
              if (onPosition) e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerUp={(e) => {
              if (!onPosition || !ref.current) return;
              const b = ref.current.getBoundingClientRect();
              onPosition(
                a.participant_id,
                Math.max(8, Math.min(92, ((e.clientX - b.left) / b.width) * 100)),
                Math.max(8, Math.min(92, ((e.clientY - b.top) / b.height) * 100)),
              );
            }}
          >
            <div className="shirt" style={{ background: team.color }}>
              {initials(p.display_name)}
            </div>
            <span>{p.display_name}</span>
            <small style={{ color: team.color }}>{p.preferred_position}</small>
          </div>
        );
      })}
    </div>
  );
}
