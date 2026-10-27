import Link from 'next/link';
import { Text } from '@/components/shared/locale';
import { Button } from '@/components/ui/button';
export default function NotFound() {
  return (
    <div className="container page">
      <div className="empty">
        <p className="eyebrow justify-center">404 / OUT OF PLAY</p>
        <h1>
          <Text th="ไม่พบหน้าที่ต้องการ" en="This one went out of play." />
        </h1>
        <p>
          <Text
            th="ลิงก์อาจไม่ถูกต้อง หรือคุณอาจต้องเข้าสู่ระบบเพื่อดูแมตช์ส่วนตัว"
            en="The link may be invalid, or you may need to log in to view this private match."
          />
        </p>
        <div className="actions justify-center">
          <Button asChild>
            <Link href="/">
              <Text th="กลับหน้าหลัก" en="Back home" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/login">
              <Text th="เข้าสู่ระบบ" en="Log in" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
