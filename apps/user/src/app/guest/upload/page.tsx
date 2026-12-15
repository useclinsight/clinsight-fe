import { z } from 'zod';
import { UploadPreviewScreen } from '@/components/patient/upload/UploadPreviewScreen';
import { guestLabFileLimitMb } from '@/lib/guest-lab-file';
import { uploadOrigin } from '@/lib/lab-upload';

export default async function GuestUploadPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; caseId?: string; draft?: string }>;
}) {
  const query = await searchParams;
  return (
    <UploadPreviewScreen
      mode="guest"
      origin={uploadOrigin(query.from)}
      resumeCaseId={z.string().uuid().safeParse(query.caseId).data}
      draftId={z.string().uuid().safeParse(query.draft).data}
      maxSizeMb={guestLabFileLimitMb()}
    />
  );
}
