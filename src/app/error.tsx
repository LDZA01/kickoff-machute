'use client';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/components/shared/locale';
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { t } = useLocale();
  return (
    <div className="container page">
      <div className="empty">
        <p className="eyebrow justify-center">A SMALL DETOUR</p>
        <h1>{t('สะดุดนิดหน่อย', 'A little offside.')}</h1>
        <p>
          {t(
            'โหลดข้อมูลไม่สำเร็จ กรุณาลองอีกครั้ง หากยังไม่ได้ โปรดตรวจสอบการเชื่อมต่อ Supabase',
            'We couldn’t load this page. Try again, or check your Supabase connection.',
          )}
        </p>
        <Button onClick={reset}>{t('ลองอีกครั้ง', 'Try again')}</Button>
      </div>
    </div>
  );
}
