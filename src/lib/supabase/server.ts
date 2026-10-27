import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
export async function serverClient() {
  const jar = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('กรุณาตั้งค่า Supabase ใน .env.local');
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        try {
          values.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          /* Server Components use proxy for cookie refresh. */
        }
      },
    },
  });
}
export async function currentUser() {
  const sb = await serverClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  return user;
}
