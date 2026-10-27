import { requireUser } from '@/lib/auth';
import { getDashboard } from '@/lib/data';
import { MatchForm } from '@/features/matches/match-form';
import { Text } from '@/components/shared/locale';
export default async function NewMatch() {
  await requireUser('/matches/new');
  const data = await getDashboard();
  return (
    <div className="container page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">LET’S MAKE IT HAPPEN</p>
          <h1>
            <Text th="สร้างแมตช์ใหม่" en="Create a match" />
          </h1>
          <p className="muted">
            <Text
              th="สนามเดิมหรือสนามใหม่ เกมสนุกเริ่มตรงนี้"
              en="Your next great game starts with a few details."
            />
          </p>
        </div>
      </div>
      <MatchForm groups={data.groups} />
    </div>
  );
}
