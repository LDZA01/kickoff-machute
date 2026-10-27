'use client';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/components/shared/locale';
import { authenticate, googleLogin } from './actions';
export function AuthForm({ signup = false, next }: { signup?: boolean; next?: string }) {
  const { t } = useLocale();
  const [pending, start] = useTransition();
  const [feedback, setFeedback] = useState('');
  return (
    <div className="card auth-card">
      <p className="eyebrow">YOUR NEXT GAME STARTS HERE</p>
      <h2>
        {signup
          ? t('มาเป็นส่วนหนึ่งของทีม', 'Join the club')
          : t('ยินดีต้อนรับกลับ', 'Welcome back')}
      </h2>
      <p className="muted">
        {t('จัดบอลนัดต่อไปให้เป็นเรื่องง่าย', 'A better way to get the game together.')}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          start(async () => {
            const result = await authenticate({
              email: String(f.get('email')),
              password: String(f.get('password')),
              display_name: String(f.get('display_name') || ''),
              signup,
              next,
            });
            setFeedback(result?.error || result?.message || '');
          });
        }}
      >
        {signup && (
          <div className="field">
            <label htmlFor="display_name">{t('ชื่อเล่น', 'Nickname')}</label>
            <input
              id="display_name"
              name="display_name"
              required
              maxLength={40}
              autoComplete="nickname"
            />
          </div>
        )}
        <div className="field">
          <label htmlFor="email">{t('อีเมล', 'Email')}</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="field">
          <label htmlFor="password">{t('รหัสผ่าน', 'Password')}</label>
          <input
            id="password"
            name="password"
            type="password"
            minLength={8}
            maxLength={128}
            autoComplete={signup ? 'new-password' : 'current-password'}
            required
          />
          <p className="hint">{t('อย่างน้อย 8 ตัวอักษร', 'At least 8 characters')}</p>
        </div>
        {feedback && (
          <div className="notice" role="status">
            {feedback}
          </div>
        )}
        <Button disabled={pending}>
          {pending
            ? t('กำลังดำเนินการ…', 'Working…')
            : signup
              ? t('สร้างบัญชี', 'Create account')
              : t('เข้าสู่ระบบ', 'Log in')}
          <ArrowUpRight size={18} />
        </Button>
      </form>
      {process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === 'true' && (
        <>
          <div className="divider">{t('หรือ', 'or')}</div>
          <Button
            variant="outline"
            className="w-full"
            onClick={() =>
              start(async () => {
                const result = await googleLogin();
                if (result?.error) setFeedback(result.error);
              })
            }
          >
            Google
          </Button>
        </>
      )}
      <p className="hint mt-6">
        {signup ? t('มีบัญชีแล้ว?', 'Already have an account?') : t('ยังไม่มีบัญชี?', 'New here?')}{' '}
        <Link className="accent" href={signup ? '/login' : '/signup'}>
          {signup ? t('เข้าสู่ระบบ', 'Log in') : t('สมัครสมาชิก', 'Sign up')}
        </Link>
      </p>
    </div>
  );
}
