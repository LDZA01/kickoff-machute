import { brand } from '@/lib/brand';
import type { Lobby, TeamState } from '@/types/domain';
import { coordinates } from '@/features/lineup/pitch';
export type PosterKind = 'summary' | 'lineup' | 'invitation';
function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  width: number,
  lineHeight: number,
) {
  let line = '',
    row = 0;
  for (const char of Array.from(text)) {
    if (ctx.measureText(line + char).width > width && line) {
      ctx.fillText(line, x, y + row * lineHeight);
      line = '';
      row++;
    }
    line += char;
  }
  if (line) ctx.fillText(line, x, y + row * lineHeight);
  return (row + 1) * lineHeight;
}
export async function renderPoster(
  lobby: Lobby,
  state: TeamState,
  kind: PosterKind,
  story: boolean,
) {
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = story ? 1920 : 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const w = canvas.width,
    h = canvas.height;
  ctx.fillStyle = '#101B17';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#B7F65A';
  ctx.font = '800 68px "Barlow Condensed", sans-serif';
  ctx.fillText(brand.wordmark, 60, 94);
  ctx.fillStyle = '#ADBDB2';
  ctx.font = '18px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(brand.secondary, 1020, 85);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ADBDB2';
  ctx.font = '20px "Noto Sans Thai", sans-serif';
  ctx.fillText(brand.tagline.toUpperCase(), 60, 130);
  ctx.fillStyle = '#F6F8F6';
  ctx.font = '700 44px "Noto Sans Thai", sans-serif';
  let y = 200;
  y += wrap(ctx, lobby.match.title, 60, y, 960, 58);
  ctx.fillStyle = '#ADBDB2';
  ctx.font = '24px "Noto Sans Thai", sans-serif';
  ctx.fillText(
    new Intl.DateTimeFormat('th-TH', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: lobby.match.timezone,
    }).format(new Date(lobby.match.starts_at)),
    60,
    y + 20,
  );
  y += wrap(ctx, lobby.match.location_name, 60, y + 63, 960, 34) + 90;
  const players = lobby.participants.filter((p) => p.status === 'confirmed');
  if (kind === 'invitation') {
    ctx.fillStyle = '#B7F65A';
    ctx.font = '800 128px "Barlow Condensed", sans-serif';
    ctx.fillText('GAME ON.', 60, y + 150);
    ctx.fillStyle = '#F6F8F6';
    ctx.font = '34px "Noto Sans Thai", sans-serif';
    ctx.fillText(`${players.length} / ${lobby.match.capacity} PLAYERS`, 60, y + 235);
    ctx.font = '25px "Noto Sans Thai", sans-serif';
    ctx.fillStyle = '#ADBDB2';
    ctx.fillText('รวมเพื่อน จัดทีม แล้วเจอกันที่สนาม', 60, y + 300);
    ctx.font = '18px sans-serif';
    wrap(ctx, `${window.location.origin}/matches/${lobby.match.id}`, 60, y + 365, 960, 28);
  } else {
    const cols = state.teams.length > 4 ? 3 : 2;
    const rows = Math.ceil(state.teams.length / cols);
    const cardW = (960 - (cols - 1) * 24) / cols;
    const cardH = (h - y - 110 - (rows - 1) * 24) / rows;
    state.teams.forEach((team, i) => {
      const x = 60 + (i % cols) * (cardW + 24),
        top = y + Math.floor(i / cols) * (cardH + 24);
      ctx.fillStyle = '#1A2922';
      ctx.fillRect(x, top, cardW, cardH);
      ctx.fillStyle = team.color;
      ctx.fillRect(x, top, cardW, 5);
      ctx.font = '700 29px "Noto Sans Thai", sans-serif';
      wrap(ctx, team.name, x + 20, top + 50, cardW - 40, 32);
      const assignments = state.assignments
        .filter((a) => a.team_index === i)
        .sort(
          (a, b) =>
            Number(players.find((p) => p.id === b.participant_id)?.preferred_position === 'GK') -
            Number(players.find((p) => p.id === a.participant_id)?.preferred_position === 'GK'),
        );
      if (kind === 'lineup') {
        const pitchY = top + 80,
          pitchH = cardH - 95;
        ctx.fillStyle = '#254733';
        ctx.fillRect(x + 12, pitchY, cardW - 24, pitchH);
        ctx.strokeStyle = '#d9f8d655';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 24, pitchY + 12, cardW - 48, pitchH - 24);
        ctx.beginPath();
        ctx.moveTo(x + 24, pitchY + pitchH / 2);
        ctx.lineTo(x + cardW - 24, pitchY + pitchH / 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(x + cardW / 2, pitchY + pitchH / 2, 40, 35, 0, 0, Math.PI * 2);
        ctx.stroke();
        assignments.forEach((a, j) => {
          const p = players.find((p) => p.id === a.participant_id);
          if (!p) return;
          const point = coordinates(j, assignments.length);
          const px = x + ((a.pitch_x ?? point.x) / 100) * cardW,
            py = pitchY + ((a.pitch_y ?? point.y) / 100) * (pitchH - 35);
          ctx.fillStyle = team.color;
          ctx.beginPath();
          ctx.arc(px, py, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.font = `500 ${cols === 3 ? 13 : 17}px "Noto Sans Thai", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(p.display_name, px, py + 36, cardW / 2 - 15);
          ctx.textAlign = 'left';
        });
      } else {
        const lineHeight = Math.min(41, Math.max(1, cardH - 105) / Math.max(1, assignments.length));
        const fontSize = Math.min(25, lineHeight * 0.7);
        ctx.font = `500 ${fontSize}px "Noto Sans Thai", sans-serif`;
        assignments.forEach((a, j) => {
          const p = players.find((p) => p.id === a.participant_id);
          if (!p) return;
          ctx.fillStyle = team.color;
          ctx.fillText(String(j + 1).padStart(2, '0'), x + 20, top + 100 + j * lineHeight);
          ctx.fillStyle = '#F6F8F6';
          ctx.fillText(p.display_name, x + 60, top + 100 + j * lineHeight, cardW - 80);
        });
      }
    });
    const assigned = new Set(state.assignments.map((a) => a.participant_id));
    const bench = players.filter((p) => !assigned.has(p.id));
    if (bench.length) {
      ctx.fillStyle = '#ADBDB2';
      ctx.font = '14px "Noto Sans Thai", sans-serif';
      ctx.fillText(`BENCH / ${bench.map((p) => p.display_name).join(' · ')}`, 60, h - 68, 960);
    }
  }
  ctx.fillStyle = '#ADBDB2';
  ctx.font = '17px sans-serif';
  ctx.fillText('MADE FOR THE BEAUTIFUL GAME.', 60, h - 35);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed'))),
      'image/png',
    ),
  );
}
