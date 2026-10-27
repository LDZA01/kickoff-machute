'use client';
import { Select } from '@/components/ui/select';
import { useState, useTransition } from 'react';
import { Download, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/components/shared/locale';
import type { Lobby, TeamState } from '@/types/domain';
import { renderPoster, type PosterKind } from './render';
export function ExportPanel({
  lobby,
  state,
  invitationOnly = false,
}: {
  lobby: Lobby;
  state?: TeamState;
  invitationOnly?: boolean;
}) {
  const { t } = useLocale();
  const [kind, setKind] = useState<PosterKind>(invitationOnly ? 'invitation' : 'summary');
  const [story, setStory] = useState((state ?? lobby.team_state).teams.length > 6);
  const [pending, start] = useTransition();
  const [preview, setPreview] = useState('');
  const create = (share = false) =>
    start(async () => {
      try {
        const blob = await renderPoster(lobby, state ?? lobby.team_state, kind, story);
        const file = new File([blob], `machute-${kind}.png`, { type: 'image/png' });
        if (share && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: lobby.match.title });
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        a.click();
        if (preview) URL.revokeObjectURL(preview);
        setPreview(url);
        toast.success(t('ส่งออก PNG แล้ว', 'PNG exported'));
      } catch (e) {
        if ((e as Error).name !== 'AbortError')
          toast.error(t('ส่งออกไม่สำเร็จ กรุณาลองใหม่', 'Export failed. Please try again.'));
      }
    });
  return (
    <section className="card">
      <p className="eyebrow">TAKE IT TO THE GROUP CHAT</p>
      <h3>{t('ส่งออกโปสเตอร์', 'Export poster')}</h3>
      {!invitationOnly && (
        <div className="field">
          <label htmlFor="poster-kind">{t('รูปแบบ', 'Layout')}</label>
          <Select
            id="poster-kind"
            value={kind}
            onValueChange={(nextValue) => setKind(nextValue as PosterKind)}
            options={[
              { value: 'summary', label: t('สรุปทีม', 'Team summary') },
              { value: 'lineup', label: t('ไลน์อัปบนสนาม', 'Pitch lineup') },
              { value: 'invitation', label: t('โปสเตอร์ชวนเตะ', 'Match invitation') },
            ]}
          />
        </div>
      )}
      <div className="field">
        <label htmlFor="poster-size">{t('ขนาดภาพ', 'Image size')}</label>
        <Select
          id="poster-size"
          value={String(story)}
          onValueChange={(nextValue) => setStory(nextValue === 'true')}
          options={[
            { value: 'false', label: '1080 × 1350 · Chat / Feed' },
            { value: 'true', label: '1080 × 1920 · Story' },
          ]}
        />
      </div>
      <div className="actions">
        <Button disabled={pending} variant="outline" onClick={() => create()}>
          <Download size={16} />
          {pending ? t('กำลังสร้าง…', 'Exporting…') : t('ดาวน์โหลด PNG', 'Download PNG')}
        </Button>
        <Button
          disabled={pending}
          variant="outline"
          size="icon"
          onClick={() => create(true)}
          aria-label={t('แชร์ภาพ', 'Share image')}
        >
          <Share2 size={17} />
        </Button>
      </div>
      {preview && (
        <a href={preview} download={`machute-${kind}.png`} className="hint accent block mt-4">
          {t('แตะที่นี่เพื่อบันทึกภาพอีกครั้ง', 'Tap here to save the image again')} ↗
        </a>
      )}
    </section>
  );
}
