import { redirect } from 'next/navigation';
import { FloConversation } from '@/components/patient/chat/FloConversation';
import { SessionKeepAlive } from '@/components/patient/SessionKeepAlive';
import { getPatientSession } from '@/lib/patient-session';
import { guestLabFileLimitMb } from '@/lib/guest-lab-file';
import { uploadOrigin } from '@/lib/lab-upload';

export default async function PatientChatPage({
  params,
  searchParams,
}: {
  params: Promise<{ caseId: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const session = await getPatientSession();
  if (session.status === 'signed-out') redirect('/login');
  const { caseId } = await params;
  const { from } = await searchParams;
  if (session.status === 'refresh')
    redirect(
      `/api/auth/refresh?next=${encodeURIComponent('/chat/' + caseId + (from === 'home' || from === 'notifications' ? '?from=' + from : ''))}`,
    );
  return (
    <>
      <SessionKeepAlive />
      <FloConversation
        key={caseId}
        caseId={caseId}
        mode="patient"
        returnTo={
          from === 'notifications' ? 'notifications' : from ? uploadOrigin(from) : 'insights'
        }
        uploadLimitMb={guestLabFileLimitMb()}
      />
    </>
  );
}
