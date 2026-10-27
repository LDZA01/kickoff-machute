import type { Metadata } from 'next';
import { brand } from '@/lib/brand';
import { cookies } from 'next/headers';
import { Toaster } from 'sonner';
import { Header } from '@/components/layout/header';
import { LocaleProvider } from '@/components/shared/locale';
import './globals.css';
import '@/styles/controls.css';
export const metadata: Metadata = {
  title: {
    default: `${brand.name} | ${brand.tagline}`,
    template: `%s · ${brand.name}`,
  },
  description: 'Machute — รวมเพื่อน จัดทีมให้แฟร์ แล้วไปเตะบอล — Football, organized.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
};
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = (await cookies()).get('ko_lang')?.value ?? 'th';
  return (
    <html lang={locale}>
      <body>
        <LocaleProvider initial={locale}>
          <a href="#main" className="skip-link">
            Skip to content
          </a>
          <Header />
          <main id="main">{children}</main>
          <footer className="footer">
            <span className="brand-word">
              {brand.wordmark}
              <small>{brand.secondary}</small>
            </span>
            <span>{brand.tagline}</span>
            <small>© {new Date().getFullYear()} Machute · Made for the beautiful game.</small>
          </footer>
          <Toaster theme="dark" richColors position="bottom-center" />
        </LocaleProvider>
      </body>
    </html>
  );
}
