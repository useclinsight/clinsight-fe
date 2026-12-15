import { AiReviewScreen } from '@/components/patient/upload/AiReviewScreen';
import { SessionKeepAlive } from '@/components/patient/SessionKeepAlive';
import { requirePatientUploadSession } from '@/lib/patient-upload-session';
import { guestLabFileLimitMb } from '@/lib/guest-lab-file';
import { uploadOrigin, labReviewPath } from '@/lib/lab-upload';

export default async function ReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ caseId: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const { caseId } = await params;
  const origin = uploadOrigin((await searchParams).from);
  await requirePatientUploadSession(labReviewPath('patient', caseId, origin));
  return (
    <>
      <SessionKeepAlive />
      <AiReviewScreen
        caseId={caseId}
        mode="patient"
        origin={origin}
        maxSizeMb={guestLabFileLimitMb()}
      />
    </>
  );
}
