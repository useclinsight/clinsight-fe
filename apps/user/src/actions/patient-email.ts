'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { patientApi, patientRequest } from '@/lib/patient-api';
import { getPatientSession } from '@/lib/patient-session';
import {
  clearPendingEmailChange,
  readPendingEmailChange,
  storePendingEmailChange,
} from '@/lib/patient-email-change';

const requestSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(254),
  password: z.string().min(1, 'Enter your current password.').max(72),
});
const codeSchema = z.string().regex(/^\d{6}$/, 'Enter the six-digit code.');
type EmailResult<T> =
  | { success: true; data: T }
  | {
      success: false;
      message: string;
      kind: 'session' | 'invalid' | 'expired' | 'network' | 'limited';
    };

export async function requestPatientEmailChange(
  input: unknown,
): Promise<EmailResult<{ email: string; expiresAt: number }>> {
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success)
    return {
      success: false,
      kind: 'invalid',
      message: parsed.error.issues[0]?.message || 'Check your email and password.',
    };
  const session = await getPatientSession();
  if (session.status !== 'ok')
    return {
      success: false,
      kind: session.status === 'unavailable' ? 'network' : 'session',
      message:
        session.status === 'unavailable'
          ? 'Please check your connection and try again.'
          : 'Your session has expired. Please sign in again.',
    };
  const profile = await patientApi.getProfile();
  if (!profile.ok)
    return {
      success: false,
      kind: profile.status === 401 ? 'session' : 'network',
      message: profile.message,
    };
  if (profile.data.email.toLowerCase() === parsed.data.email.toLowerCase())
    return { success: false, kind: 'invalid', message: 'Enter a different email address.' };
  const result = await patientRequest<{ expires_in_seconds?: number } | null>(
    '/api/v1/users/me/email',
    { method: 'POST', body: JSON.stringify(parsed.data) },
  );
  if (!result.ok)
    return {
      success: false,
      kind: result.status === 429 ? 'limited' : result.status >= 500 ? 'network' : 'invalid',
      message: result.message,
    };
  const seconds = result.data?.expires_in_seconds;
  const ttl =
    typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0
      ? Math.min(3600, seconds)
      : 120;
  const expiresAt = Date.now() + ttl * 1000;
  await storePendingEmailChange(session.patient.id, parsed.data.email, expiresAt);
  return { success: true, data: { email: parsed.data.email, expiresAt } };
}

export async function verifyPatientEmailChange(
  input: unknown,
): Promise<EmailResult<{ email?: string }>> {
  const parsed = codeSchema.safeParse(input);
  if (!parsed.success)
    return { success: false, kind: 'invalid', message: 'Enter the six-digit code.' };
  const pending = await readPendingEmailChange();
  if (!pending)
    return {
      success: false,
      kind: 'session',
      message: 'This verification step has expired. Please start the email change again.',
    };
  if (pending.expiresAt <= Date.now())
    return {
      success: false,
      kind: 'expired',
      message: 'Your code has expired. Go back to request a new one.',
    };
  const result = await patientRequest<unknown>('/api/v1/users/me/email/verify', {
    method: 'POST',
    body: JSON.stringify({ token: parsed.data }),
  });
  if (!result.ok)
    return {
      success: false,
      kind:
        result.status === 429
          ? 'limited'
          : result.status === 410
            ? 'expired'
            : result.status >= 500
              ? 'network'
              : 'invalid',
      message: result.message || 'The code you entered is incorrect. Check again.',
    };
  await clearPendingEmailChange();
  const profile = await patientApi.getProfile();
  revalidatePath('/profile');
  revalidatePath('/profile/edit');
  revalidatePath('/profile/email');
  return { success: true, data: { email: profile.ok ? profile.data.email : undefined } };
}
