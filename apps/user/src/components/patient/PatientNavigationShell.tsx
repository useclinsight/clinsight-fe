'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { UserSidebar } from '@/components/UserSidebar';
import { UserHeader } from '@/components/UserHeader';
import { MobileNav } from './MobileNav';
import { NotificationLiveUpdates } from './NotificationLiveUpdates';

const storageKey = 'clinsight-sidebar-collapsed';
const listeners = new Set<() => void>();
let fallback = false;
let storageUnavailable = false;
function snapshot() {
  if (storageUnavailable) return fallback;
  try {
    return localStorage.getItem(storageKey) === '1';
  } catch {
    return fallback;
  }
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}
const serverSnapshot = () => false;
function toggle() {
  fallback = !snapshot();
  try {
    localStorage.setItem(storageKey, fallback ? '1' : '0');
  } catch {
    storageUnavailable = true;
  }
  for (const listener of listeners) listener();
}

export function PatientNavigationShell({
  firstName,
  lastName,
  unreadCount,
  children,
}: {
  firstName: string;
  lastName: string;
  unreadCount: number;
  children: ReactNode;
}) {
  const collapsed = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return (
    <div
      className={
        'patient-portal min-h-dvh motion-safe:transition-[grid-template-columns] motion-safe:duration-200 lg:grid ' +
        (collapsed
          ? 'lg:grid-cols-[80px_minmax(0,1fr)]'
          : 'lg:grid-cols-[224px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)]')
      }
    >
      <a
        href="#main-content"
        className="sr-only fixed top-3 left-3 z-50 rounded-lg bg-white px-4 py-3 text-primary-blue shadow-lg focus:not-sr-only"
      >
        Skip to content
      </a>
      <NotificationLiveUpdates />
      <UserSidebar collapsed={collapsed} />
      <div className="min-w-0">
        <UserHeader
          firstName={firstName}
          lastName={lastName}
          unreadCount={unreadCount}
          sidebarCollapsed={collapsed}
          onToggleSidebar={toggle}
        />
        <main
          id="main-content"
          className="mx-auto w-full min-w-0 max-w-7xl px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-8 lg:px-8 lg:pb-10 xl:px-10"
        >
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
