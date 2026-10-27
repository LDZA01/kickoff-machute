'use client';
import { CheckboxOption } from '@/components/ui/checkbox';
import { Select } from '@/components/ui/select';
import * as Dialog from '@radix-ui/react-alert-dialog';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { PenLine, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/components/shared/locale';
import type { Participant } from '@/types/domain';
import { editParticipant } from '@/features/matches/actions';
import { groupRating } from '@/features/players/actions';
export function EditParticipant({
  match,
  player,
  groupId,
  canManage,
}: {
  match: string;
  player: Participant;
  groupId: string | null;
  canManage: boolean;
}) {
  const { t } = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          className="icon-btn"
          aria-label={t(`แก้ไข ${player.display_name}`, `Edit ${player.display_name}`)}
        >
          <PenLine size={14} />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog">
          <div className="flex justify-between">
            <Dialog.Title>{t('แก้ไขผู้เล่นในแมตช์', 'Edit match participant')}</Dialog.Title>
            <button
              className="icon-btn"
              onClick={() => setOpen(false)}
              aria-label={t('ปิด', 'Close')}
            >
              <X size={16} />
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const rating = f.get('rating') ? Number(f.get('rating')) : null;
              start(async () => {
                try {
                  await editParticipant(match, player.id, {
                    display_name: String(f.get('name')),
                    preferred_position: String(f.get('position')),
                    overall_rating: rating,
                  });
                  if (groupId && canManage && f.get('save_group') && rating !== null)
                    await groupRating(groupId, player.player_id, rating);
                  setOpen(false);
                  router.refresh();
                  toast.success(t('บันทึกผู้เล่นแล้ว', 'Participant updated'));
                } catch (e) {
                  toast.error((e as Error).message);
                }
              });
            }}
          >
            <div className="field">
              <label htmlFor="edit-player-name">{t('ชื่อเล่น', 'Nickname')}</label>
              <input
                id="edit-player-name"
                name="name"
                required
                maxLength={40}
                defaultValue={player.display_name}
                autoFocus
              />
            </div>
            <div className="field">
              <label htmlFor="edit-player-position">{t('ตำแหน่ง', 'Position')}</label>
              <Select
                id="edit-player-position"
                name="position"
                defaultValue={player.preferred_position}
                options={[
                  ...['GK', 'DEF', 'MID', 'FWD'].map((pos) => ({ value: pos, label: pos })),
                ]}
              />
            </div>
            <div className="field">
              <label htmlFor="edit-player-rating">{t('ทักษะ 1–10', 'Skill 1–10')}</label>
              <input
                id="edit-player-rating"
                name="rating"
                type="number"
                min={1}
                max={10}
                step={0.5}
                defaultValue={player.overall_rating ?? ''}
              />
            </div>
            {groupId && canManage && (
              <CheckboxOption
                name="save_group"
                label={t('บันทึกเรตติ้งนี้ในกลุ่มด้วย', 'Save this rating for the group')}
              />
            )}
            <Dialog.Description className="hint">
              {t(
                'เปลี่ยนเฉพาะข้อมูลในแมตช์นี้ ไม่แก้ไขบัญชีของผู้เล่น',
                'Updates this match entry, without changing the player’s account.',
              )}
            </Dialog.Description>
            <Button disabled={pending}>{t('บันทึก', 'Save')}</Button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
