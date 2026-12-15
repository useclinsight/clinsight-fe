import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export function ProfilePageHeader({ title, backHref }: { title: string; backHref: string }) {
  return (
    <header className="grid min-h-14 grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center border-b border-[#f0f0f0] pb-2">
      <Link
        href={backHref}
        aria-label="Go back"
        className="grid size-11 place-items-center rounded-full hover:bg-slate-50"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
      </Link>
      <h1 className="text-center text-base font-medium text-[#111827]">{title}</h1>
      <span aria-hidden="true" />
    </header>
  );
}
