import Link from 'next/link';
import { ChangeEmailFlow } from '@/components/profile/ChangeEmailFlow';
import { patientApi } from '@/lib/patient-api';
import { readPendingEmailChange } from '@/lib/patient-email-change';

export const metadata = { title: 'Change Email · Clinsight' };
export default async function ChangeEmailPage() {
  const [profile, pending] = await Promise.all([patientApi.getProfile(), readPendingEmailChange()]);
  if (!profile.ok)
    return (
      <div role="alert" className="mx-auto max-w-lg space-y-3 py-8">
        <p className="text-sm text-red-700">{profile.message}</p>
        <Link
          href="/profile/email"
          className="inline-flex min-h-11 items-center text-primary-blue underline"
        >
          Retry
        </Link>
      </div>
    );
  // eslint-disable-next-line react-hooks/purity -- Server request time is serialized to keep the initial client render consistent.
  const referenceTime = Date.now();
  return (
    <ChangeEmailFlow
      currentEmail={profile.data.email}
      pending={pending ? { email: pending.email, expiresAt: pending.expiresAt } : null}
      referenceTime={referenceTime}
    />
  );
}
