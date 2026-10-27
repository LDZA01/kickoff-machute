import type { TeamState } from '@/types/domain';
export interface EditorState {
  present: TeamState;
  past: TeamState[];
  dirty: boolean;
}
export type EditorAction =
  | { type: 'edit' | 'sync' | 'reset'; value: TeamState }
  | { type: 'saved' }
  | { type: 'undo'; fallback?: TeamState | null };
const same = (a: TeamState, b: TeamState) => JSON.stringify(a) === JSON.stringify(b);
export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  if (action.type === 'saved') return { ...state, dirty: false };
  if (action.type === 'reset')
    return { present: structuredClone(action.value), past: [], dirty: false };
  if (action.type === 'sync')
    return same(state.present, action.value)
      ? { ...state, dirty: false }
      : { present: structuredClone(action.value), past: [], dirty: false };
  if (action.type === 'undo') {
    if (state.past.length)
      return {
        present: state.past[state.past.length - 1],
        past: state.past.slice(0, -1),
        dirty: true,
      };
    if (action.fallback && !same(state.present, action.fallback))
      return { present: structuredClone(action.fallback), past: [], dirty: true };
    return state;
  }
  if (same(state.present, action.value)) return state;
  return {
    present: structuredClone(action.value),
    past: [...state.past.slice(-19), structuredClone(state.present)],
    dirty: true,
  };
}
