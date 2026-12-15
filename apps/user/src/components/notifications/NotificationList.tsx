'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, LoaderCircle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from '@/actions/patient-notifications';
import type { NotificationItem } from '@/lib/patient-api';
import { labChatPath } from '@/lib/lab-upload';

const order = ['Today', 'Yesterday', 'This Week', 'Last Week', 'Older'];
const subscribe = () => () => {};
const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const serverZone = () => 'UTC';
function day(iso: number, zone: string) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: zone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(iso);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return Date.UTC(read('year'), read('month') - 1, read('day'));
}
function section(iso: string, now: number, zone: string) {
  const timestamp = Date.parse(iso);
  if (!Number.isFinite(timestamp)) return 'Older';
  const days = Math.round((day(now, zone) - day(timestamp, zone)) / 86400000);
  return days <= 0
    ? 'Today'
    : days === 1
      ? 'Yesterday'
      : days <= 7
        ? 'This Week'
        : days <= 14
          ? 'Last Week'
          : 'Older';
}
function relative(iso: string, now: number) {
  const timestamp = Date.parse(iso);
  if (!Number.isFinite(timestamp)) return '';
  const minutes = Math.floor(Math.max(0, now - timestamp) / 60000);
  return minutes < 1
    ? 'just now'
    : minutes < 60
      ? `${minutes}m ago`
      : minutes < 1440
        ? `${Math.floor(minutes / 60)}h ago`
        : `${Math.floor(minutes / 1440)}d ago`;
}
function description(item: NotificationItem) {
  if (typeof item.message === 'string') return item.message;
  if (item.message && typeof item.message.text === 'string') return item.message.text;
  return item.type === 'interpretation_ready'
    ? 'Your lab results have been analysed and are ready to view.'
    : item.type === 'interpretation_failed'
      ? 'We were unable to process your lab results. Please try again.'
      : '';
}

export function NotificationList({
  notifications,
  initialUnreadCount,
  referenceTime,
}: {
  notifications: NotificationItem[];
  initialUnreadCount: number;
  referenceTime: number;
}) {
  const router = useRouter();
  const zone = useSyncExternalStore(subscribe, browserZone, serverZone);
  const [now, setNow] = useState(referenceTime);
  const [overrides, setOverrides] = useState<Record<string, true>>({});
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const reading = useRef(new Set<string>());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const sorted = [...notifications].sort(
    (a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0),
  );
  const isRead = (item: NotificationItem) => item.is_read || Boolean(overrides[item.id]);
  const unread = Math.max(
    0,
    initialUnreadCount - notifications.filter((item) => !item.is_read && overrides[item.id]).length,
  );
  const hasUnread = unread > 0 || notifications.some((item) => !isRead(item));
  const groups = order
    .map((title) => ({
      title,
      items: sorted.filter((item) => section(item.created_at, now, zone) === title),
    }))
    .filter((group) => group.items.length);

  async function markRead(item: NotificationItem) {
    if (isRead(item) || reading.current.has(item.id)) return;
    reading.current.add(item.id);
    try {
      const result = await markNotificationReadAction(item.id);
      if (result.success) setOverrides((current) => ({ ...current, [item.id]: true }));
      else toast.error(result.message);
    } catch {
      toast.error('We couldn’t mark this notification as read. Please try again.');
    } finally {
      reading.current.delete(item.id);
    }
  }
  async function markAll() {
    if (lock.current || !hasUnread) return;
    lock.current = true;
    setMarkingAll(true);
    setError('');
    try {
      const result = await markAllNotificationsReadAction(
        notifications.filter((item) => !isRead(item)).map((item) => item.id),
      );
      if (result.markedIds)
        setOverrides((current) => ({
          ...current,
          ...Object.fromEntries(result.markedIds!.map((id) => [id, true as const])),
        }));
      if (result.success) toast.success(result.message);
      else setError(result.message);
      router.refresh();
    } catch {
      setError('We couldn’t update your notifications. Please try again.');
    } finally {
      lock.current = false;
      setMarkingAll(false);
    }
  }
  if (!notifications.length)
    return (
      <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 py-10 text-center">
        <Image src="/assets/profile/empty-notifications.png" width={200} height={200} alt="" />
        <h2 className="text-xl font-semibold text-[#111827]">No Notifications Yet!</h2>
        <p className="max-w-sm text-sm leading-5 text-[#374151]">
          We’ll notify you when there’s something new to review.
        </p>
        <button
          type="button"
          onClick={() => router.refresh()}
          className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-primary-blue"
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          Refresh
        </button>
      </div>
    );
  return (
    <div className="space-y-5">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {groups.map((group, groupIndex) => (
        <section
          key={group.title}
          aria-labelledby={`notifications-${groupIndex}`}
          className="space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id={`notifications-${groupIndex}`}
              className="text-xs leading-[18px] font-medium text-[#111827]"
            >
              {group.title}
            </h2>
            {groupIndex === 0 && hasUnread && (
              <button
                type="button"
                disabled={markingAll}
                onClick={() => void markAll()}
                className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary-blue disabled:opacity-50"
              >
                {markingAll && (
                  <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
                )}
                {markingAll ? 'Marking…' : 'Mark all as read'}
              </button>
            )}
          </div>
          <ul className="space-y-3">
            {group.items.map((item) => {
              const ready = item.type === 'interpretation_ready' && Boolean(item.medical_case_id);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      void markRead(item);
                      if (ready && item.medical_case_id)
                        router.push(labChatPath('patient', item.medical_case_id, 'notifications'));
                    }}
                    aria-label={`${item.title}${!isRead(item) ? ', unread' : ''}${ready ? '. View result' : '. Mark as read'}`}
                    className="relative block w-full rounded-xl bg-[#fafafa] p-4 text-left hover:bg-slate-100/70 focus-visible:outline-2 focus-visible:outline-primary-blue"
                  >
                    {!isRead(item) && (
                      <span
                        aria-hidden="true"
                        className="absolute top-5 left-4 size-2 rounded-full bg-primary-blue"
                      />
                    )}
                    <div className="min-w-0 pl-4">
                      <h3 className="truncate text-base leading-6 font-semibold text-[#111827]">
                        {item.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-sm leading-5 text-[#494949] [overflow-wrap:anywhere]">
                        {description(item)}
                      </p>
                      <time
                        dateTime={item.created_at}
                        className="mt-2 block text-xs leading-[18px] text-[#374151]"
                      >
                        {relative(item.created_at, now)}
                      </time>
                      {ready && (
                        <span className="mt-3 flex items-center justify-between border-t border-[#f0f0f0] pt-3 text-sm font-medium text-primary-blue">
                          View result
                          <ChevronRight aria-hidden="true" className="size-[22px]" />
                        </span>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
