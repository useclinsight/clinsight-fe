'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, LoaderCircle, UploadCloud } from 'lucide-react';
import { Button } from '@clinsight/ui';
import { loadLabReview, retryLabReview } from '@/actions/lab-review';
import { clearLabUpload } from '@/lib/lab-upload-session';
import {
  labChatPath,
  uploadPreviewPath,
  type UploadMode,
  type UploadOrigin,
} from '@/lib/lab-upload';
import { UploadFlowFrame } from './UploadFlowFrame';
import { FlowErrorScreen } from './FlowErrorScreen';
import { LabUploadPicker } from './LabUploadPicker';

const STEPS = [
  'Extracting lab values from your file',
  'Checking reference ranges',
  'Generating your interpretation',
  'Preparing your report',
];
const STEP_INTERVAL = 3500;
const REVIEW_TIMEOUT = 120000;
type Outcome =
  | 'pending'
  | 'ready'
  | 'processing-error'
  | 'network'
  | 'timeout'
  | 'session'
  | 'missing';
type Props = { caseId: string; mode: UploadMode; origin: UploadOrigin; maxSizeMb: number };

export function AiReviewScreen(props: Props) {
  const [run, setRun] = useState({ id: 0, retryStarted: 0 });
  return (
    <ReviewRun
      key={`${props.caseId}:${run.id}`}
      {...props}
      retryStarted={run.retryStarted}
      restart={(retryStarted = 0) => setRun((current) => ({ id: current.id + 1, retryStarted }))}
    />
  );
}

