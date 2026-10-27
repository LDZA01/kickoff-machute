export type Position = 'GK' | 'DEF' | 'MID' | 'FWD';
export type MatchStatus = 'draft' | 'open' | 'closed' | 'completed' | 'cancelled';
export type Mode = 'random' | 'skill' | 'position' | 'advanced';
export interface Player {
  id: string;
  display_name: string;
  preferred_position: Position;
  secondary_position?: Position | null;
  overall_rating: number | null;
  attack_rating?: number | null;
  defense_rating?: number | null;
  passing_rating?: number | null;
  stamina_rating?: number | null;
  owner_user_id?: string | null;
  preferred_foot?: string | null;
}
export interface Participant extends Player {
  player_id: string;
  status: 'confirmed' | 'waitlisted' | 'cancelled';
  joined_at: string;
  mine?: boolean;
}
export interface Assignment {
  participant_id: string;
  team_index: number;
  is_locked: boolean;
  position?: string;
  pitch_x?: number;
  pitch_y?: number;
}
export interface Team {
  name: string;
  color: string;
  is_locked: boolean;
}
export interface TeamState {
  teams: Team[];
  assignments: Assignment[];
}
export interface Match {
  id: string;
  title: string;
  description: string;
  location_name: string;
  location_url: string | null;
  starts_at: string;
  timezone: string;
  capacity: number;
  players_per_team: number;
  team_count: number;
  status: MatchStatus;
  visibility: 'unlisted' | 'group';
  group_id: string | null;
  organizer_id: string;
  organizer_name: string;
  estimated_cost: number | null;
  version: number;
  teams_published: boolean;
  confirmed_count: number;
}
export interface Lobby {
  match: Match;
  participants: Participant[];
  team_state: TeamState;
  can_manage: boolean;
  organizer_notes?: string;
  previous_state?: TeamState | null;
}
export interface Group {
  avatar_url?: string | null;
  id: string;
  name: string;
  description: string;
  owner_id: string;
  default_players_per_team: number;
  invite_token?: string;
  role?: string;
}
