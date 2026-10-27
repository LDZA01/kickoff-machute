import { z } from 'zod';
import { rpc } from '@/lib/data';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export async function GET(request: Request, { params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params;
  if (!z.uuid().safeParse(matchId).success) return new Response(null, { status: 404 });
  const first = await rpc<number | null>('match_version', { p_match: matchId });
  if (first === null) return new Response(null, { status: 404 });
  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setInterval> | undefined;
  let stop: ReturnType<typeof setTimeout> | undefined;
  let closed = false;
  let busy = false;
  let latest = first;
  const stream = new ReadableStream({
    start(controller) {
      function close() {
        if (closed) return;
        closed = true;
        clearInterval(timer);
        clearTimeout(stop);
        controller.close();
      }
      request.signal.addEventListener('abort', close, { once: true });
      controller.enqueue(encoder.encode(`data: ${latest}\n\n`));
      timer = setInterval(async () => {
        if (closed || busy) return;
        busy = true;
        try {
          const version = await rpc<number | null>('match_version', { p_match: matchId });
          if (version === null) {
            close();
            return;
          }
          if (!closed && version !== latest) {
            latest = version;
            controller.enqueue(encoder.encode(`data: ${latest}\n\n`));
          } else if (!closed) controller.enqueue(encoder.encode(': heartbeat\n\n'));
        } catch {
          close();
        } finally {
          busy = false;
        }
      }, 3000);
      stop = setTimeout(close, 50000);
    },
    cancel() {
      closed = true;
      clearInterval(timer);
      clearTimeout(stop);
    },
  });
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'private, no-cache, no-store',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
