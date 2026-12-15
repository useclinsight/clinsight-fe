import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getGuestId } from '@/lib/patient-guest';
import { loginContinuation, loginPath } from '@/lib/patient-login-context';

export async function GET(request: NextRequest) {
  const continuation = loginContinuation({
    caseId: request.nextUrl.searchParams.get('caseId'),
    from: request.nextUrl.searchParams.get('from'),
  });
  try {
    const destination = new URL(
      process.env.NEXT_PUBLIC_GOOGLE_AUTH_API_URL ||
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1/auth/google`,
    );
    const local =
      process.env.NODE_ENV === 'development' &&
      ['127.0.0.1', 'localhost'].includes(destination.hostname);
    if (
      (destination.protocol !== 'https:' && !(local && destination.protocol === 'http:')) ||
      destination.username ||
      destination.password
    )
      throw new Error('Invalid Google auth URL');
    const callback = new URL(
      loginPath(continuation),
      process.env.NEXT_PUBLIC_APP_URL?.trim() || request.nextUrl.origin,
    );
    destination.searchParams.set('role', 'patient');
    destination.searchParams.set('platform', 'web');
    destination.searchParams.set('device_id', randomUUID());
    destination.searchParams.set('return_url', callback.toString());
    destination.searchParams.set('redirect_uri', callback.toString());
    const guestSessionId = await getGuestId();
    if (guestSessionId) destination.searchParams.set('guest_session_id', guestSessionId);
    const response = NextResponse.redirect(destination);
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    return response;
  } catch {
    const fallback = new URL(loginPath(continuation), request.nextUrl.origin);
    fallback.searchParams.set('oauth_error', 'unavailable');
    return NextResponse.redirect(fallback);
  }
}
