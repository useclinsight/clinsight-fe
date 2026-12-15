import Link from 'next/link';
import { Suspense } from 'react';
import { NotificationList } from '@/components/notifications/NotificationList';
import { ProfilePageHeader } from '@/components/profile/ProfilePageHeader';
import { patientApi } from '@/lib/patient-api';

export const metadata = { title: 'Notifications · Clinsight' };
async function Inbox() {
  const [list, count] = await Promise.all([
    patientApi.listNotifications(),
    patientApi.unreadCount(),
  ]);
  if (!list.ok || !count.ok)
    return (
      <div role="alert" className="space-y-3 py-10 text-center">
        <p className="text-sm text-[#374151]">
          {!list.ok ? list.message : !count.ok ? count.message : 'Failed to load notifications.'}
        </p>
        <Link
          href="/notifications"
          className="inline-flex min-h-11 items-center rounded-xl bg-primary-blue px-6 text-sm font-semibold text-white"
        >
          Retry
        </Link>
      </div>
    );
  // eslint-disable-next-line react-hooks/purity -- Server request time is serialized to keep the initial client render consistent.
  const referenceTime = Date.now();
  return (
    <NotificationList
      notifications={list.data}
      initialUnreadCount={count.data.unread}
      referenceTime={referenceTime}
    />
  );
}
export default function NotificationsPage() {
  return (
    <div className="mx-auto min-w-0 max-w-2xl space-y-5">
      <ProfilePageHeader title="Notifications" backHref="/dashboard" />
      <Suspense
        fallback={
          <p role="status" className="py-12 text-center text-sm text-[#767676]">
            Loading your notifications…
          </p>
        }
      >
        <Inbox />
      </Suspense>
    </div>
  );
}
