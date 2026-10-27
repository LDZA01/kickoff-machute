'use client';
import { createContext, useContext, useState } from 'react';
const Context = createContext<{
  locale: string;
  t: (th: string, en: string) => string;
  setLocale: (v: string) => void;
}>({ locale: 'th', t: (th) => th, setLocale: () => {} });
export function LocaleProvider({
  children,
  initial = 'th',
}: {
  children: React.ReactNode;
  initial?: string;
}) {
  const [locale, set] = useState(initial);
  const setLocale = (v: string) => {
    set(v);
    document.cookie = `ko_lang=${v};path=/;max-age=31536000;SameSite=Lax`;
    document.documentElement.lang = v;
  };
  return (
    <Context.Provider value={{ locale, t: (th, en) => (locale === 'th' ? th : en), setLocale }}>
      {children}
    </Context.Provider>
  );
}
export const useLocale = () => useContext(Context);
export function Text({ th, en }: { th: string; en: string }) {
  const { t } = useLocale();
  return <>{t(th, en)}</>;
}
export const statuses: Record<string, [string, string]> = {
  open: ['เปิดรับสมัคร', 'Open'],
  draft: ['ร่าง', 'Draft'],
  closed: ['ปิดรับสมัคร', 'Closed'],
  completed: ['จบแล้ว', 'Completed'],
  cancelled: ['ยกเลิก', 'Cancelled'],
  full: ['เต็มแล้ว', 'Full'],
  confirmed: ['ยืนยันแล้ว', 'Confirmed'],
  waitlisted: ['รอคิว', 'Waitlisted'],
};
export function Status({ value }: { value: string }) {
  const { t } = useLocale();
  const v = statuses[value] ?? [value, value];
  return (
    <span className={`badge status-${value}`}>
      <i />
      {t(...v)}
    </span>
  );
}
