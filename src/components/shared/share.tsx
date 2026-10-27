'use client';
import { useState } from 'react';
import { Copy, Share2, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useLocale } from './locale';
export function Share({ path, title }: { path: string; title: string }) {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState('');
  const url = () => new URL(path, window.location.origin).href;
  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      toast.success(t('คัดลอกลิงก์แล้ว', 'Link copied'));
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setFallback(url());
    }
  }
  return (
    <div>
      <div className="actions">
        <Button variant="outline" size="sm" onClick={copy}>
          {copied ? <Check size={16} /> : <Copy size={16} />} {t('คัดลอกลิงก์', 'Copy link')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            try {
              if (navigator.share) await navigator.share({ title, url: url() });
              else await copy();
            } catch (e) {
              if ((e as Error).name !== 'AbortError') await copy();
            }
          }}
        >
          <Share2 size={16} />
          {t('แชร์', 'Share')}
        </Button>
      </div>
      {fallback && (
        <>
          <label className="mt-3" htmlFor="copy-fallback">
            {t('แตะค้างเพื่อคัดลอก', 'Select and copy the link')}
          </label>
          <input
            id="copy-fallback"
            className="share-input"
            readOnly
            value={fallback}
            onFocus={(e) => e.target.select()}
          />
        </>
      )}
    </div>
  );
}
