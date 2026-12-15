import { redirect } from 'next/navigation';
import { FloConversation } from '@/components/patient/chat/FloConversation';
import { getGuestId } from '@/lib/patient-guest';
import { uploadOrigin } from '@/lib/lab-upload';

export default async function GuestChatPage({
  params,
  searchParams,
}: {
  params: Promise<{ caseId: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  if (!(await getGuestId())) redirect('/guest');
  const { caseId } = await params;
  return (
    <FloConversation
      key={caseId}
      caseId={caseId}
      mode="guest"
      returnTo={uploadOrigin((await searchParams).from)}
    />
  );
}
