'use client';
import { CheckboxOption } from '@/components/ui/checkbox';
import { Select } from '@/components/ui/select';
import { useState } from 'react';
import { Plus, Shuffle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/components/shared/locale';
import type { Participant, Mode } from '@/types/domain';
import type { GenerationSettings } from './types';
export function GeneratorSettings({
  players,
  value,
  onChange,
  onGenerate,
  pending,
  conflict,
  hasTeams,
}: {
  players: Participant[];
  value: GenerationSettings;
  onChange: (v: GenerationSettings) => void;
  onGenerate: (preserve: boolean) => void;
  pending: boolean;
  conflict: boolean;
  hasTeams: boolean;
}) {
  const { t } = useLocale();
  const [a, setA] = useState(''),
    [b, setB] = useState(''),
    [kind, setKind] = useState<'together' | 'apart'>('apart');
  const patch = (v: Partial<GenerationSettings>) => onChange({ ...value, ...v });
  return (
    <div className="card generator-card">
      <div className="team-settings">
        <div className="field">
          <label htmlFor="mode">{t('รูปแบบการจัดทีม', 'Generation mode')}</label>
          <Select
            id="mode"
            value={value.mode}
            onValueChange={(nextValue) => patch({ mode: nextValue as Mode })}
            options={[
              { value: 'advanced', label: t('สมดุลขั้นสูง', 'Advanced balanced') },
              { value: 'skill', label: t('สมดุลทักษะ', 'Skill balanced') },
              { value: 'position', label: t('สมดุลตำแหน่ง', 'Position balanced') },
              { value: 'random', label: t('สุ่มล้วน', 'Pure random') },
            ]}
          />
        </div>
        {(['teamCount', 'teamSize', 'seed'] as const).map((key, i) => (
          <div className="field small" key={key}>
            <label htmlFor={['team-count', 'team-size', 'seed'][i]}>
              {[t('จำนวนทีม', 'Teams'), t('คน / ทีม', 'Size'), t('รหัสสุ่ม', 'Seed')][i]}
            </label>
            <input
              id={['team-count', 'team-size', 'seed'][i]}
              type="number"
              min={i === 0 ? 2 : i === 1 ? 1 : undefined}
              max={i === 0 ? 10 : i === 1 ? 20 : undefined}
              value={value[key]}
              onChange={(e) => patch({ [key]: Number(e.target.value) })}
            />
          </div>
        ))}
        <Button
          disabled={pending || conflict || value.selectedIds.length < 2}
          onClick={() => onGenerate(false)}
        >
          <Shuffle size={17} />
          {pending ? t('กำลังคำนวณ…', 'Working…') : t('จัดทีม', 'Generate teams')}
        </Button>
        {hasTeams && (
          <Button disabled={pending || conflict} variant="outline" onClick={() => onGenerate(true)}>
            <RefreshCw size={16} />
            {t('ปรับสมดุลทีม', 'Rebalance')}
          </Button>
        )}
      </div>
      <div className="check-options">
        <CheckboxOption
          label={t('อนุญาตม้านั่งสำรอง', 'Allow a bench')}
          description={t(
            'พักผู้เล่นที่เกินจำนวนที่กำหนดต่อทีม',
            'Keep extra players on the bench when teams are full.',
          )}
          checked={value.bench}
          onChange={(e) => patch({ bench: e.target.checked })}
        />
        <CheckboxOption
          label={t('ต้องมีผู้รักษาประตูทุกทีม', 'Require a goalkeeper per team')}
          description={t(
            'จัดผู้รักษาประตูอย่างน้อยทีมละ 1 คน',
            'Assign at least one goalkeeper to every team.',
          )}
          checked={value.requireGoalkeepers}
          onChange={(e) => patch({ requireGoalkeepers: e.target.checked })}
        />
      </div>
      <details className="form-disclosure">
        <summary className="hint cursor-pointer py-2">
          {t('เลือกผู้เล่น', 'Select players')}
          <span className="disclosure-count">
            {value.selectedIds.length} / {players.length}
          </span>
        </summary>
        <div className="player-check-grid">
          {players.map((p) => (
            <CheckboxOption
              key={p.id}
              className="player-check"
              label={p.display_name}
              description={`${p.preferred_position} · ${p.overall_rating ?? '5.5*'}`}
              checked={value.selectedIds.includes(p.id)}
              onChange={(e) =>
                patch({
                  selectedIds: e.target.checked
                    ? [...value.selectedIds, p.id]
                    : value.selectedIds.filter((id) => id !== p.id),
                })
              }
            />
          ))}
        </div>
      </details>
      <details className="form-disclosure">
        <summary className="hint cursor-pointer py-2">
          {t('ข้อจำกัดการจับคู่ผู้เล่น', 'Player pairing constraints')}
        </summary>
        <div className="constraint-fields">
          {[
            [a, setA],
            [b, setB],
          ].map(([v, set], i) => (
            <Select
              key={i}
              aria-label={
                i ? t('ผู้เล่นคนที่สอง', 'Second player') : t('ผู้เล่นคนแรก', 'First player')
              }
              className="max-w-40"
              value={v as string}
              onValueChange={(nextValue) => (set as (v: string) => void)(nextValue)}
              options={[
                { value: '', label: t('เลือกผู้เล่น', 'Player') },
                ...players
                  .filter((p) => value.selectedIds.includes(p.id))
                  .map((p) => ({ value: p.id, label: p.display_name })),
              ]}
            />
          ))}
          <Select
            aria-label={t('ข้อจำกัด', 'Constraint')}
            className="max-w-44"
            value={kind}
            onValueChange={(nextValue) => setKind(nextValue as 'together' | 'apart')}
            options={[
              { value: 'apart', label: t('อยู่คนละทีม', 'Separate teams') },
              { value: 'together', label: t('อยู่ทีมเดียวกัน', 'Same team') },
            ]}
          />
          <Button
            variant="outline"
            size="sm"
            disabled={!a || !b || a === b}
            onClick={() => {
              patch({ [kind]: [...value[kind], [a, b]] });
              setA('');
              setB('');
            }}
          >
            <Plus size={15} />
            {t('เพิ่ม', 'Add')}
          </Button>
        </div>
        {(['together', 'apart'] as const).flatMap((k) =>
          value[k].map(([a, b], i) => (
            <button
              className="badge mt-3 mr-2"
              key={`${k}-${i}`}
              onClick={() => patch({ [k]: value[k].filter((_, j) => j !== i) })}
            >
              {players.find((p) => p.id === a)?.display_name} {k === 'apart' ? '≠' : '='}{' '}
              {players.find((p) => p.id === b)?.display_name} ×
            </button>
          )),
        )}
      </details>
    </div>
  );
}
