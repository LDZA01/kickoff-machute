import 'server-only';
import { cookies } from 'next/headers';
import { randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { currentUser } from './supabase/server';
export async function requireUser(next = '/dashboard') {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}
export async function guestToken(create = false) {
  const jar = await cookies();
  let token = jar.get('ko_guest')?.value;
  if (!token && create) {
    token = randomBytes(32).toString('hex');
    jar.set('ko_guest', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return token ?? null;
}
