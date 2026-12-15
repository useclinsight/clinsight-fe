'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, FileText, LoaderCircle, UploadCloud } from 'lucide-react';
import { Button } from '@clinsight/ui';
import { useUploadDraft, uploadSelectedLab } from '@/lib/lab-upload-session';
import {
  labReviewPath,
  uploadHome,
  uploadPreviewPath,
  type UploadMode,
  type UploadOrigin,
} from '@/lib/lab-upload';
import { LabUploadPicker } from './LabUploadPicker';
import { UploadFlowFrame } from './UploadFlowFrame';
import { FlowErrorScreen } from './FlowErrorScreen';

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function UploadPreviewScreen({
  mode,
  origin: initialOrigin,
  resumeCaseId,
  draftId,
  maxSizeMb,
}: {
  mode: UploadMode;
  origin: UploadOrigin;
  resumeCaseId?: string;
  draftId?: string;
  maxSizeMb: number;
}) {
  const draft = useUploadDraft(mode);
  const hydrated = useSyncExternalStore(subscribe, clientReady, serverReady);
  const router = useRouter();
  const navigating = useRef(false);
  const current =
    draft && (draftId ? draft.id === draftId : !resumeCaseId || draft.caseId === resumeCaseId)
      ? draft
      : null;
  const origin = current?.origin ?? initialOrigin;
  const caseId = current ? current.caseId : resumeCaseId;
  const pending = current?.status === 'selected' || current?.status === 'uploading';
  const file = current?.file;

  useEffect(() => {
    if (current?.status === 'selected') void uploadSelectedLab(mode);
  }, [mode, current?.id, current?.status]);

  useEffect(() => {
    if (
      current?.status === 'uploaded' &&
      current.caseId &&
      current.caseId !== resumeCaseId &&
      !navigating.current
    )
      router.replace(uploadPreviewPath(mode, origin, current.caseId, current.id), {
        scroll: false,
      });
  }, [current?.status, current?.caseId, current?.id, resumeCaseId, mode, origin, router]);

  const picker = (label: string, primary = false) => (
    <LabUploadPicker
      mode={mode}
      origin={origin}
      maxSizeMb={maxSizeMb}
      trigger={
        <Button
          variant={primary ? 'brand' : 'outline'}
          className="min-h-13 w-full gap-2 rounded-xl text-base font-semibold"
        >
          <UploadCloud aria-hidden="true" className="size-5 shrink-0" />
          {label}
        </Button>
      }
    />
  );

  if (current?.status === 'failed') {
    const failure = current.failure;
    const network = failure === 'network';
    const validation = failure === 'file-size' || failure === 'file-type';
    const session = failure === 'session';
    const limit = failure === 'limit';
    return (
      <FlowErrorScreen
        title={
          limit
            ? 'Upload limit reached'
            : validation
              ? 'There was a problem uploading your lab result'
              : network
                ? 'There was an issue uploading your file'
                : session
                  ? 'Please sign in again'
                  : 'There was a problem reviewing your file'
        }
        message={
          limit ? (
            'You’ve used your free guest upload. Sign up for a free account to upload more lab results and keep your history.'
          ) : failure === 'file-size' ? (
            <>
              File size limit exceeded. Please upload a file smaller than{' '}
              <span className="text-[#ef4444]">{maxSizeMb} MB.</span>
            </>
          ) : failure === 'file-type' ? (
            'Please upload a PDF, JPG, JPEG, or PNG file.'
          ) : network ? (
            'We couldn’t connect to the server. Please check your internet connection and try again.'
          ) : session ? (
            'Please sign in again, then return here to retry your selected report.'
          ) : (
            current.message ||
            'Please check that you’ve uploaded a lab result. If the file is correct, try uploading it again.'
          )
        }
        closeHref={uploadHome(mode, origin)}
        network={network}
        onRetry={file && !limit ? () => void uploadSelectedLab(mode, true) : undefined}
        showDisabledReview={validation}
        footer={
          limit || session ? (
            <Button asChild variant="brand" className="min-h-13 rounded-xl">
              <Link href={session ? '/login' : '/signup?guest=1'}>
                {session ? 'Login' : 'Get started for free'}
              </Link>
            </Button>
          ) : (
            picker(file ? 'Upload Another' : 'Retry', !file)
          )
        }
      />
    );
  }

  return (
    <UploadFlowFrame title="File Preview" backHref={uploadHome(mode, origin)}>
      {!hydrated ? (
        <div role="status" className="grid flex-1 place-items-center text-sm text-[#767676]">
          Loading your report…
        </div>
      ) : !file && !caseId ? (
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-4 py-10 text-center">
          <FileText aria-hidden="true" className="size-12 text-primary-blue" />
          <h2 className="text-xl font-medium">Choose your lab report</h2>
          <p className="text-sm leading-6 text-[#494949]">
            Select a photo or PDF of your results to continue.
          </p>
          {picker('Upload Result', true)}
        </div>
      ) : (
        <>
          <div className="min-w-0 rounded-2xl border border-[#f0f0f0] bg-[#fafafa] p-4 sm:p-5">
            <div className="mb-4 flex min-w-0 items-center gap-3">
              <FileText
                aria-hidden="true"
                className="size-10 shrink-0 rounded-xl bg-[#e8eff8] p-2 text-primary-blue"
              />
              <div className="min-w-0 flex-1">
                <h2 className="text-sm leading-5 font-medium [overflow-wrap:anywhere]">
                  {file?.name ?? 'Your uploaded lab report'}
                </h2>
                <p className="mt-1 text-xs text-[#767676]">
                  {file
                    ? `${(file.size / 1048576).toFixed(1)} MB · ${file.type === 'application/pdf' ? 'PDF' : file.type.split('/')[1]?.toUpperCase()}`
                    : 'Report uploaded'}
                </p>
              </div>
              {!pending && caseId && (
                <CheckCircle2 aria-label="Uploaded" className="size-5 shrink-0 text-primary-blue" />
              )}
            </div>
            <div className="relative grid min-h-60 place-items-center overflow-hidden rounded-xl border border-[#f0f0f0] bg-white sm:min-h-80">
              {current?.preview ? (
                <Image
                  src={current.preview}
                  width={560}
                  height={500}
                  unoptimized
                  alt="Selected lab report"
                  className="h-auto max-h-[50dvh] w-full object-contain p-3"
                />
              ) : (
                <div className="flex flex-col items-center gap-3 px-5 py-10 text-center text-sm text-[#494949]">
                  <FileText aria-hidden="true" className="size-14 text-primary-blue" />
                  <p>
                    {file
                      ? 'PDF lab report'
                      : 'Your uploaded report is saved. Continue to your AI review.'}
                  </p>
                </div>
              )}
              {pending && (
                <div
                  role="status"
                  aria-live="polite"
                  className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/80"
                >
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-8 text-primary-blue motion-safe:animate-spin"
                  />
                  <span className="text-sm font-medium text-[#494949]">Uploading your report…</span>
                </div>
              )}
            </div>
          </div>
          <div className="mt-auto grid gap-3 pt-8">
            <Button
              variant="brand"
              disabled={pending || !caseId}
              onClick={() => {
                if (caseId) {
                  navigating.current = true;
                  router.push(labReviewPath(mode, caseId, origin));
                }
              }}
              className="min-h-13 w-full rounded-xl text-base font-semibold"
            >
              Get AI Review
            </Button>
            {!pending && picker('Upload Another')}
          </div>
        </>
      )}
    </UploadFlowFrame>
  );
}
