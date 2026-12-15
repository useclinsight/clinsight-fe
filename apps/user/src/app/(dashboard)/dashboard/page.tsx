import Image from 'next/image';
import Link from 'next/link';
import { getPatientSession } from '@/lib/patient-session';
import { patientApi } from '@/lib/patient-api';
import { UploadCard } from '@/components/patient/UploadCard';
import { InsightCard } from '@/components/patient/InsightCard';
import { guestLabFileLimitMb } from '@/lib/guest-lab-file';

export default async function PatientHomePage() {
  const session = await getPatientSession();
  if (session.status !== 'ok') return null;
  const result = await patientApi.listCases();
  const recent = result.ok
    ? [...result.data]
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
        .slice(0, 3)
    : [];
  // eslint-disable-next-line react-hooks/purity -- This request-time server value seeds a consistent initial client clock.
  const now = Date.now();
  return (
    <div className="mx-auto min-w-0 max-w-4xl space-y-6">
      <h1 className="text-2xl leading-8 font-semibold text-[#111827] [overflow-wrap:anywhere]">
        Hello, {session.patient.first_name}
      </h1>
      <UploadCard maxSizeMb={guestLabFileLimitMb()} />
      <section aria-labelledby="recent-insights-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="recent-insights-heading"
            className="text-xl leading-7 font-semibold text-[#111827]"
          >
            Recent Insights
          </h2>
          {recent.length > 0 && (
            <Link
              href="/insights"
              className="inline-flex min-h-11 shrink-0 items-center text-sm text-primary-blue underline underline-offset-2"
            >
              View All
            </Link>
          )}
        </div>
        {!result.ok ? (
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {result.message}
          </p>
        ) : recent.length ? (
          <ul className="space-y-4">
            {recent.map((report) => (
              <InsightCard key={report.id} report={report} origin="home" now={now} />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <Image src="/assets/insights/folder.png" width={140} height={140} alt="" />
            <p className="text-base text-[#374151]">No recent insights yet</p>
          </div>
        )}
      </section>
    </div>
  );
}
