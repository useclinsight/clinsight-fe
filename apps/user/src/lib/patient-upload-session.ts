import 'server-only';

import { redirect } from 'next/navigation';
import { getPatientSession } from './patient-session';

export async function requirePatientUploadSession(next: string) {
  const session = await getPatientSession();
  if (session.status === 'signed-out') redirect('/login');
  if (session.status === 'refresh') redirect(`/api/auth/refresh?next=${encodeURIComponent(next)}`);
}
