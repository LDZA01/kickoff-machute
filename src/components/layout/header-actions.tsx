'use client';
import Link from 'next/link';
import { LogOut, UserRound } from 'lucide-react';
import { useLocale } from '@/components/shared/locale';
import { logout } from '@/features/auth/actions';
export function HeaderActions({ signedIn }: { signedIn: boolean }) {
  const { locale, setLocale, t } = useLocale();
  return (
    <>
      <button
        className="language"
        onClick={() => setLocale(locale === 'th' ? 'en' : 'th')}
        aria-label={t('เปลี่ยนภาษา', 'Change language')}
      >
        {locale === 'th' ? 'EN' : 'ไทย'}
      </button>
      {signedIn && (
        <>
          <Link href="/dashboard" className="icon-btn" aria-label={t('บัญชีของฉัน', 'My account')}>
            <UserRound size={20} />
          </Link>
          <form action={logout}>
            <button className="icon-btn" aria-label={t('ออกจากระบบ', 'Log out')}>
              <LogOut size={18} />
            </button>
          </form>
        </>
      )}
    </>
  );
}
