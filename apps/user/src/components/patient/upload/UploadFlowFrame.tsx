import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export function UploadFlowFrame({
  title,
  backHref,
  children,
}: {
  title: string;
  backHref: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-dvh bg-white text-[#111827]">
      <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8 sm:pt-6 sm:pb-8">
        <header className="mb-5 grid min-h-12 grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center">
          <Link
            href={backHref}
            aria-label="Go back"
            className="grid size-11 place-items-center rounded-full hover:bg-slate-50"
          >
            <ArrowLeft aria-hidden="true" className="size-5" />
          </Link>
          <h1 className="text-center text-base leading-6 tracking-[-0.16px] text-[#374151]">
            {title}
          </h1>
          <span aria-hidden="true" />
        </header>
        {children}
      </div>
    </main>
  );
}
