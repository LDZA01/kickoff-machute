import type { Mode } from '@/types/domain';
export interface GenerationSettings {
  teamCount: number;
  teamSize: number;
  mode: Mode;
  seed: number;
  bench: boolean;
  requireGoalkeepers: boolean;
  selectedIds: string[];
  together: [string, string][];
  apart: [string, string][];
}
