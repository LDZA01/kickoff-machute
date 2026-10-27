'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/components/shared/locale';
import { createGroup, updateGroup } from './actions';
import type { Group } from '@/types/domain';
export function GroupForm({ group }: { group?: Group }) {
  const { t } = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  return (
    <form
      className="card"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const data = {
          name: String(f.get('name')),
          description: String(f.get('description')),
          default_players_per_team: Number(f.get('size')),
        };
        start(async () => {
          try {
            if (group) {
              await updateGroup(group.id, data);
              router.refresh();
            } else {
              const id = await createGroup(data);
              router.push(`/groups/${id}`);
            }
          } catch (e) {
            setError((e as Error).message);
          }
        });
      }}
    >
      <div className="field">
        <label htmlFor="group-name">{t('ชื่อกลุ่ม', 'Group name')}</label>
        <input
          id="group-name"
          name="name"
          required
          minLength={2}
          maxLength={80}
          defaultValue={group?.name}
        />
      </div>
      <div className="field">
        <label htmlFor="group-description">{t('เกี่ยวกับแก๊งของคุณ', 'About your crew')}</label>
        <textarea
          id="group-description"
          name="description"
          maxLength={1000}
          defaultValue={group?.description}
        />
      </div>
      <div className="field">
        <label htmlFor="group-size">
          {t('จำนวนผู้เล่นต่อทีมเริ่มต้น', 'Default players per team')}
        </label>
        <input
          type="number"
          name="size"
          id="group-size"
          min={2}
          max={20}
          defaultValue={group?.default_players_per_team ?? 5}
          required
        />
      </div>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      <Button disabled={pending}>
        {pending
          ? t('กำลังบันทึก…', 'Saving…')
          : group
            ? t('บันทึกกลุ่ม', 'Save group')
            : t('สร้างกลุ่ม', 'Create group')}
      </Button>
    </form>
  );
}
