import Link from 'next/link';
import { ProfileForm } from '@/components/profile/ProfileForm';
import { ProfilePageHeader } from '@/components/profile/ProfilePageHeader';
import { patientApi } from '@/lib/patient-api';
import { guestLabFileLimitMb } from '@/lib/guest-lab-file';

export const metadata = { title: 'Edit Profile · Clinsight' };
export default async function EditProfilePage() {
  const result = await patientApi.getProfile();
  return (
    <div className="mx-auto min-w-0 max-w-lg space-y-6">
      <ProfilePageHeader title="Profile" backHref="/profile" />
      {result.ok ? (
        <ProfileForm
          firstName={result.data.first_name}
          lastName={result.data.last_name}
          avatarUrl={result.data.avatar_url}
          maxSizeMb={guestLabFileLimitMb()}
        />
      ) : (
        <div
          role="alert"
          className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
        >
          <p>{result.message}</p>
          <Link
            href="/profile/edit"
            className="inline-flex min-h-11 items-center font-semibold underline"
          >
            Retry
          </Link>
        </div>
      )}
    </div>
  );
}
