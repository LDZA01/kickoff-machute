import { z } from 'zod';
const httpUrl = z.union([
  z.literal(''),
  z.url().refine((v) => /^https?:\/\//.test(v), 'ใช้ URL แบบ https://'),
]);
export const matchSchema = z
  .object({
    title: z.string().trim().min(3, 'อย่างน้อย 3 ตัวอักษร').max(100),
    description: z.string().max(2000).default(''),
    organizer_notes: z.string().max(2000).default(''),
    location_name: z.string().trim().min(2).max(150),
    location_url: httpUrl.default(''),
    starts_at: z.iso.datetime({ offset: true }),
    timezone: z
      .string()
      .default('Asia/Bangkok')
      .refine((v) => {
        try {
          new Intl.DateTimeFormat('en', { timeZone: v });
          return true;
        } catch {
          return false;
        }
      }),
    capacity: z.number().int().min(2).max(100),
    players_per_team: z.number().int().min(2).max(20),
    team_count: z.number().int().min(2).max(10),
    group_id: z.uuid().nullable().default(null),
    visibility: z.enum(['unlisted', 'group']),
    estimated_cost: z.number().min(0).max(100000).nullable().default(null),
  })
  .refine((v) => v.visibility !== 'group' || v.group_id !== null, {
    message: 'เลือกกลุ่มสำหรับแมตช์ส่วนตัว',
    path: ['group_id'],
  })
  .refine((v) => v.team_count <= v.capacity, {
    message: 'จำนวนทีมต้องไม่เกินจำนวนผู้เล่น',
    path: ['team_count'],
  });
export const joinSchema = z.object({
  display_name: z.string().trim().min(1).max(40),
  preferred_position: z.enum(['GK', 'DEF', 'MID', 'FWD']),
  overall_rating: z.number().min(1).max(10).nullable(),
});
export const groupSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().max(1000),
  default_players_per_team: z.number().int().min(2).max(20),
});
export const profileSchema = joinSchema.extend({
  secondary_position: z.enum(['GK', 'DEF', 'MID', 'FWD']).nullable(),
  attack_rating: z.number().min(1).max(10).nullable(),
  defense_rating: z.number().min(1).max(10).nullable(),
  passing_rating: z.number().min(1).max(10).nullable(),
  stamina_rating: z.number().min(1).max(10).nullable(),
  preferred_foot: z.enum(['left', 'right', 'both']).nullable(),
});
export const teamStateSchema = z
  .object({
    teams: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(40),
          color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
          is_locked: z.boolean(),
        }),
      )
      .min(2)
      .max(10),
    assignments: z
      .array(
        z.object({
          participant_id: z.uuid(),
          team_index: z.number().int().min(0).max(9),
          is_locked: z.boolean(),
          position: z.string().max(20).optional(),
          pitch_x: z.number().min(0).max(100).optional(),
          pitch_y: z.number().min(0).max(100).optional(),
        }),
      )
      .max(100),
  })
  .refine(
    (v) =>
      new Set(v.assignments.map((a) => a.participant_id)).size === v.assignments.length &&
      v.assignments.every((a) => a.team_index < v.teams.length),
    { message: 'Invalid or duplicate assignments' },
  );
