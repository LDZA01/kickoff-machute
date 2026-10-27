'use client';
import { Select } from '@/components/ui/select';
import * as Dialog from '@radix-ui/react-alert-dialog';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/components/shared/locale';
import { addParticipant } from '@/features/matches/actions';
export function LateParticipant({
  match,
  disabled = false,
}: {
  match: string;
  disabled?: boolean;
}) {
  const { t } = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant="outline" size="sm" disabled={disabled}>
          <Plus size={16} />
          {t('เพิ่มผู้เล่นที่มาสาย', 'Add late player')}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog">
          <Dialog.Title>
            {t('เพิ่มผู้เล่นโดยผู้จัด', 'Add an organizer-managed player')}
          </Dialog.Title>
          <Dialog.Description className="hint mt-3">
            {t(
              'ผู้จัดจะดูแลรายชื่อนี้ หากผู้เล่นต้องการจัดการด้วยตัวเอง ให้เข้าร่วมผ่านลิงก์แทน',
              'You manage this entry. Players who want to manage their own spot should join through the invitation.',
            )}
          </Dialog.Description>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              start(async () => {
                try {
                  await addParticipant(match, {
                    display_name: String(f.get('name')),
                    preferred_position: String(f.get('position')),
                    overall_rating: f.get('rating') ? Number(f.get('rating')) : null,
                  });
                  setOpen(false);
                  router.refresh();
                  toast.success(t('เพิ่มผู้เล่นแล้ว', 'Player added'));
                } catch (e) {
                  toast.error((e as Error).message);
                }
              });
            }}
          >
            <div className="field">
              <label htmlFor="late-name">{t('ชื่อเล่น', 'Nickname')}</label>
              <input id="late-name" name="name" required maxLength={40} />
            </div>
            <div className="field">
              <label htmlFor="late-position">{t('ตำแหน่ง', 'Position')}</label>
              <Select
                id="late-position"
                name="position"
                defaultValue="MID"
                options={[...['GK', 'DEF', 'MID', 'FWD'].map((p) => ({ value: p, label: p }))]}
              />
            </div>
            <div className="field">
              <label htmlFor="late-rating">
                {t('ทักษะ 1–10 (ไม่บังคับ)', 'Skill 1–10 (optional)')}
              </label>
              <input id="late-rating" name="rating" type="number" min={1} max={10} step={0.5} />
            </div>
            <div className="actions">
              <Dialog.Cancel asChild>
                <Button variant="outline" type="button">
                  {t('กลับ', 'Back')}
                </Button>
              </Dialog.Cancel>
              <Button disabled={pending}>{t('เพิ่มผู้เล่น', 'Add player')}</Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
