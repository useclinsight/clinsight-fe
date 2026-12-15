'use client';

import { NavigationIcon, type NavigationDestination } from './navigation/NavigationIcon';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@clinsight/lib';

const links = [
  { href: '/dashboard', label: 'Home', icon: 'home' as NavigationDestination },
  { href: '/insights', label: 'Insights', icon: 'insights' as NavigationDestination },
  { href: '/profile', label: 'Profile', icon: 'profile' as NavigationDestination },
];

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Patient navigation"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-outline-border bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {links.map(({ href, label, icon }) => {
        const active = pathname === href || pathname.startsWith(href + '/');
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-16 flex-col items-center justify-center gap-1 px-1 py-2 text-xs font-medium',
              active ? 'text-[#11519a]' : 'text-[#374151]',
            )}
          >
            <NavigationIcon name={icon} active={active} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
