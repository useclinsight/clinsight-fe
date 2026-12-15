'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export function NotificationLiveUpdates() {
  const router = useRouter();
  useEffect(() => {
    let disposed = false;
    let source: EventSource | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    let backoff = 1000;
    function refresh() {
      if (disposed || document.visibilityState !== 'visible' || refreshTimer) return;
      refreshTimer = setTimeout(() => {
        refreshTimer = undefined;
        if (!disposed) router.refresh();
      }, 300);
    }
    function connect() {
      if (disposed || document.visibilityState !== 'visible' || typeof EventSource === 'undefined')
        return;
      source = new EventSource('/api/notifications/stream');
      source.onopen = () => {
        backoff = 1000;
      };
      for (const name of [
        'message',
        'notification',
        'interpretation_ready',
        'interpretation_failed',
      ])
        source.addEventListener(name, refresh);
      source.onerror = () => {
        source?.close();
        if (!disposed) {
          retryTimer = setTimeout(connect, backoff);
          backoff = Math.min(backoff * 2, 30000);
        }
      };
    }
    function visible() {
      clearTimeout(retryTimer);
      source?.close();
      if (document.visibilityState === 'visible') {
        refresh();
        connect();
      }
    }
    connect();
    const poll = setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('focus', refresh);
    return () => {
      disposed = true;
      source?.close();
      clearTimeout(retryTimer);
      clearTimeout(refreshTimer);
      clearInterval(poll);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('focus', refresh);
    };
  }, [router]);
  return null;
}
