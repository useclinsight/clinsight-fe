import Link from 'next/link';
import { patientApi } from '@/lib/patient-api';
import { getPatientSession } from '@/lib/patient-session';
import { InsightsList } from '@/components/patient/InsightsList';
import { guestLabFileLimitMb } from '@/lib/guest-lab-file';

export default async function InsightsPage() {
  const session = await getPatientSession();
  if (session.status !== 'ok') return null;
  const result = await patientApi.listCases();
  // eslint-disable-next-line react-hooks/purity -- Server request time is serialized to keep the initial client render consistent.
  const referenceTime = Date.now();
  return (
    <div className="mx-auto min-w-0 max-w-4xl space-y-4">
      <h1 className="text-2xl leading-8 font-bold text-black">Insights</h1>
      {result.ok ? (
        <InsightsList
          cases={result.data}
          referenceTime={referenceTime}
          maxSizeMb={guestLabFileLimitMb()}
        />
      ) : (
        <div role="alert" className="flex flex-col items-center gap-3 py-12 text-center">
          <h2 className="text-xl font-semibold">Unable to load cases</h2>
          <p className="max-w-sm text-sm text-[#374151]">{result.message}</p>
          <Link
            href="/insights"
            className="grid min-h-12 place-items-center rounded-xl bg-primary-blue px-6 text-sm font-semibold text-white"
          >
            Retry
          </Link>
        </div>
      )}
    </div>
  );
}
