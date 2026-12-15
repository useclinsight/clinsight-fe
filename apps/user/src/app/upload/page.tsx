import { z } from 'zod';
import { UploadPreviewScreen } from '@/components/patient/upload/UploadPreviewScreen';
import { SessionKeepAlive } from '@/components/patient/SessionKeepAlive';
import { requirePatientUploadSession } from '@/lib/patient-upload-session';
import { guestLabFileLimitMb } from '@/lib/guest-lab-file';
import { uploadOrigin, uploadPreviewPath } from '@/lib/lab-upload';

export default async function UploadPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; caseId?: string; draft?: string }>;
}) {
  const query = await searchParams;
  const origin = uploadOrigin(query.from);
  const caseId = z.string().uuid().safeParse(query.caseId).data;
  const draftId = z.string().uuid().safeParse(query.draft).data;
  await requirePatientUploadSession(uploadPreviewPath('patient', origin, caseId, draftId));
  return (
    <>
      <SessionKeepAlive />
      <UploadPreviewScreen
        mode="patient"
        origin={origin}
        resumeCaseId={caseId}
        draftId={draftId}
        maxSizeMb={guestLabFileLimitMb()}
      />
    </>
  );
}
