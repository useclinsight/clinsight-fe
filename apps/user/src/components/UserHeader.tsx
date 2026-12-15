'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, ChevronRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

interface UserHeaderProps {
  firstName: string;
  lastName: string;
  unreadCount?: number;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

export function UserHeader({
  firstName,
  lastName,
  unreadCount = 0,
  sidebarCollapsed = false,
  onToggleSidebar,
}: UserHeaderProps) {
  const pathname = usePathname();
  const ToggleIcon = sidebarCollapsed ? PanelLeftOpen : PanelLeftClose;
  const initials = [firstName, lastName].map((name) => Array.from(name.trim())[0]).join('');
  const section = pathname.startsWith('/insights')
    ? 'Insights'
    : pathname.startsWith('/notifications')
      ? 'Notifications'
      : pathname.startsWith('/profile')
        ? 'Profile'
        : pathname.startsWith('/privacy')
          ? 'Privacy'
          : pathname.startsWith('/terms')
            ? 'Terms'
            : 'Home';

  return (
    <header className="border-b border-slate-200/70 bg-white">
      <div className="mx-auto flex min-h-18 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:min-h-20 lg:px-8 xl:px-10">
        <Link
          href="/dashboard"
          aria-label="Clinsight home"
          className="shrink-0 rounded-md lg:hidden"
        >
          <Image
            src="/assets/header-assets/clinsight-logo.svg"
            alt="Clinsight"
            width={120}
            height={32}
            className="h-auto w-28 sm:w-32"
          />
        </Link>
        <div className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!sidebarCollapsed}
            aria-controls="patient-sidebar-navigation"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="mr-2 grid size-11 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-50 hover:text-primary-blue focus-visible:outline-2 focus-visible:outline-primary-blue"
          >
            <ToggleIcon aria-hidden="true" className="size-5" />
          </button>
          <span className="text-slate-500">Patient portal</span>
          <ChevronRight aria-hidden="true" className="size-3.5 text-slate-400" />
          <span className="font-medium text-slate-900">{section}</span>
        </div>
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <Link
            href="/notifications"
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            aria-current={pathname === '/notifications' ? 'page' : undefined}
            className={
              'relative grid size-11 shrink-0 place-items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-primary-blue ' +
              (pathname === '/notifications'
                ? 'bg-primary-subtle text-primary-blue'
                : 'text-slate-500 hover:bg-slate-50 hover:text-primary-blue')
            }
          >
            <Bell aria-hidden="true" className="size-5" />
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-0 right-0 grid min-w-5 place-items-center rounded-full bg-primary-blue px-1 text-[10px] leading-5 font-semibold text-white"
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
          <Link
            href="/profile"
            aria-label={`Profile for ${firstName} ${lastName}`}
            className="flex min-w-0 items-center gap-3 rounded-full focus-visible:outline-2 focus-visible:outline-primary-blue"
          >
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-subtle text-sm font-semibold text-primary-blue"
            >
              {initials.toUpperCase()}
            </span>
            <span className="hidden min-w-0 max-w-40 text-sm font-medium text-slate-900 sm:block">
              <span className="block truncate">
                {firstName} {lastName}
              </span>
              <span className="block text-xs font-normal text-slate-500">Personal account</span>
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
