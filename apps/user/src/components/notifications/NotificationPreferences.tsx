'use client';

import { useRef, useState } from 'react';
import { updateNotificationPreferenceAction } from '@/actions/patient-notifications';

export function NotificationPreferences({
  initialNotifyOnComplete,
}: {
  initialNotifyOnComplete: boolean;
}) {
  const [override, setOverride] = useState<boolean>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const enabled = override ?? initialNotifyOnComplete;
  async function change(next: boolean) {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setOverride(next);
    setError('');
    try {
      const result = await updateNotificationPreferenceAction({ notify_on_complete: next });
      if (!result.success) {
        setOverride(undefined);
        setError(result.message);
      }
    } catch {
      setOverride(undefined);
      setError('We couldn’t save your preference. Please try again.');
    } finally {
      setOverride(undefined);
      lock.current = false;
      setPending(false);
    }
  }
  return (
    <div className="space-y-6 pt-1">
      <div className="space-y-2">
        <h2 className="text-2xl leading-8 font-bold text-[#111827]">Notification Preferences</h2>
        <p className="text-sm leading-5 text-[#374151]">
          Choose how you want to be updated about your insights, account activity, and important
          updates.
        </p>
      </div>
      <label className="flex min-h-20 cursor-pointer items-center justify-between gap-5 border-b border-[#f0f0f0] py-4">
        <span className="min-w-0">
          <span className="block text-base font-medium text-[#111827]">AI Insights</span>
          <span
            id="ai-insights-description"
            className="mt-1 block text-sm leading-5 text-[#374151]"
          >
            Get notified when your analysis is ready.
          </span>
        </span>
        <span className="relative h-7 w-12 shrink-0">
          <input
            type="checkbox"
            role="switch"
            aria-label="AI Insights"
            aria-describedby="ai-insights-description"
            checked={enabled}
            disabled={pending}
            onChange={(event) => void change(event.target.checked)}
            className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0 disabled:cursor-wait"
          />
          <span
            aria-hidden="true"
            className={
              'absolute inset-0 rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-primary-blue ' +
              (enabled ? 'bg-primary-blue' : 'bg-[#d1d5db]')
            }
          />
          <span
            aria-hidden="true"
            className={
              'absolute top-0.5 size-6 rounded-full bg-white shadow-sm motion-safe:transition-[left] ' +
              (enabled ? 'left-[22px]' : 'left-0.5')
            }
          />
        </span>
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {pending && (
        <p role="status" className="text-xs text-[#767676]">
          Saving your preference…
        </p>
      )}
    </div>
  );
}
