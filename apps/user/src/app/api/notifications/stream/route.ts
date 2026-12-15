import { readSessionCookies } from '@/lib/patient-session';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: Request) {
  const { accessToken } = await readSessionCookies();
  if (!accessToken) return new Response(null, { status: 401 });
  try {
    const origin = new URL(process.env.NEXT_PUBLIC_API_BASE_URL ?? '');
    const local =
      process.env.NODE_ENV === 'development' &&
      ['localhost', '127.0.0.1'].includes(origin.hostname);
    if (
      (origin.protocol !== 'https:' && !(local && origin.protocol === 'http:')) ||
      origin.username ||
      origin.password ||
      origin.pathname !== '/' ||
      origin.search ||
      origin.hash
    )
      return new Response(null, { status: 503 });
    const upstream = await fetch(new URL('/api/v1/notifications/stream', origin), {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'text/event-stream' },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(55000)]),
    });
    if (
      !upstream.ok ||
      !upstream.body ||
      !upstream.headers.get('content-type')?.includes('text/event-stream')
    ) {
      await upstream.body?.cancel();
      return new Response(null, { status: upstream.ok ? 502 : upstream.status });
    }
    return new Response(upstream.body, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-store, no-transform',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
