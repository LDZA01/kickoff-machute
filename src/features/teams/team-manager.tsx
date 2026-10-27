'use client';
import { Select } from '@/components/ui/select';
import Link from 'next/link';
import { useEffect, useReducer, useState, useTransition } from 'react';
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { Shuffle, Undo2, Save, Send, Lock, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Confirm } from '@/components/shared/feedback';
import { Share } from '@/components/shared/share';
import { useLocale } from '@/components/shared/locale';
import { TeamCard } from './team-card';
import { Pitch, formations, coordinates } from '@/features/lineup/pitch';
import { ExportPanel } from '@/features/export/export-panel';
import { metrics } from './engine';
import { editorReducer } from './history';
import { proposeTeams, saveTeams } from '@/features/matches/actions';
import { useMatchRefresh } from '@/features/matches/lobby';
import { LateParticipant } from '@/features/participants/late-participant';
import { GeneratorSettings } from './generator-settings';
import type { GenerationSettings } from './types';
import type { Lobby, TeamState, Team } from '@/types/domain';
export function TeamManager({ lobby }: { lobby: Lobby }) {
  const { t } = useLocale();
  const router = useRouter();
  useMatchRefresh(lobby.match.id);
  const players = lobby.participants.filter((p) => p.status === 'confirmed');
  const [baseVersion, setBaseVersion] = useState(lobby.match.version);
  const [seenVersion, setSeenVersion] = useState(lobby.match.version);
  const [seenPlayers, setSeenPlayers] = useState(players.map((p) => p.id));
  const [{ present: state, past: history, dirty }, dispatch] = useReducer(editorReducer, {
    present: lobby.team_state,
    past: [],
    dirty: false,
  });
  const [pending, start] = useTransition();
  const [settings, setSettings] = useState<GenerationSettings>({
    mode: 'advanced',
    teamCount: lobby.match.team_count,
    teamSize: lobby.match.players_per_team,
    seed: 42,
    bench: false,
    requireGoalkeepers: false,
    selectedIds: players.map((p) => p.id),
    together: [],
    apart: [],
  });
  const { mode, teamCount: count, teamSize: size, seed } = settings;
  const [proposal, setProposal] = useState<Awaited<ReturnType<typeof proposeTeams>> | null>(null);
  const [view, setView] = useState('list');
  const [selected, setSelected] = useState<string | null>(null);
  const [formation, setFormation] = useState<Record<number, string>>({});
  const editable = lobby.can_manage && ['open', 'closed', 'draft'].includes(lobby.match.status);
  if (lobby.match.version !== seenVersion) {
    setSeenVersion(lobby.match.version);
    const ids = players.map((p) => p.id);
    setSeenPlayers(ids);
    if (!dirty || !editable) {
      dispatch({ type: 'sync', value: lobby.team_state });
      setBaseVersion(lobby.match.version);
      setSettings((v) => ({
        ...v,
        selectedIds: [
          ...new Set([
            ...v.selectedIds.filter((id) => ids.includes(id)),
            ...ids.filter((id) => !seenPlayers.includes(id)),
          ]),
        ],
        together: v.together.filter(([a, b]) => ids.includes(a) && ids.includes(b)),
        apart: v.apart.filter(([a, b]) => ids.includes(a) && ids.includes(b)),
      }));
    }
  }
  const conflict = lobby.match.version > baseVersion;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const stats = state.teams.length
    ? metrics(
        {
          players,
          teamCount: state.teams.length,
          teamSize: size,
          mode,
          seed,
          previous: lobby.team_state,
        },
        state,
      )
    : null;
  function change(next: TeamState) {
    dispatch({ type: 'edit', value: next });
  }
  function move(id: string, team: number) {
    const old = state.assignments.find((a) => a.participant_id === id);
    if (
      (old &&
        (old.team_index === team || old.is_locked || state.teams[old.team_index].is_locked)) ||
      state.teams[team].is_locked
    )
      return;
    change({
      ...state,
      assignments: state.assignments.map((a) =>
        a.participant_id === id
          ? { ...a, team_index: team, pitch_x: undefined, pitch_y: undefined }
          : a,
      ),
    });
  }
  function swap(id: string) {
    if (!selected) {
      setSelected(id);
      return;
    }
    if (id === selected) {
      setSelected(null);
      return;
    }
    const x = state.assignments.find((a) => a.participant_id === selected),
      y = state.assignments.find((a) => a.participant_id === id);
    if (
      x &&
      y &&
      !x.is_locked &&
      !y.is_locked &&
      !state.teams[x.team_index].is_locked &&
      !state.teams[y.team_index].is_locked
    )
      change({
        ...state,
        assignments: state.assignments.map((a) =>
          a.participant_id === x.participant_id
            ? { ...a, team_index: y.team_index }
            : a.participant_id === y.participant_id
              ? { ...a, team_index: x.team_index }
              : a,
        ),
      });
    setSelected(null);
  }
  function generate(preserve: boolean) {
    start(async () => {
      try {
        const result = await proposeTeams(lobby.match.id, {
          ...settings,
          preserve,
          state: state.teams.length
            ? state
            : {
                teams: Array.from({ length: count }, (_, i) => ({
                  name: `TEAM ${String.fromCharCode(65 + i)}`,
                  color: [
                    '#65B8FF',
                    '#FF827A',
                    '#B7F65A',
                    '#C4A1FF',
                    '#FFD166',
                    '#6FE7CF',
                    '#F9A8D4',
                    '#94A3B8',
                    '#FB923C',
                    '#E9D5FF',
                  ][i],
                  is_locked: false,
                })),
                assignments: [],
              },
        });
        setProposal(result);
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }
  async function save(publish: boolean) {
    const result = await saveTeams(lobby.match.id, baseVersion, state, publish, mode);
    setBaseVersion(result.version);
    dispatch({ type: 'saved' });
    router.refresh();
    toast.success(
      publish ? t('เผยแพร่ทีมแล้ว', 'Teams published') : t('บันทึกแบบร่างแล้ว', 'Draft saved'),
    );
  }
  const runSave = (publish: boolean) =>
    start(async () => {
      try {
        await save(publish);
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  const onDragEnd = (e: DragEndEvent) => {
    if (e.over) move(String(e.active.id), Number(String(e.over.id).replace('team-', '')));
  };
  const unassigned = players.filter(
    (p) => !state.assignments.some((a) => a.participant_id === p.id),
  );
  return (
    <div className="container page">
      <div className="page-heading">
        <div>
          <Link className="hint" href={`/matches/${lobby.match.id}`}>
            ← {t('กลับไปที่แมตช์', 'Back to match')}
          </Link>
          <p className="eyebrow mt-6">THE BALANCE LAB</p>
          <h1>{lobby.match.title}</h1>
          <p className="muted">
            {t('ทีมที่แฟร์ เริ่มจากคนที่ใช่', 'Good people. Balanced teams. Better football.')}
          </p>
        </div>
        <div className="stack">
          <Share path={`/matches/${lobby.match.id}/teams`} title={lobby.match.title} />
          {editable && <LateParticipant match={lobby.match.id} disabled={dirty} />}
        </div>
      </div>
      {conflict && (
        <div className="notice error" role="alert">
          {t(
            'มีข้อมูลใหม่จากแมตช์ กรุณาโหลดเวอร์ชันล่าสุดก่อนบันทึก',
            'The match changed. Load the latest version before saving.',
          )}{' '}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              dispatch({ type: 'reset', value: lobby.team_state });
              setBaseVersion(lobby.match.version);
              dispatch({ type: 'saved' });

              setSettings((v) => ({ ...v, selectedIds: players.map((p) => p.id) }));
            }}
          >
            {t('โหลดข้อมูลล่าสุด (ละทิ้งการแก้ไข)', 'Load latest (discard edits)')}
          </Button>
        </div>
      )}
      {editable && (
        <GeneratorSettings
          players={players}
          value={settings}
          onChange={setSettings}
          onGenerate={generate}
          pending={pending}
          conflict={conflict}
          hasTeams={!!state.assignments.length}
        />
      )}
      {proposal && (
        <div className="notice">
          <h3>{t('ตรวจสอบก่อนปรับทีม', 'Review your proposed teams')}</h3>
          <p>
            {t('ผู้เล่นที่ย้ายจากทีมเดิม', 'Players moved from their previous team')}:{' '}
            <b>{proposal.metrics.changes}</b> · {t('ส่วนต่างเรตติ้งเฉลี่ย', 'Average rating gap')}:{' '}
            <b>{proposal.metrics.averageGap.toFixed(2)}</b> · {t('สำรอง', 'Bench')}:{' '}
            {proposal.bench.length}
          </p>
          <div className="grid-2 my-4">
            {proposal.state.teams.map((team, i) => (
              <div key={i}>
                <strong style={{ color: team.color }}>{team.name}</strong>
                <p className="text-sm mb-0">
                  {proposal.state.assignments
                    .filter((a) => a.team_index === i)
                    .map((a) => players.find((p) => p.id === a.participant_id)?.display_name)
                    .join(' · ')}
                </p>
              </div>
            ))}
          </div>
          <div className="actions">
            <Button
              onClick={() => {
                change(proposal.state);
                setProposal(null);
              }}
            >
              <Check size={17} />
              {t('ใช้การจัดทีมนี้', 'Apply arrangement')}
            </Button>
            <Button variant="outline" onClick={() => setProposal(null)}>
              {t('กลับ', 'Back')}
            </Button>
          </div>
          <p className="hint mt-3 mb-0">
            {t(
              'ยังไม่เปลี่ยนทีมที่เผยแพร่จนกว่าคุณจะบันทึกและเผยแพร่',
              'Published teams stay unchanged until you save and publish.',
            )}
          </p>
        </div>
      )}
      {stats && (
        <>
          <div className="analytics">
            <div>
              <small>{t('ผู้เล่นที่จัดแล้ว', 'Assigned players')}</small>
              <strong>
                {state.assignments.length}
                <span className="muted text-base"> / {players.length}</span>
              </strong>
            </div>
            <div>
              <small>{t('ส่วนต่างค่าเฉลี่ย', 'Average rating gap')}</small>
              <strong className="accent">
                {stats.averageGap.toFixed(2)}
                <span className="muted text-base"> / 10</span>
              </strong>
            </div>
            <div>
              <small>{t('ผู้รักษาประตู / ทีม', 'Keepers per team')}</small>
              <strong>{stats.goalkeepers.join(' / ')}</strong>
            </div>
            <div>
              <small>{t('ค่าความไม่สมดุล (น้อยดีกว่า)', 'Balance cost (lower is better)')}</small>
              <strong>{stats.objective.toFixed(4)}</strong>
            </div>
          </div>
          {stats.unrated > 0 && (
            <p className="hint">
              * {stats.unrated}{' '}
              {t(
                'คนยังไม่มีเรตติ้ง ใช้ค่ากลาง 5.5 ความเชื่อมั่นต่ำ',
                'unrated players use a neutral 5.5. Low confidence.',
              )}
            </p>
          )}
          {Math.max(...stats.sizes) !== Math.min(...stats.sizes) && (
            <p className="notice">
              {t('จำนวนผู้เล่นแต่ละทีมไม่เท่ากัน', 'Teams have uneven player counts')}:{' '}
              {stats.sizes.join(' / ')}
            </p>
          )}
        </>
      )}
      {!state.teams.length ? (
        <div className="empty mt-6">
          <Shuffle className="accent mx-auto mb-4" size={32} />
          <h2>
            {editable
              ? players.length
                ? t('เลือกคน แล้วกดจัดทีม', 'Ready to find the balance?')
                : t('ยังไม่มีผู้เล่นสำหรับจัดทีม', 'No players to balance yet')
              : t('ผู้จัดยังไม่เผยแพร่ทีม', 'Teams haven’t been published yet')}
          </h2>
          <p>
            {players.length
              ? t(
                  'ระบบจะช่วยกระจายทักษะและตำแหน่ง',
                  'We’ll distribute skills and positions across your teams.',
                )
              : t(
                  'เพิ่มผู้เล่นหรือแชร์ลิงก์แมตช์ เพื่อให้เพื่อนลงชื่อก่อน',
                  'Add players or share your invitation so friends can join first.',
                )}
          </p>
        </div>
      ) : (
        <>
          <div className="tab-list" role="tablist" aria-label={t('มุมมองทีม', 'Team view')}>
            {[
              ['list', 'รายชื่อทีม', 'Team cards'],
              ['pitch', 'ไลน์อัปสนาม', 'Pitch lineup'],
            ].map((v) => (
              <button
                role="tab"
                aria-selected={view === v[0]}
                key={v[0]}
                className={view === v[0] ? 'active' : ''}
                onClick={() => setView(v[0])}
              >
                {t(v[1], v[2])}
              </button>
            ))}
          </div>
          {selected && (
            <p className="notice">
              {t(
                'แตะผู้เล่นอีกคนเพื่อสลับตำแหน่ง หรือแตะคนเดิมเพื่อยกเลิก',
                'Tap another player to swap teams, or tap the same player to cancel.',
              )}
            </p>
          )}
          <DndContext sensors={sensors} onDragEnd={onDragEnd}>
            <div className={editable ? 'team-layout' : ''}>
              {editable && (
                <aside className="card content-start">
                  <h3 className="text-base">
                    {t('ผู้เล่นทั้งหมด', 'Player pool')}{' '}
                    <span className="accent">{players.length}</span>
                  </h3>
                  <p className="hint">
                    {t(
                      'แตะอวตารเพื่อสลับทีม ใช้เมนูเพื่อย้าย',
                      'Tap avatars to swap. Use the team menu to move.',
                    )}
                  </p>
                  {unassigned.length > 0 && (
                    <div>
                      <h4>{t('ยังไม่ลงทีม / สำรอง', 'Unassigned / bench')}</h4>
                      {unassigned.map((p) => (
                        <div className="player-row" key={p.id}>
                          <span className="player-name">
                            <strong>{p.display_name}</strong>
                          </span>
                          {editable && (
                            <Select
                              className="tiny-select"
                              aria-label={`Assign ${p.display_name}`}
                              value=""
                              onValueChange={(nextValue) =>
                                change({
                                  ...state,
                                  assignments: [
                                    ...state.assignments,
                                    {
                                      participant_id: p.id,
                                      team_index: Number(nextValue),
                                      is_locked: false,
                                    },
                                  ],
                                })
                              }
                              options={[
                                { value: '', label: '＋' },
                                ...state.teams.map((tm, i) => ({
                                  value: i,
                                  label: tm.name,
                                  disabled: tm.is_locked,
                                })),
                              ]}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {editable && (
                    <p className="hint mt-4">
                      {t(
                        'บันทึกทีมก่อนเพิ่มผู้เล่นที่มาสาย แล้วใช้ปรับสมดุลทีม',
                        'Save your teams before adding a late player, then rebalance.',
                      )}
                    </p>
                  )}
                  <div className="mt-5 hint flex gap-2">
                    <Lock size={14} />
                    {t('ผู้เล่นที่ล็อกจะไม่ย้ายทีม', 'Locked players stay in their team')}
                  </div>
                </aside>
              )}
              <div className="team-grid">
                {state.teams.map((team, i) =>
                  view === 'list' ? (
                    <TeamCard
                      key={i}
                      index={i}
                      team={team}
                      teams={state.teams}
                      players={players}
                      assignments={state.assignments.filter((a) => a.team_index === i)}
                      editable={editable}
                      selected={selected}
                      onSelect={swap}
                      onTeam={(i, patch: Partial<Team>) =>
                        change({
                          ...state,
                          teams: state.teams.map((t, j) => (j === i ? { ...t, ...patch } : t)),
                        })
                      }
                      onMove={move}
                      onLock={(id) =>
                        change({
                          ...state,
                          assignments: state.assignments.map((a) =>
                            a.participant_id === id ? { ...a, is_locked: !a.is_locked } : a,
                          ),
                        })
                      }
                    />
                  ) : (
                    <div key={i} className="card">
                      <div className="flex justify-between mb-4">
                        <h2 className="display text-2xl" style={{ color: team.color }}>
                          {team.name}
                        </h2>
                        {editable &&
                          formations[
                            state.assignments.filter((a) => a.team_index === i).length
                          ] && (
                            <Select
                              className="tiny-select"
                              aria-label="Formation"
                              value={formation[i] ?? ''}
                              onValueChange={(nextValue) => {
                                const value = nextValue;
                                setFormation((v) => ({ ...v, [i]: value }));
                                const sorted = state.assignments
                                  .filter((a) => a.team_index === i)
                                  .sort(
                                    (a, b) =>
                                      Number(
                                        players.find((p) => p.id === b.participant_id)
                                          ?.preferred_position === 'GK',
                                      ) -
                                      Number(
                                        players.find((p) => p.id === a.participant_id)
                                          ?.preferred_position === 'GK',
                                      ),
                                  );
                                change({
                                  ...state,
                                  assignments: state.assignments.map((a) => {
                                    const index = sorted.findIndex(
                                      (p) => p.participant_id === a.participant_id,
                                    );
                                    if (index < 0) return a;
                                    const pos = coordinates(
                                      index,
                                      sorted.length,
                                      value || undefined,
                                    );
                                    return { ...a, pitch_x: pos.x, pitch_y: pos.y };
                                  }),
                                });
                              }}
                              options={[
                                { value: '', label: 'Auto' },
                                ...formations[
                                  state.assignments.filter((a) => a.team_index === i).length
                                ].map((f) => ({ value: f, label: f })),
                              ]}
                            />
                          )}
                      </div>
                      <Pitch
                        players={players}
                        assignments={state.assignments.filter((a) => a.team_index === i)}
                        team={team}
                        formation={formation[i] || undefined}
                        onPosition={
                          editable
                            ? (id, x, y) =>
                                change({
                                  ...state,
                                  assignments: state.assignments.map((a) =>
                                    a.participant_id === id ? { ...a, pitch_x: x, pitch_y: y } : a,
                                  ),
                                })
                            : undefined
                        }
                      />
                    </div>
                  ),
                )}
              </div>
            </div>
          </DndContext>
        </>
      )}
      {editable && !!state.teams.length && (
        <div className="team-toolbar">
          <span className="hint">
            {dirty ? (
              <span className="accent">● {t('มีการแก้ไขที่ยังไม่บันทึก', 'Unsaved changes')}</span>
            ) : (
              t('บันทึกเรียบร้อย', 'All changes saved')
            )}
          </span>
          <div className="actions">
            <Button
              variant="outline"
              size="sm"
              disabled={!history.length && !lobby.previous_state}
              onClick={() =>
                dispatch({
                  type: 'undo',
                  fallback: lobby.previous_state
                    ? {
                        ...lobby.previous_state,
                        assignments: lobby.previous_state.assignments.filter((a) =>
                          players.some((p) => p.id === a.participant_id),
                        ),
                      }
                    : null,
                })
              }
            >
              <Undo2 size={16} />
              {t('ย้อนกลับ', 'Undo')}
            </Button>
            {!lobby.match.teams_published && (
              <Button
                variant="outline"
                size="sm"
                disabled={pending || conflict}
                onClick={() => runSave(false)}
              >
                <Save size={16} />
                {t('บันทึกร่าง', 'Save draft')}
              </Button>
            )}
            <Confirm
              title={t('เผยแพร่ทีมให้ผู้เล่นทุกคน?', 'Publish teams to all participants?')}
              onConfirm={() => save(true)}
            >
              <Button size="sm" disabled={pending || conflict}>
                <Send size={16} />
                {t('บันทึกและเผยแพร่', 'Save & publish')}
              </Button>
            </Confirm>
          </div>
        </div>
      )}
      {!!state.teams.length && (
        <div className="mt-7">
          <ExportPanel lobby={lobby} state={state} />
        </div>
      )}
    </div>
  );
}
