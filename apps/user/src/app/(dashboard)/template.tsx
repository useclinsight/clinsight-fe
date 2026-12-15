import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { SessionKeepAlive } from '@/components/patient/SessionKeepAlive';
import { PatientNavigationShell } from '@/components/patient/PatientNavigationShell';
import { getPatientSession } from '@/lib/patient-session';
import { patientApi } from '@/lib/patient-api';

export default async function PatientPageTemplate({ children }: { children: React.ReactNode }) {
  const session = await getPatientSession();
  if (session.status !== 'ok') {
    if (session.status === 'signed-out') redirect('/login');
    // A refresh already succeeded but the session is still invalid — break the loop.
    const jar = await cookies();
    if (jar.get('auth_retry')?.value === 'ok') redirect('/api/auth/logout?reason=refresh_failed');
    const pathname = (await headers()).get('x-matched-path') ?? '/';
    redirect(`/api/auth/refresh?next=${encodeURIComponent(pathname)}`);
  }

  const unread = await patientApi.unreadCount();

  return (
    <PatientNavigationShell
      firstName={session.patient.first_name}
      lastName={session.patient.last_name}
      unreadCount={unread.ok ? unread.data.unread : 0}
    >
      <SessionKeepAlive />
      {children}
    </PatientNavigationShell>
  );
}
