'use client';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useLocale } from './locale';
export function Confirm({
  children,
  title,
  onConfirm,
}: {
  children: React.ReactNode;
  title: string;
  onConfirm: () => Promise<void>;
}) {
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const { t } = useLocale();
  return (
    <AlertDialog.Root open={open} onOpenChange={setOpen}>
      <AlertDialog.Trigger asChild>{children}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="dialog-overlay" />
        <AlertDialog.Content className="dialog">
          <AlertDialog.Title>{title}</AlertDialog.Title>
          <AlertDialog.Description>
            {t(
              'ตรวจสอบก่อนดำเนินการ การเปลี่ยนแปลงจะมีผลกับแมตช์นี้',
              'Review this change. It will affect this match.',
            )}
          </AlertDialog.Description>
          <div className="actions">
            <AlertDialog.Cancel asChild>
              <Button variant="outline">{t('กลับ', 'Back')}</Button>
            </AlertDialog.Cancel>
            <Button
              disabled={pending}
              variant="destructive"
              onClick={() =>
                start(async () => {
                  try {
                    await onConfirm();
                    setOpen(false);
                    toast.success(t('เรียบร้อย', 'Done'));
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                })
              }
            >
              {pending ? t('กำลังบันทึก…', 'Saving…') : t('ยืนยัน', 'Confirm')}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
export function Empty({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-ball">＋</div>
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
    </div>
  );
}
