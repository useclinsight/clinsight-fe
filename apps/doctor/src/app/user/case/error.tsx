'use client';

import { useEffect } from 'react';

export default function CaseListError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Failed to load cases:', error);
  }, [error]);

  return (
    <div className="flex flex-col gap-5 pt-2.5 pb-10 px-2.5 max-w-6xl">
      <div className="bg-white border border-[#E5E7EB] rounded-2xl md:rounded-[20px] shadow-2xs p-8 md:p-12 flex flex-col items-center justify-center text-center min-h-[420px]">
        <h2 className="text-lg font-bold text-[#111827] mb-2">Unable to load cases</h2>
        <p className="text-sm text-[#6B7280] max-w-md mb-6">
          Something went wrong while fetching your patient cases. Please try again.
        </p>
        <button
          type="button"
          onClick={reset}
          className="px-5 py-2.5 rounded-xl bg-primary-blue text-white text-sm font-semibold hover:bg-[#1255A8] transition-colors"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
