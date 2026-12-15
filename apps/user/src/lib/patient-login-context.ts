import { uploadOrigin, type UploadOrigin } from './lab-upload';

export type LoginContinuation = { caseId: string; origin: UploadOrigin };
const caseIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function loginContinuation(value: unknown): LoginContinuation | undefined {
  if (!value || typeof value !== 'object') return;
  const input = value as Record<string, unknown>;
  if (typeof input.caseId !== 'string' || !caseIdPattern.test(input.caseId)) return;
  return { caseId: input.caseId, origin: uploadOrigin(input.origin ?? input.from) };
}

export function loginPath(continuation?: LoginContinuation) {
  return continuation
    ? `/login?caseId=${encodeURIComponent(continuation.caseId)}&from=${continuation.origin}`
    : '/login';
}

export function loginDestination(continuation?: LoginContinuation) {
  return continuation
    ? `/continue-report?caseId=${encodeURIComponent(continuation.caseId)}&from=${continuation.origin}`
    : '/dashboard';
}
