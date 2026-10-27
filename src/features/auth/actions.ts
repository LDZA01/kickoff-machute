'use server';
import { z } from 'zod';
import { redirect } from 'next/navigation';
import { serverClient } from '@/lib/supabase/server';
import { safeNext } from '@/lib/utils';
import { guestToken } from '@/lib/auth';
export async function authenticate(input: {
  email: string;
  password: string;
  display_name?: string;
  signup: boolean;
  next?: string;
}) {
  const schema = z.object({
    email: z.email(),
    password: z.string().min(8).max(128),
    display_name: z.string().trim().max(40).optional(),
    signup: z.boolean(),
    next: z.string().optional(),
  });
  const v = schema.safeParse(input);
  if (!v.success)
    return {
      error:
        'กรุณากรอกอีเมลและรหัสผ่านอย่างน้อย 8 ตัวอักษร / Check your email and password (8+ characters)',
    };
  const sb = await serverClient();
  const { error, data } = input.signup
    ? await sb.auth.signUp({
        email: input.email,
        password: input.password,
        options: {
          data: { display_name: input.display_name || 'Player' },
          emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/auth/callback`,
        },
      })
    : await sb.auth.signInWithPassword({ email: input.email, password: input.password });
  if (error)
    return {
      error: input.signup
        ? 'สมัครไม่สำเร็จ กรุณาลองใหม่ / Unable to sign up. Please try again.'
        : 'อีเมลหรือรหัสผ่านไม่ถูกต้อง / Invalid email or password',
    };
  if (input.signup && !data.session)
    return { message: 'ตรวจสอบอีเมลเพื่อยืนยันบัญชี / Check your email to confirm your account' };
  const token = await guestToken();
  if (token) await sb.rpc('link_guest', { p_token: token });
  redirect(safeNext(input.next ?? null));
}
export async function logout() {
  const sb = await serverClient();
  await sb.auth.signOut();
  redirect('/');
}
export async function googleLogin() {
  if (process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED !== 'true')
    return { error: 'Google OAuth ยังไม่ได้ตั้งค่า / Google sign-in is not configured' };
  const sb = await serverClient();
  const { data, error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback` },
  });
  if (error) return { error: 'เข้าสู่ระบบไม่สำเร็จ / Unable to sign in' };
  redirect(data.url);
}
