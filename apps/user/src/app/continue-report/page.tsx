import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Button } from '@clinsight/ui';
import { UploadFlowFrame } from '@/components/patient/upload/UploadFlowFrame';
import { patientApi } from '@/lib/patient-api';
import { getGuestId, guestApi } from '@/lib/patient-guest';
import { labChatPath } from '@/lib/lab-upload';
import { loginContinuation } from '@/lib/patient-login-context';
import { requirePatientUploadSession } from '@/lib/patient-upload-session';

export default async function ContinueReportPage({
  searchParams,
}: {
  searchParams: Promise<{ caseId?: string; from?: string }>;
}) {
  const continuation = loginContinuation(await searchParams);
  if (!continuation) redirect('/dashboard');
  const { caseId, origin } = continuation;
  const path = `/continue-report?caseId=${caseId}&from=${origin}`;
  await requirePatientUploadSession(path);
  const report = await patientApi.getCase(caseId);
  if (report.ok) redirect(labChatPath('patient', caseId, origin));

  // A server outage must not be described as an ownership/transfer failure.
  const unavailable = ![400, 403, 404].includes(report.status);
  const guestReport = !unavailable && (await getGuestId()) ? await guestApi.caseFull(caseId) : null;

  return (
    <UploadFlowFrame title="Continue your report" backHref="/dashboard">
      <section className="my-auto space-y-5 py-8">
        <h2 className="text-2xl font-semibold tracking-tight">
          {unavailable ? 'We couldn’t load your report' : 'You’re signed in'}
        </h2>
        <p role="status" className="text-base leading-7 text-slate-600">
          {unavailable
            ? 'Your account is signed in. Please try loading this report again.'
            : guestReport?.ok
              ? 'Your report is still in your guest session. To save a copy to your account, upload it again from Home.'
              : 'This guest report hasn’t been saved to your account. Upload the report from Home to save it and continue chatting.'}
        </p>
        <div className="grid gap-3">
          {unavailable && (
            <Button asChild variant="brand" className="min-h-12 rounded-xl">
              <Link href={path}>Try again</Link>
            </Button>
          )}
          <Button
            asChild
            variant={unavailable ? 'outline' : 'brand'}
            className="min-h-12 rounded-xl"
          >
            <Link href="/dashboard">Go to Home</Link>
          </Button>
          {guestReport?.ok && (
            <Button asChild variant="outline" className="min-h-12 rounded-xl">
              <Link href={labChatPath('guest', caseId, origin)}>View guest report</Link>
            </Button>
          )}
        </div>
      </section>
    </UploadFlowFrame>
  );
}
