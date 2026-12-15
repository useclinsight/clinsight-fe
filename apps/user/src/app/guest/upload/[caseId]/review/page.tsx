import { AiReviewScreen } from '@/components/patient/upload/AiReviewScreen';
import { guestLabFileLimitMb } from '@/lib/guest-lab-file';
import { uploadOrigin } from '@/lib/lab-upload';

export default async function GuestReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ caseId: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const { caseId } = await params;
  return (
    <AiReviewScreen
      caseId={caseId}
      mode="guest"
      origin={uploadOrigin((await searchParams).from)}
      maxSizeMb={guestLabFileLimitMb()}
    />
  );
}
