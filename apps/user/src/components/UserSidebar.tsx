'use client';

import { cn } from '@clinsight/lib';
import { NavigationIcon, type NavigationDestination } from './patient/navigation/NavigationIcon';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PatientSignOutButton } from '@/components/PatientSignOutButton';

export function UserSidebar({ collapsed = false }: { collapsed?: boolean }) {
  const pathname = usePathname();
  const links = [
    { href: '/dashboard', label: 'Home', icon: 'home' as NavigationDestination },
    { href: '/insights', label: 'Insights', icon: 'insights' as NavigationDestination },
    { href: '/profile', label: 'Profile', icon: 'profile' as NavigationDestination },
  ];

  return (
    <aside className="sticky top-0 hidden h-dvh min-h-0 flex-col overflow-y-auto border-r border-slate-200/70 bg-white px-3 py-5 lg:flex">
      <div className="mb-8 flex min-h-11 items-center">
        <Link
          href="/dashboard"
          aria-label="Clinsight home"
          className={cn(
            'inline-flex min-h-11 items-center rounded-md',
            collapsed ? 'size-11 justify-center' : 'ml-2',
          )}
        >
          <Image
            src={collapsed ? '/clinsight-favicon.svg' : '/assets/header-assets/clinsight-logo.svg'}
            alt="Clinsight"
            width={collapsed ? 32 : 130}
            height={34}
            className="h-auto shrink-0"
          />
        </Link>
      </div>
      <nav id="patient-sidebar-navigation" aria-label="Patient portal" className="space-y-1">
        {links.map(({ href, label, icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              aria-label={label}
              title={collapsed ? label : undefined}
              className={cn(
                'flex min-h-12 items-center rounded-xl text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary-blue',
                collapsed ? 'justify-center px-2' : 'gap-3 px-3',
                active
                  ? 'bg-primary-subtle text-primary-blue'
                  : 'text-slate-600 hover:bg-primary-subtle',
              )}
            >
              <NavigationIcon name={icon} active={active} />
              <span className={collapsed ? 'sr-only' : 'min-w-0 flex-1'}>{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto pt-6">
        <PatientSignOutButton appearance="navigation" collapsed={collapsed} />
      </div>
    </aside>
  );
}
