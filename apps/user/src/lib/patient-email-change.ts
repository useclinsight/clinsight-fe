import 'server-only';

import { cookies } from 'next/headers';
import { z } from 'zod';
import { getPatientSession } from './patient-session';

const cookieName = 'patient_email_change';
const pendingSchema = z.object({
  userId: z.string().min(1),
  email: z.string().email().max(254),
  expiresAt: z.number().finite(),
});
const options = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

export async function readPendingEmailChange() {
  const jar = await cookies();
  const raw = jar.get(cookieName)?.value;
  if (!raw) return null;
  try {
    const parsed = pendingSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    const session = await getPatientSession();
    if (session.status !== 'ok' || session.patient.id !== parsed.data.userId) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export async function storePendingEmailChange(userId: string, email: string, expiresAt: number) {
  const jar = await cookies();
  // Keep the address briefly after expiry so a refresh can offer the same resend flow.
  jar.set(cookieName, JSON.stringify({ userId, email, expiresAt }), { ...options, maxAge: 3600 });
}

export async function clearPendingEmailChange() {
  (await cookies()).set(cookieName, '', { ...options, maxAge: 0 });
}
