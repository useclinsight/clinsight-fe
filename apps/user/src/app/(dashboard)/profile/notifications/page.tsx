import Link from 'next/link';
import { NotificationPreferences } from '@/components/notifications/NotificationPreferences';
import { ProfilePageHeader } from '@/components/profile/ProfilePageHeader';
import { patientApi } from '@/lib/patient-api';

export const metadata = { title: 'Notification Preferences · Clinsight' };
export default async function NotificationPreferencesPage() {
  const result = await patientApi.getPreferences();
  return (
    <div className="mx-auto min-w-0 max-w-lg space-y-6">
      <ProfilePageHeader title="Notification" backHref="/profile" />
      {result.ok ? (
        <NotificationPreferences initialNotifyOnComplete={result.data.notify_on_complete} />
      ) : (
        <div role="alert" className="space-y-3">
          <p className="text-sm text-red-700">{result.message}</p>
          <Link
            href="/profile/notifications"
            className="inline-flex min-h-11 items-center font-semibold text-primary-blue underline"
          >
            Retry
          </Link>
        </div>
      )}
    </div>
  );
}
