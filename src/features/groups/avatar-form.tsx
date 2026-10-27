'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/components/shared/locale';
import { uploadGroupAvatar } from './actions';
export function AvatarForm({ group }: { group: string }) {
  const { t } = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  return (
    <form
      className="card mt-5"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        setError('');
        start(async () => {
          try {
            await uploadGroupAvatar(group, form);
            router.refresh();
            toast.success(t('เปลี่ยนรูปกลุ่มแล้ว', 'Group avatar updated'));
          } catch (e) {
            setError((e as Error).message);
          }
        });
      }}
    >
      <h3>{t('รูปกลุ่ม', 'Group avatar')}</h3>
      <div className="field">
        <label htmlFor="avatar-file">PNG, JPEG, WebP · max 800 KB</label>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          id="avatar-file"
          name="avatar"
          required
        />
      </div>
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      <Button disabled={pending}>
        {pending ? t('กำลังอัปโหลด…', 'Uploading…') : t('อัปโหลดรูปกลุ่ม', 'Upload group avatar')}
      </Button>
    </form>
  );
}
