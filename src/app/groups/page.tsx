import Link from 'next/link';
import { Plus, Users } from 'lucide-react';
import { requireUser } from '@/lib/auth';
import { getDashboard } from '@/lib/data';
import { Text } from '@/components/shared/locale';
import { Button } from '@/components/ui/button';
export default async function Groups() {
  await requireUser();
  const data = await getDashboard();
  return (
    <div className="container page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR PEOPLE. YOUR GAME.</p>
          <h1>
            <Text th="กลุ่มฟุตบอลของคุณ" en="Your football groups" />
          </h1>
        </div>
        <Button asChild>
          <Link href="/groups/new">
            <Plus size={17} />
            <Text th="สร้างกลุ่ม" en="Create group" />
          </Link>
        </Button>
      </div>
      {data.groups.length ? (
        <div className="grid-3">
          {data.groups.map((g) => (
            <Link href={`/groups/${g.id}`} key={g.id} className="card match-card">
              <Users className="accent mb-5" />
              <h3>{g.name}</h3>
              <p className="muted">{g.description}</p>
              <span className="badge">{g.role}</span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty">
          <h2>
            <Text th="ฟุตบอลสนุกกว่าเมื่อเล่นกับเพื่อน" en="Football is better with your people." />
          </h2>
          <p>
            <Text
              th="สร้างกลุ่ม เก็บโปรไฟล์ แล้วนัดเตะประจำ"
              en="Create a group and make football a weekly thing."
            />
          </p>
          <Button asChild>
            <Link href="/groups/new">
              <Text th="สร้างกลุ่มแรก" en="Create your first group" />
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
