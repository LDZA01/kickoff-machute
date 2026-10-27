import type { Assignment, Mode, Participant, Team, TeamState } from '@/types/domain';
export const NEUTRAL_RATING = 5.5;
export interface Constraints {
  together?: [string, string][];
  apart?: [string, string][];
}
export interface GenerateInput extends Constraints {
  players: Pick<Participant, 'id' | 'display_name' | 'preferred_position' | 'overall_rating'>[];
  teamCount: number;
  teamSize: number;
  mode: Mode;
  seed: number;
  previous?: TeamState;
  preserve?: boolean;
  bench?: boolean;
  iterations?: number;
  requireGoalkeepers?: boolean;
}
export interface Metrics {
  averages: number[];
  totals: number[];
  sizes: number[];
  goalkeepers: number[];
  positions: Record<string, number>[];
  averageGap: number;
  objective: number;
  unrated: number;
  changes: number;
}
export function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle<T>(items: T[], random: () => number) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function metrics(input: GenerateInput, state: TeamState): Metrics {
  const n = state.teams.length;
  const totals = Array<number>(n).fill(0),
    sizes = Array<number>(n).fill(0),
    goalkeepers = Array<number>(n).fill(0),
    positions = Array.from({ length: n }, () => ({ GK: 0, DEF: 0, MID: 0, FWD: 0 }));
  const byId = new Map(input.players.map((p) => [p.id, p]));
  let changes = 0;
  const old = new Map(input.previous?.assignments.map((a) => [a.participant_id, a.team_index]));
  state.assignments.forEach((a) => {
    const p = byId.get(a.participant_id);
    if (!p) return;
    sizes[a.team_index]++;
    totals[a.team_index] += p.overall_rating ?? NEUTRAL_RATING;
    positions[a.team_index][p.preferred_position]++;
    if (p.preferred_position === 'GK') goalkeepers[a.team_index]++;
    if (old.has(p.id) && old.get(p.id) !== a.team_index) changes++;
  });
  const averages = totals.map((v, i) => (sizes[i] ? v / sizes[i] : 0));
  const range = (a: number[]) => Math.max(...a) - Math.min(...a);
  const variance = (a: number[]) => {
    const mean = a.reduce((s, v) => s + v, 0) / a.length;
    return a.reduce((s, v) => s + (v - mean) ** 2, 0) / a.length;
  };
  const rating = variance(averages) / 81;
  const size = variance(sizes) / input.teamSize ** 2;
  const position =
    (['GK', 'DEF', 'MID', 'FWD'] as const).reduce(
      (s, k) => s + variance(positions.map((p) => p[k])) / input.teamSize ** 2,
      0,
    ) / 4;
  const goalkeeper =
    variance(goalkeepers) /
    Math.max(1, input.players.filter((p) => p.preferred_position === 'GK').length ** 2);
  const weights =
    input.mode === 'skill' ? [10, 0, 0] : input.mode === 'position' ? [0, 4, 6] : [10, 4, 6];
  const objective =
    weights[0] * rating +
    weights[1] * position +
    weights[2] * goalkeeper +
    8 * size +
    (input.preserve ? (2 * changes) / Math.max(1, input.players.length) : 0);
  return {
    averages,
    totals,
    sizes,
    goalkeepers,
    positions,
    averageGap: range(averages),
    objective,
    unrated: input.players.filter((p) => p.overall_rating === null).length,
    changes,
  };
}
export function generateTeams(input: GenerateInput): {
  state: TeamState;
  metrics: Metrics;
  bench: string[];
} {
  const { players, teamCount: n, teamSize, previous } = input;
  if (n < 2 || n > 10 || teamSize < 1 || players.length < n || players.length > 100)
    throw new Error('ต้องมีผู้เล่นเพียงพอสำหรับ 2–10 ทีม (สูงสุด 100 คน)');
  if (new Set(players.map((p) => p.id)).size !== players.length) throw new Error('พบผู้เล่นซ้ำ');
  if (players.length > n * teamSize && !input.bench)
    throw new Error('จำนวนผู้เล่นเกินความจุทีม โปรดเปิดม้านั่งสำรองหรือเพิ่มขนาดทีม');
  if (input.requireGoalkeepers && players.filter((p) => p.preferred_position === 'GK').length < n)
    throw new Error('ผู้รักษาประตูไม่พอสำหรับทุกทีม / Not enough goalkeepers');
  const ids = new Set(players.map((p) => p.id));
  for (const [a, b] of [...(input.together ?? []), ...(input.apart ?? [])])
    if (!ids.has(a) || !ids.has(b) || a === b) throw new Error('ข้อจำกัดผู้เล่นไม่ถูกต้อง');
  const colors = [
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
  ];
  const teams: Team[] = Array.from(
    { length: n },
    (_, i) =>
      previous?.teams[i] ?? {
        name: `TEAM ${String.fromCharCode(65 + i)}`,
        color: colors[i],
        is_locked: false,
      },
  );
  if (previous?.teams.slice(n).some((t) => t.is_locked))
    throw new Error('ปลดล็อกทีมก่อนลดจำนวนทีม');
  const fixed = new Map<string, Assignment>();
  for (const a of previous?.assignments ?? []) {
    if ((a.is_locked || previous?.teams[a.team_index]?.is_locked) && ids.has(a.participant_id)) {
      if (a.team_index >= n) throw new Error('ทีมที่ล็อกอยู่นอกช่วง');
      fixed.set(a.participant_id, { ...a });
    }
  }
  const parent = new Map(players.map((p) => [p.id, p.id]));
  const root = (x: string): string => {
    while (parent.get(x) !== x) x = parent.get(x)!;
    return x;
  };
  for (const [a, b] of input.together ?? []) parent.set(root(a), root(b));
  const groups = new Map<string, string[]>();
  for (const p of players) {
    const r = root(p.id);
    groups.set(r, [...(groups.get(r) ?? []), p.id]);
  }
  for (const [a, b] of input.apart ?? [])
    if (root(a) === root(b)) throw new Error('ข้อจำกัดอยู่ทีมเดียวกันและแยกทีมขัดแย้งกัน');
  const random = seededRandom(input.seed);
  let best: TeamState | undefined;
  let bestScore = Infinity;
  const feasible = (assignments: Assignment[]) => {
    const map = new Map(assignments.map((a) => [a.participant_id, a.team_index]));
    return (
      (!input.requireGoalkeepers ||
        teams.every((_, i) =>
          assignments.some(
            (a) =>
              a.team_index === i &&
              players.find((p) => p.id === a.participant_id)?.preferred_position === 'GK',
          ),
        )) &&
      (input.apart ?? []).every(
        ([a, b]) =>
          map.get(a) === undefined || map.get(b) === undefined || map.get(a) !== map.get(b),
      ) &&
      (input.together ?? []).every(
        ([a, b]) => map.has(a) === map.has(b) && (!map.has(a) || map.get(a) === map.get(b)),
      )
    );
  };
  for (let attempt = 0; attempt < (input.mode === 'random' ? 80 : 32); attempt++) {
    const assignments: Assignment[] = [];
    const sizes = Array<number>(n).fill(0);
    let fail = false;
    const units = shuffle([...groups.values()], random).sort(
      (a, b) =>
        Number(b.some((id) => fixed.has(id))) - Number(a.some((id) => fixed.has(id))) ||
        b.length - a.length ||
        Number(b.some((id) => players.find((p) => p.id === id)?.preferred_position === 'GK')) -
          Number(a.some((id) => players.find((p) => p.id === id)?.preferred_position === 'GK')),
    );
    for (const unit of units) {
      const locked = [
        ...new Set(unit.flatMap((id) => (fixed.has(id) ? [fixed.get(id)!.team_index] : []))),
      ];
      if (locked.length > 1) {
        fail = true;
        break;
      }
      let options = shuffle(
        Array.from({ length: n }, (_, i) => i),
        random,
      ).filter(
        (t) =>
          sizes[t] + unit.length <= teamSize &&
          (!teams[t].is_locked ||
            unit.every((id) =>
              previous?.assignments.some((a) => a.participant_id === id && a.team_index === t),
            )) &&
          (!locked.length || locked[0] === t),
      );
      options = options.filter((t) =>
        (input.apart ?? []).every(
          ([a, b]) =>
            (!unit.includes(a) && !unit.includes(b)) ||
            !assignments.some(
              (x) => x.team_index === t && x.participant_id === (unit.includes(a) ? b : a),
            ),
        ),
      );
      if (input.preserve && previous)
        options.sort(
          (a, b) =>
            unit.filter((id) =>
              previous.assignments.some((x) => x.participant_id === id && x.team_index === b),
            ).length -
              unit.filter((id) =>
                previous.assignments.some((x) => x.participant_id === id && x.team_index === a),
              ).length || sizes[a] - sizes[b],
        );
      else options.sort((a, b) => sizes[a] - sizes[b]);
      if (!options.length) {
        if (input.bench && !locked.length) continue;
        fail = true;
        break;
      }
      const t = options[0];
      for (const id of unit) {
        assignments.push({
          ...fixed.get(id),
          participant_id: id,
          team_index: t,
          is_locked: fixed.get(id)?.is_locked ?? false,
        });
        sizes[t]++;
      }
    }
    if (fail || !feasible(assignments) || sizes.some((s) => s === 0)) continue;
    const state: TeamState = { teams: structuredClone(teams), assignments };
    let score = metrics(input, state).objective;
    if (input.mode !== 'random')
      for (let iteration = 0; iteration < (input.iterations ?? 1200); iteration++) {
        const ia = Math.floor(random() * assignments.length),
          ib = Math.floor(random() * assignments.length);
        const a = assignments[ia],
          b = assignments[ib];
        if (
          !a ||
          !b ||
          a.team_index === b.team_index ||
          fixed.has(a.participant_id) ||
          fixed.has(b.participant_id) ||
          teams[a.team_index].is_locked ||
          teams[b.team_index].is_locked
        )
          continue;
        [a.team_index, b.team_index] = [b.team_index, a.team_index];
        const candidate = feasible(assignments) ? metrics(input, state).objective : Infinity;
        if (candidate < score - 1e-10) score = candidate;
        else [a.team_index, b.team_index] = [b.team_index, a.team_index];
      }
    if (
      !best ||
      assignments.length > best.assignments.length ||
      (assignments.length === best.assignments.length && score < bestScore)
    ) {
      best = structuredClone(state);
      bestScore = score;
    }
    if (input.mode === 'random' && best) break;
  }
  if (!best) throw new Error('ไม่พบการจัดทีมที่ตรงข้อจำกัด โปรดตรวจสอบล็อกและคู่ผู้เล่น');
  const assigned = new Set(best.assignments.map((a) => a.participant_id));
  return {
    state: best,
    metrics: metrics(input, best),
    bench: players.filter((p) => !assigned.has(p.id)).map((p) => p.id),
  };
}
