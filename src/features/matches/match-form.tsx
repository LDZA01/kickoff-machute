'use client';
import { Select } from '@/components/ui/select';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { fromZonedTime } from 'date-fns-tz';
import { ArrowUpRight, CalendarDays, MapPin, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/components/shared/locale';
import { createMatch, updateMatch } from './actions';
import { matchSchema } from '@/lib/validation/schemas';
import type { Group, Match } from '@/types/domain';
interface Values {
  title: string;
  date: string;
  time: string;
  location_name: string;
  location_url: string;
  capacity: number;
  players_per_team: number;
  team_count: number;
  description: string;
  organizer_notes: string;
  estimated_cost: string;
  visibility: 'unlisted' | 'group';
  group_id: string;
}
export function MatchForm({
  groups,
  match,
  notes = '',
}: {
  groups: Group[];
  match?: Match;
  notes?: string;
}) {
  const { t } = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const date = match
    ? new Date(new Date(match.starts_at).getTime() + 7 * 3600000).toISOString()
    : '';
  const {
    register,
    control,
    handleSubmit,
    setError: fieldError,
    formState: { errors },
  } = useForm<Values>({
    defaultValues: {
      title: match?.title ?? '',
      date: date.slice(0, 10),
      time: date.slice(11, 16) || '19:00',
      location_name: match?.location_name ?? '',
      location_url: match?.location_url ?? '',
      capacity: match?.capacity ?? 15,
      players_per_team: match?.players_per_team ?? 5,
      team_count: match?.team_count ?? 3,
      description: match?.description ?? '',
      organizer_notes: notes,
      estimated_cost: String(match?.estimated_cost ?? ''),
      visibility: match?.visibility ?? 'unlisted',
      group_id: match?.group_id ?? '',
    },
  });
  const field = (
    key: keyof Values,
    label: string,
    type = 'text',
    extra: Record<string, unknown> = {},
  ) => (
    <div className="field">
      <label htmlFor={key}>{label}</label>
      <input
        id={key}
        type={type}
        {...register(key, {
          required: ['title', 'date', 'time', 'location_name'].includes(key)
            ? t('กรุณากรอกข้อมูล', 'Required')
            : false,
          valueAsNumber: ['capacity', 'players_per_team', 'team_count'].includes(key),
        })}
        {...extra}
      />
      {errors[key] && (
        <p className="field-error" role="alert">
          {errors[key]?.message}
        </p>
      )}
    </div>
  );
  return (
    <form
      onSubmit={handleSubmit((v) => {
        setError('');
        const input = {
          ...v,
          starts_at: fromZonedTime(`${v.date}T${v.time}:00`, 'Asia/Bangkok').toISOString(),
          timezone: 'Asia/Bangkok',
          group_id: v.group_id || null,
          estimated_cost: v.estimated_cost ? Number(v.estimated_cost) : null,
        };
        const parsed = matchSchema.safeParse(input);
        if (!parsed.success) {
          for (const issue of parsed.error.issues) {
            const key = issue.path[0] as keyof Values;
            fieldError(key, { message: issue.message });
          }
          setError(t('กรุณาตรวจสอบข้อมูล', 'Please check your details'));
          return;
        }
        start(async () => {
          try {
            if (match) {
              await updateMatch(match.id, match.version, parsed.data);
              router.push(`/matches/${match.id}`);
            } else {
              const id = await createMatch(parsed.data);
              router.push(`/matches/${id}?created=1`);
            }
          } catch (e) {
            setError((e as Error).message);
          }
        });
      })}
      className="split"
    >
      <div className="card">
        <section className="form-section">
          <h2>
            <span>01</span>
            {t('รายละเอียดแมตช์', 'Match details')}
          </h2>
          {field('title', t('ชื่อแมตช์ *', 'Match name *'), 'text', {
            placeholder: t('เช่น บอลวันพฤหัสกับแก๊ง', 'e.g. Thursday night club'),
            maxLength: 100,
          })}
          <div className="grid-2">
            {field('date', t('วันที่ *', 'Date *'), 'date')}
            {field('time', t('เวลาเริ่ม (กรุงเทพฯ) *', 'Kickoff (Bangkok) *'), 'time')}
          </div>
          {field('location_name', t('สนาม / สถานที่ *', 'Pitch / location *'))}
          {field('location_url', t('ลิงก์แผนที่ (ไม่บังคับ)', 'Map URL (optional)'), 'url', {
            placeholder: 'https://maps.google.com/…',
          })}
        </section>
        <section className="form-section">
          <h2>
            <span>02</span>
            {t('ขนาดของเกม', 'The game setup')}
          </h2>
          <div className="grid-3">
            {field('capacity', t('จำนวนผู้เล่นสูงสุด', 'Player capacity'), 'number', {
              min: 2,
              max: 100,
            })}
            {field('players_per_team', t('ผู้เล่นต่อทีม', 'Players per team'), 'number', {
              min: 2,
              max: 20,
              disabled: !!match,
            })}
            {field('team_count', t('จำนวนทีม', 'Number of teams'), 'number', {
              min: 2,
              max: 10,
              disabled: !!match,
            })}
          </div>
          <p className="hint">
            {t(
              'คนเกินจะเข้ารายชื่อสำรองโดยอัตโนมัติ ทีมไม่จำเป็นต้องมีขนาดเท่ากัน',
              'Extra players join the waitlist automatically. Uneven teams are supported.',
            )}
          </p>
          {!match && (
            <div className="grid-2">
              <div className="field">
                <label htmlFor="group_id">{t('กลุ่มฟุตบอล', 'Football group')}</label>
                <Controller
                  name="group_id"
                  control={control}
                  render={({ field }) => (
                    <Select
                      id="group_id"
                      name={field.name}
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      options={[
                        { value: '', label: t('ไม่เลือกกลุ่ม', 'No group') },
                        ...groups
                          .filter((g) => g.role !== 'member')
                          .map((g) => ({ value: g.id, label: g.name })),
                      ]}
                    />
                  )}
                />
              </div>
              <div className="field">
                <label htmlFor="visibility">{t('การมองเห็น', 'Visibility')}</label>
                <Controller
                  name="visibility"
                  control={control}
                  render={({ field }) => (
                    <Select
                      id="visibility"
                      name={field.name}
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      options={[
                        {
                          value: 'unlisted',
                          label: t('เฉพาะคนที่มีลิงก์', 'Anyone with the link'),
                        },
                        { value: 'group', label: t('เฉพาะสมาชิกกลุ่ม', 'Group members only') },
                      ]}
                    />
                  )}
                />
                {errors.group_id && <p className="field-error">{errors.group_id.message}</p>}
              </div>
            </div>
          )}
          {field(
            'estimated_cost',
            t('ค่าสนามโดยประมาณ (บาท)', 'Estimated field cost (THB)'),
            'number',
            { min: 0, disabled: !!match },
          )}
        </section>
        <section>
          <h2 className="text-lg mb-5">{t('ข้อมูลเพิ่มเติม', 'A little more detail')}</h2>
          <div className="field">
            <label htmlFor="description">
              {t('รายละเอียดสำหรับทุกคน', 'Description for everyone')}
            </label>
            <textarea id="description" {...register('description')} maxLength={2000} />
          </div>
          <div className="field">
            <label htmlFor="organizer_notes">
              {t('บันทึกส่วนตัวผู้จัด', 'Private organizer notes')}
            </label>
            <textarea id="organizer_notes" {...register('organizer_notes')} maxLength={2000} />
          </div>
        </section>
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        <Button disabled={pending} className="w-full">
          {pending
            ? t('กำลังบันทึก…', 'Saving…')
            : match
              ? t('บันทึกการแก้ไข', 'Save changes')
              : t('สร้างแมตช์และรับลิงก์', 'Create match & get invite link')}
          <ArrowUpRight size={18} />
        </Button>
      </div>
      <aside>
        <div className="card sticky-card">
          <p className="eyebrow">THE NEXT GREAT GAME</p>
          <h3>{t('นัดพร้อม เพื่อนพร้อม', 'Set up. Show up.')}</h3>
          <p className="muted text-sm">
            {t(
              'เริ่มจากรายละเอียด แล้วแชร์ลิงก์ให้แก๊ง ที่เหลือเราช่วยจัดการ',
              'Start with the details, then share the invite with your crew.',
            )}
          </p>
          <div className="stack mt-6">
            {[
              [CalendarDays, t('วันที่และเวลาใน Asia/Bangkok', 'Dates use Asia/Bangkok')],
              [MapPin, t('สนามที่ทุกคนไปถึงง่าย', 'A pitch everyone can find')],
              [Users, t('เพื่อนไม่ต้องสมัครสมาชิก', 'No signup needed for guests')],
            ].map(([Icon, label], i) => {
              const C = Icon as typeof Users;
              return (
                <div className="flex gap-3 text-sm muted" key={i}>
                  <C size={18} className="accent shrink-0" />
                  {label as string}
                </div>
              );
            })}
          </div>
        </div>
      </aside>
    </form>
  );
}
