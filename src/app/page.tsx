import Link from 'next/link';
import { brand } from '@/lib/brand';
import {
  ArrowUpRight,
  ArrowRight,
  Shuffle,
  Users,
  ShieldCheck,
  Smartphone,
  Check,
  Share2,
  Zap,
  Dribbble,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/shared/locale';
import { LandingPitch } from '@/features/lineup/landing-pitch';
export default function Home() {
  return (
    <div className="container">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">FOR FRIENDS. FOR FOOTBALL.</p>
          <h1 className="hero-brand">
            {brand.wordmark}
            <span className="accent">.</span>
          </h1>
          <h2 className="hero-tagline">{brand.tagline}</h2>
          <p>
            <Text
              th="รวมแก๊งให้พร้อม จัดทีมให้แฟร์ แล้วไปสนุกกับเกมที่รัก จัดบอลกับเพื่อนได้ง่ายกว่าที่เคย"
              en="Less time organizing. More time on the pitch. Bring your people together and make every game a good one."
            />
          </p>
          <div className="actions">
            <Button asChild>
              <Link href="/matches/new">
                <Text th="สร้างแมตช์ของคุณ" en="Create your match" />
                <ArrowUpRight size={18} />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/join">
                <Text th="เข้าร่วมแมตช์" en="Join a match" />
                <ArrowRight size={17} />
              </Link>
            </Button>
          </div>
          <div className="hero-note">
            <div className="avatars">
              <span>MC</span>
              <span>MT</span>
              <span>FC</span>
            </div>
            <span>
              <Text
                th="ไม่ต้องมีบัญชีก็เข้าร่วมได้ แค่มีใจอยากเตะ"
                en="No account needed to join. Just bring your game."
              />
            </span>
          </div>
        </div>
        <div className="hero-visual">
          <span className="hero-cross">✳</span>
          <div className="hero-board">
            <div className="board-header">
              <div>
                <strong>THURSDAY NIGHT CLUB</strong>
                <small>19:00 · MACHUTE ARENA · 5-A-SIDE</small>
              </div>
              <span className="live-dot">GAME ON</span>
            </div>
            <LandingPitch />
            <div className="pitch-footer">
              <span>
                BLUE SQUAD <b style={{ color: 'var(--blue)' }}>7.2</b>
              </span>
              <span>VS</span>
              <span>
                RED SQUAD <b style={{ color: 'var(--red)' }}>7.1</b>
              </span>
            </div>
            <div className="demo-label">
              <Text
                th="ตัวอย่างการจัดทีม · ไม่มีข้อมูลจริง"
                en="Illustrative team preview · Demonstration only"
              />
            </div>
          </div>
          <div className="floating-card">
            <ShieldCheck size={28} />
            <div>
              <strong>
                <Text th="ทีมที่แฟร์ เกมที่สนุก" en="Balanced teams. Better games." />
              </strong>
              <small>
                <Text
                  th="ความต่างเฉลี่ยเพียง 0.1 คะแนนในตัวอย่าง"
                  en="Just 0.1 average rating difference in this example"
                />
              </small>
            </div>
          </div>
        </div>
      </section>
      <div className="ticker">
        <span>
          <Dribbble size={18} /> BUILT FOR THE BEAUTIFUL GAME
        </span>
        <span>
          <Shuffle size={18} /> FAIR TEAMS
        </span>
        <span>
          <Users size={18} /> YOUR FOOTBALL PEOPLE
        </span>
        <span>
          <Zap size={18} /> ZERO FUSS
        </span>
      </div>
      <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ALL THE SETUP. NONE OF THE STRESS.</p>
            <h2>
              MORE FOOTBALL.
              <br />
              <span className="accent">LESS GROUP CHAT.</span>
            </h2>
          </div>
          <p className="muted max-w-sm text-sm">
            <Text
              th="จากแชตที่วุ่นวาย สู่แมตช์ที่ทุกคนพร้อม ทุกอย่างที่คุณต้องใช้ก่อนลงสนาม ในที่เดียว"
              en="Turn the endless group chat into a game plan. Everything you need before kickoff, in one place."
            />
          </p>
        </div>
        <div className="grid-3">
          {[
            {
              icon: Users,
              n: '01',
              th: 'นัดเดียว รวมตัวครบ',
              en: 'Your crew. One link.',
              desc: 'สร้างแมตช์ แชร์ลิงก์ เพื่อนกรอกชื่อเล่นแล้วเข้าร่วมได้ทันที ไม่ต้องสมัครสมาชิก',
              de: 'Create a match, share a link, and let your friends join with just a nickname.',
            },
            {
              icon: Shuffle,
              n: '02',
              th: 'จัดทีมให้แฟร์ในคลิกเดียว',
              en: 'Fair teams, in one tap.',
              desc: 'จัดทีมตามทักษะและตำแหน่ง ล็อกผู้เล่น ปรับทีมได้เอง ไม่ต้องเริ่มใหม่ทุกครั้ง',
              de: 'Balance skill and positions. Lock your keeper, move a player, and rebalance as things change.',
            },
            {
              icon: Share2,
              n: '03',
              th: 'จัดเสร็จ แชร์ได้เลย',
              en: 'Ready. Set. Share.',
              desc: 'เห็นรายชื่อบนสนาม ส่งออกภาพสวย ๆ แล้วแชร์เข้าแชตกลุ่ม พร้อมลงสนาม',
              de: 'See your lineup on the pitch. Export a sharp team poster and drop it in the group chat.',
            },
          ].map((f) => (
            <article className="feature" key={f.n}>
              <span className="feature-no">/{f.n}</span>
              <f.icon className="feature-icon" size={32} strokeWidth={1.4} />
              <h3>
                <Text th={f.th} en={f.en} />
              </h3>
              <p>
                <Text th={f.desc} en={f.de} />
              </p>
            </article>
          ))}
        </div>
      </section>
      <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">FROM GROUP CHAT TO KICKOFF</p>
            <h2>
              FOUR STEPS.
              <br />
              ONE GREAT GAME.
            </h2>
          </div>
          <span className="section-number">THE PLAYBOOK / 01—04</span>
        </div>
        <div className="steps">
          {[
            [
              '01',
              'สร้างแมตช์',
              'Create a match',
              'เลือกเวลา สนาม และจำนวนผู้เล่น',
              'Pick a time, a pitch, and your squad size.',
            ],
            [
              '02',
              'ชวนเพื่อนมาเล่น',
              'Bring your people',
              'แชร์ลิงก์ให้เพื่อน ทุกคนเข้าร่วมได้',
              'One invite link. Everyone is welcome.',
            ],
            [
              '03',
              'จัดทีมให้พร้อม',
              'Find the balance',
              'จัดทีมอัตโนมัติ ปรับได้ตามใจ',
              'Generate fair teams, then make them yours.',
            ],
            [
              '04',
              'ไปสนุกกับเกม',
              'Go play',
              'แชร์ไลน์อัป แล้วเจอกันที่สนาม',
              'Share the lineup. See you on the pitch.',
            ],
          ].map((s) => (
            <div className="step" key={s[0]}>
              <b>{s[0]}</b>
              <h3>
                <Text th={s[1]} en={s[2]} />
              </h3>
              <p>
                <Text th={s[3]} en={s[4]} />
              </p>
            </div>
          ))}
        </div>
      </section>
      <div className="grid-2 pb-10">
        <div className="card">
          <Smartphone className="accent mb-5" />
          <h3>
            <Text th="สร้างมาเพื่อเพื่อนในแชต" en="Made for your group chat." />
          </h3>
          <p className="muted text-sm">
            <Text
              th="ใช้ง่ายบนมือถือ เปิดจาก LINE ได้ มีรายชื่อสำรองและอัปเดตผู้เล่นแบบเรียลไทม์"
              en="Mobile first. Open your invite from LINE, join in seconds, and see your squad update live."
            />
          </p>
        </div>
        <div className="card">
          <Check className="accent mb-5" />
          <h3>
            <Text th="เตะทุกสัปดาห์ก็ง่ายเหมือนเดิม" en="Same crew. Next week." />
          </h3>
          <p className="muted text-sm">
            <Text
              th="บันทึกกลุ่ม เรตติ้ง และสถานที่ สร้างนัดใหม่ได้โดยไม่ต้องกรอกใหม่ทุกครั้ง"
              en="Save your group, player ratings, and weekly settings. Make the next game even easier."
            />
          </p>
        </div>
      </div>
      <section className="cta-block">
        <div>
          <h2>THE PITCH IS CALLING.</h2>
          <p>
            <Text th="นัดต่อไป เริ่มได้เลย" en="Your next great game starts here." />
          </p>
        </div>
        <Button asChild>
          <Link href="/matches/new">
            <Text th="สร้างแมตช์แรก" en="Create your first match" />
            <ArrowUpRight size={20} />
          </Link>
        </Button>
      </section>
    </div>
  );
}
