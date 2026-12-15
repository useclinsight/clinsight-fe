import type { ReactNode } from 'react';
import Link from 'next/link';
import { CloudOff, RefreshCw, TriangleAlert, X } from 'lucide-react';
import { Button } from '@clinsight/ui';

export function FlowErrorScreen({
  title,
  message,
  closeHref,
  onRetry,
  retryLabel = 'Retry',
  retrying = false,
  network = false,
  showDisabledReview = false,
  footer,
}: {
  title: string;
  message: ReactNode;
  closeHref: string;
  onRetry?: () => void;
  retryLabel?: string;
  retrying?: boolean;
  network?: boolean;
  showDisabledReview?: boolean;
  footer?: ReactNode;
}) {
  const Icon = network ? CloudOff : TriangleAlert;
  return (
    <main className="min-h-dvh bg-white px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-2xl flex-col sm:px-8">
        <Link
          href={closeHref}
          aria-label="Close"
          className="grid size-11 self-end place-items-center rounded-full text-[#111827] hover:bg-slate-50"
        >
          <X aria-hidden="true" className="size-6" />
        </Link>
        <div
          role="alert"
          className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center py-10 sm:pb-24"
        >
          <div
            aria-hidden="true"
            className="grid size-[178px] shrink-0 place-items-center rounded-full bg-[#fde1e2]"
          >
            <div className="grid size-[134px] place-items-center rounded-full bg-[#f88287]">
              <div className="grid size-[90px] place-items-center rounded-full bg-[#f84343]">
                <Icon className="size-12 text-white" />
              </div>
            </div>
          </div>
          <h1 className="mt-8 text-center text-xl leading-[26px] font-medium text-black">
            {title}
          </h1>
          <div className="mt-2 text-center text-sm leading-[21px] tracking-[-0.14px] whitespace-pre-line text-[#494949]">
            {message}
          </div>
          <div className="mt-8 grid w-full gap-2.5">
            {onRetry && (
              <Button
                variant="ghost"
                disabled={retrying}
                onClick={onRetry}
                className="min-h-12 gap-2 rounded-lg bg-[#fde1e2] text-sm font-normal text-[#f84343] hover:bg-[#fdd1d3]"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={'size-5 ' + (retrying ? 'motion-safe:animate-spin' : '')}
                />
                {retrying ? 'Retrying…' : retryLabel}
              </Button>
            )}
            {showDisabledReview && (
              <Button variant="brand" disabled className="min-h-12 rounded-lg">
                Get AI Review
              </Button>
            )}
            {footer}
          </div>
        </div>
      </div>
    </main>
  );
}
