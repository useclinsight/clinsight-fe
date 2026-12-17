'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Cancel01Icon, RefreshIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { dismissVerificationBanner, fetchVerificationStatus } from '@/services/doctor/service';

export type VerificationStatus =
  | 'unsuccessful'
  | 'in_progress'
  | 'verified'
  | 'hidden'
  | 'not_submitted'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'error';

export function DoctorVerificationBanner() {
  const [status, setStatus] = useState<VerificationStatus>('not_submitted');
  const [rejectionReason, setRejectionReason] = useState<string | null>(null);
  const [isBannerDismissed, setIsBannerDismissed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const applyResult = useCallback((res: Awaited<ReturnType<typeof fetchVerificationStatus>>) => {
    setIsLoading(false);
    if (res) {
      setStatus(res.status as VerificationStatus);
      setRejectionReason(res.rejectionReason ?? null);
      setIsBannerDismissed(Boolean(res.isBannerDismissed));
      setIsError(false);
    } else {
      setIsError(true);
    }
  }, []);

  const handleRetry = useCallback(() => {
    setIsError(false);
    setIsLoading(true);
    fetchVerificationStatus().then(applyResult);
  }, [applyResult]);

  useEffect(() => {
    let cancelled = false;
    fetchVerificationStatus().then((res) => {
      if (!cancelled) applyResult(res);
    });
    return () => {
      cancelled = true;
    };
  }, [applyResult]);

  useEffect(() => {
    if (status === 'pending' || status === 'in_progress') {
      const interval = setInterval(() => {
        fetchVerificationStatus().then(applyResult);
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [status, applyResult]);

  return (
    <div className="w-full max-w-7xl mx-auto px-2.5 pt-2 pb-2">
      {isLoading ? (
        <div
          role="status"
          aria-label="Loading verification status"
          className="bg-[#F5F5F5] border border-[#E5E7EB] rounded-[16px] p-4 md:p-5 shadow-2xs animate-pulse"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-6 h-6 rounded-full bg-slate-200 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <div className="h-4 w-44 rounded bg-slate-200" />
                <div className="h-3.5 w-72 sm:w-96 rounded bg-slate-200" />
              </div>
            </div>
            <div className="h-9 w-36 rounded-[8px] bg-slate-200 shrink-0" />
          </div>
        </div>
      ) : (
        <VerificationBanner
          status={status}
          rejectionReason={rejectionReason}
          initialDismissed={isBannerDismissed}
          isError={isError}
          onRetry={handleRetry}
        />
      )}
    </div>
  );
}

export default function VerificationBanner({
  status: initialStatus = 'unsuccessful',
  rejectionReason,
  initialDismissed = false,
  onResubmit,
  onViewSubmission,
  isError = false,
  onRetry,
}: {
  status?: VerificationStatus;
  rejectionReason?: string | null;
  initialDismissed?: boolean;
  onResubmit?: () => void;
  onViewSubmission?: () => void;
  isError?: boolean;
  onRetry?: () => void;
}) {
  const [dismissed, setDismissed] = useState(false);
  const isDismissed = dismissed || initialDismissed;

  if (
    isDismissed ||
    initialStatus === 'hidden' ||
    initialStatus === 'approved' ||
    initialStatus === 'verified'
  ) {
    // Approved state recedes into background or renders unobtrusively
    if (initialStatus === 'approved' || initialStatus === 'verified') {
      if (isDismissed) return null;
      return (
        <div className="bg-[#E9FBF0] border border-[#CFEFDA] rounded-[16px] p-4 md:p-5 shadow-2xs transition-all">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0 mt-0.5">
                <Image
                  src="/assets/dashboard/verification_verified.svg"
                  width={24}
                  height={24}
                  alt="Verification Verified"
                />
              </div>
              <div>
                <h4 className="font-bold text-base text-[#111827]">
                  You&apos;re officially verified!
                </h4>
                <p className="text-sm text-[#4B5563] max-w-2xl mt-0.5 leading-relaxed">
                  Your credentials have been approved. You can now begin reviewing patients&apos;
                  laboratory results and going on duty.
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Dismiss banner"
              onClick={async () => {
                setDismissed(true);
                await dismissVerificationBanner();
              }}
              className="text-[#10B981] hover:text-[#059669] p-1.5 rounded-lg hover:bg-[#D1FAE5]/60 transition-colors shrink-0 cursor-pointer"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={18} color="currentColor" />
            </button>
          </div>
        </div>
      );
    }
    return null;
  }

  // Error State: Never assume approved on failure; show scoped retry
  if (isError || initialStatus === 'error') {
    return (
      <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-[16px] p-4 md:p-5 shadow-2xs transition-all">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-6 h-6 rounded-full bg-amber-100 flex items-center justify-center shrink-0 mt-0.5">
              <span className="text-amber-800 font-bold text-xs">!</span>
            </div>
            <div>
              <h4 className="font-bold text-base text-[#92400E]">
                Unable to load verification status
              </h4>
              <p className="text-sm text-[#B45309] max-w-2xl mt-0.5 leading-relaxed">
                We couldn&apos;t verify your account verification status. Please check your network
                connection and try again.
              </p>
            </div>
          </div>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="flex items-center justify-center gap-2 bg-[#D97706] hover:bg-[#B45309] text-white font-semibold text-sm px-4 py-2 rounded-[8px] transition-colors cursor-pointer shrink-0"
            >
              <HugeiconsIcon icon={RefreshIcon} size={16} color="currentColor" />
              <span>Retry</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // Rejected / Unsuccessful State
  if (initialStatus === 'unsuccessful' || initialStatus === 'rejected') {
    const displayReason =
      rejectionReason && rejectionReason.trim().length > 0
        ? rejectionReason
        : "We couldn't verify your medical license or credentials. Please re-upload clear, valid documentation to continue.";

    return (
      <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-[16px] p-4 md:p-5 shadow-2xs transition-all">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
              <Image
                src="/assets/dashboard/verification_unsuccessful.svg"
                width={24}
                height={24}
                alt="Verification Unsuccessful"
              />
            </div>
            <div>
              <h4 className="font-bold text-base text-[#111827]">Verification unsuccessful</h4>
              <p className="text-sm text-[#4B5563] max-w-2xl mt-0.5 leading-relaxed">
                {displayReason}
              </p>
            </div>
          </div>

          <div className="mt-1 md:mt-0 shrink-0 max-sm:w-max max-sm:ml-8">
            {onResubmit ? (
              <button
                type="button"
                onClick={onResubmit}
                className="w-full md:w-auto bg-[#DC2626] hover:bg-[#B91C1C] active:bg-[#991B1B] text-white font-semibold text-sm px-5 py-2.5 rounded-[8px] transition-colors cursor-pointer text-center block"
              >
                Resubmit Credentials
              </button>
            ) : (
              <Link
                href="/verification/professional-info"
                className="w-full md:w-auto bg-[#DC2626] hover:bg-[#B91C1C] active:bg-[#991B1B] text-white font-semibold text-sm px-5 py-2.5 rounded-[8px] transition-colors cursor-pointer text-center block"
              >
                Resubmit Credentials
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Pending / In Progress / Not Submitted State
  if (
    initialStatus === 'in_progress' ||
    initialStatus === 'pending' ||
    initialStatus === 'not_submitted'
  ) {
    const title =
      initialStatus === 'not_submitted' ? 'Verification required' : 'Verification under review';
    const description =
      initialStatus === 'not_submitted'
        ? 'Please submit your medical credentials to unlock availability settings and patient case reviews.'
        : "We're reviewing your credentials. This usually takes 24–48 hours. You'll be able to start reviewing cases as soon as you're approved.";

    const ctaText = initialStatus === 'not_submitted' ? 'Start Verification' : 'View Submission';
    const ctaHref =
      initialStatus === 'not_submitted'
        ? '/verification/professional-info'
        : '/verification/verification-complete';

    return (
      <div className="bg-[#F5F5F5] border border-[#BBBBBB] rounded-[16px] p-4 md:p-5 shadow-2xs transition-all">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0 mt-0.5">
              <Image
                src="/assets/dashboard/verification_in_progress.svg"
                width={24}
                height={24}
                alt="Verification In Progress"
              />
            </div>
            <div>
              <h4 className="font-bold text-base text-[#111827]">{title}</h4>
              <p className="text-sm text-[#4B5563] max-w-2xl mt-0.5 leading-relaxed">
                {description}
              </p>
            </div>
          </div>

          <div className="mt-1 md:mt-0 shrink-0 max-sm:w-max max-sm:ml-8">
            {onViewSubmission ? (
              <button
                type="button"
                onClick={onViewSubmission}
                className="w-full md:w-auto bg-primary-blue hover:bg-primary-blue/80 text-white font-semibold text-sm px-5 py-2.5 rounded-[8px] transition-colors cursor-pointer text-center block"
              >
                {ctaText}
              </button>
            ) : (
              <Link
                href={ctaHref}
                className="w-full md:w-auto bg-primary-blue hover:bg-primary-blue/80 text-white font-semibold text-sm px-5 py-2.5 rounded-[8px] transition-colors cursor-pointer text-center block"
              >
                {ctaText}
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