function ReviewRun({
  caseId,
  mode,
  origin,
  maxSizeMb,
  retryStarted,
  restart,
}: Props & { retryStarted: number; restart: (retryStarted?: number) => void }) {
  const router = useRouter();
  const [stage, setStage] = useState(0);
  const [stepsShown, setStepsShown] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>('pending');
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState('');
  const retryLock = useRef(false);
  const navigated = useRef(false);
  const previewHref = uploadPreviewPath(mode, origin, caseId);

  useEffect(() => {
    let active = true;
    let step = 0;
    let pollTimer: ReturnType<typeof setTimeout> | undefined;
    const stepsTimer = setInterval(() => {
      step += 1;
      setStage(Math.min(step, STEPS.length - 1));
      if (step >= STEPS.length) {
        setStepsShown(true);
        clearInterval(stepsTimer);
      }
    }, STEP_INTERVAL);
    const timeout = setTimeout(() => {
      active = false;
      clearTimeout(pollTimer);
      setOutcome('timeout');
    }, REVIEW_TIMEOUT);

    function settle(result: Outcome) {
      clearTimeout(timeout);
      clearTimeout(pollTimer);
      setOutcome(result);
    }

    async function poll() {
      try {
        const result = await loadLabReview(caseId, mode);
        if (!active) return;
        if (!result.ok) {
          settle(
            [401, 403].includes(result.status)
              ? 'session'
              : [400, 404].includes(result.status)
                ? 'missing'
                : 'network',
          );
          return;
        }
        if (result.data.status === 'complete') {
          settle('ready');
          return;
        }
        if (
          result.data.status === 'failed' &&
          (!retryStarted || Date.now() - retryStarted >= 15000)
        ) {
          settle('processing-error');
          return;
        }
        pollTimer = setTimeout(poll, 4000);
      } catch {
        if (active) settle('network');
      }
    }
    void poll();
    return () => {
      active = false;
      clearInterval(stepsTimer);
      clearTimeout(timeout);
      clearTimeout(pollTimer);
    };
  }, [caseId, mode, retryStarted]);

  useEffect(() => {
    if (stepsShown && outcome === 'ready' && !navigated.current) {
      navigated.current = true;
      clearLabUpload(mode, caseId);
      router.replace(labChatPath(mode, caseId, origin));
    }
  }, [stepsShown, outcome, mode, caseId, origin, router]);

  async function retry() {
    if (retryLock.current) return;
    if (outcome !== 'processing-error') {
      restart();
      return;
    }
    retryLock.current = true;
    setRetrying(true);
    setRetryError('');
    try {
      const result = await retryLabReview(caseId, mode);
      if (result.ok) restart(Date.now());
      else setRetryError(result.message);
    } catch {
      setRetryError('We couldn’t connect to the server. Please try again.');
    } finally {
      retryLock.current = false;
      setRetrying(false);
    }
  }

  if (stepsShown && !['pending', 'ready'].includes(outcome)) {
    const network = outcome === 'network' || outcome === 'timeout';
    const session = outcome === 'session';
    return (
      <FlowErrorScreen
        title={
          network
            ? 'There was an issue processing your file'
            : outcome === 'processing-error'
              ? 'We could not read your lab result'
              : session
                ? mode === 'guest'
                  ? 'Your guest session has expired'
                  : 'Please sign in again'
                : 'Something went wrong.'
        }
        message={
          <>
            {outcome === 'timeout'
              ? 'Your review is taking longer than expected. You can retry to check this report again without uploading it twice.'
              : network
                ? 'We couldn’t connect to the server.\nPlease check your internet connection and try again.'
                : outcome === 'processing-error'
                  ? 'Your file was uploaded, but the lab values could not be extracted.\nPlease check that the file is a lab result, then try a clearer image or upload a PDF.'
                  : session
                    ? 'Sign in or create an account to continue with your health insights.'
                    : 'We could not find this report. Please choose your lab result and try again.'}
            {retryError && <p className="mt-3 text-red-700">{retryError}</p>}
          </>
        }
        closeHref={previewHref}
        network={network}
        retrying={retrying}
        onRetry={network || outcome === 'processing-error' ? () => void retry() : undefined}
        footer={
          session ? (
            <Button asChild variant="brand" className="min-h-13 rounded-xl">
              <Link href={mode === 'guest' ? '/signup?guest=1' : '/login'}>
                {mode === 'guest' ? 'Get started' : 'Login'}
              </Link>
            </Button>
          ) : (
            <LabUploadPicker
              mode={mode}
              origin={origin}
              maxSizeMb={maxSizeMb}
              trigger={
                <Button
                  variant="outline"
                  disabled={retrying}
                  className="min-h-12 w-full gap-2 rounded-lg"
                >
                  <UploadCloud aria-hidden="true" className="size-5" />
                  Upload Another
                </Button>
              }
            />
          )
        }
      />
    );
  }

  return (
    <UploadFlowFrame title="AI Review" backHref={previewHref}>
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 pt-6 pb-16 sm:pb-24">
        <section
          aria-label="AI review progress"
          className="space-y-4 rounded-2xl border border-[#f0f0f0] bg-[#fafafa] p-5 shadow-[0_2px_8px_rgba(0,0,0,0.05)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base leading-6 font-semibold text-[#111827]">
              Analysing your results
            </h2>
            <span className="text-xs leading-4 font-medium text-[#374151]">
              {stage + 1} of {STEPS.length}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Review preparation"
            aria-valuemin={0}
            aria-valuemax={STEPS.length}
            aria-valuenow={stage + 1}
            className="h-1 overflow-hidden rounded-sm bg-[#e8eff8]"
          >
            <div
              style={{ width: `${((stage + 1) / STEPS.length) * 100}%` }}
              className="h-full rounded-sm bg-primary-blue motion-safe:transition-[width] motion-safe:duration-400"
            />
          </div>
          <p role="status" aria-live="polite" className="sr-only">
            {outcome === 'ready' && stepsShown
              ? 'Your review is ready. Opening your conversation with Flo.'
              : STEPS[stage]}
          </p>
          <ol className="space-y-3.5">
            {STEPS.map((label, index) => {
              const done = index < stage;
              const future = index > stage;
              return (
                <li
                  key={label}
                  aria-hidden={future}
                  className={
                    'flex items-center gap-3 ' +
                    (future
                      ? 'invisible'
                      : 'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300')
                  }
                >
                  <span
                    aria-hidden="true"
                    className={
                      'grid size-6 shrink-0 place-items-center rounded-full ' +
                      (done
                        ? 'bg-[#e8eff8] text-primary-blue'
                        : 'border-[1.5px] border-primary-blue text-primary-blue')
                    }
                  >
                    {done ? (
                      <Check className="size-3.5" />
                    ) : (
                      <LoaderCircle className="size-3.5 motion-safe:animate-spin" />
                    )}
                  </span>
                  <span
                    className={'text-sm leading-5 text-[#111827] ' + (!done ? 'font-medium' : '')}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
        <p className="text-center text-sm leading-5 text-[#374151]">
          This usually takes less than a minute
        </p>
      </div>
    </UploadFlowFrame>
  );
}
