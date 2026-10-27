import Link from 'next/link';
import { brand } from '@/lib/brand';
import { ArrowUpRight, Dribbble, LayoutDashboard, Users, Plus } from 'lucide-react';
import { currentUser } from '@/lib/supabase/server';
import { Text } from '@/components/shared/locale';
import { HeaderActions } from './header-actions';
export async function Header() {
  const user = process.env.NEXT_PUBLIC_SUPABASE_URL ? await currentUser() : null;
  return (
    <header className="header">
      <Link href="/" className="brand">
        <span className="brand-icon">
          <Dribbble size={24} />
        </span>
        <span>
          {brand.wordmark}
          <small>{brand.secondary}</small>
        </span>
      </Link>
      <nav className="desktop-nav" aria-label="Main">
        <Link href="/dashboard">
          <LayoutDashboard size={16} />
          <Text th="แดชบอร์ด" en="Dashboard" />
        </Link>
        <Link href="/groups">
          <Users size={16} />
          <Text th="กลุ่มฟุตบอล" en="Groups" />
        </Link>
        <Link href="/matches/new">
          <Plus size={16} />
          <Text th="สร้างแมตช์" en="Create match" />
        </Link>
      </nav>
      <div className="header-right">
        <HeaderActions signedIn={!!user} />
        {!user && (
          <Link href="/login" className="login-link">
            <Text th="เข้าสู่ระบบ" en="Log in" />
            <ArrowUpRight size={16} />
          </Link>
        )}
      </div>
    </header>
  );
}
