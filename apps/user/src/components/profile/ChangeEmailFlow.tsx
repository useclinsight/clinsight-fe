'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LoaderCircle } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { Button, Input } from '@clinsight/ui';
import { PatientPasswordInput } from '@/components/PatientPasswordInput';
import { requestPatientEmailChange, verifyPatientEmailChange } from '@/actions/patient-email';

function maskEmail(email: string) {
  const at = email.indexOf('@');
  if (at <= 0) return email;
  const local = email.slice(0, at),
    domain = email.slice(at);
  if (local.length === 1) return `*${domain}`;
  if (local.length <= 3) return `${local[0]}*${local[local.length - 1]}${domain}`;
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(local.length - 3, 3))}${local[local.length - 1]}${domain}`;
}
function timerText(seconds: number) {
  return `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
}

export function ChangeEmailFlow({
  currentEmail,
  pending,
  referenceTime,
}: {
  currentEmail: string;
  pending: { email: string; expiresAt: number } | null;
  referenceTime: number;
}) {
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'password' | 'verify'>(pending ? 'verify' : 'email');
  const [email, setEmail] = useState(pending?.email ?? '');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [expiresAt, setExpiresAt] = useState(pending?.expiresAt);
  const [now, setNow] = useState(referenceTime);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sessionError, setSessionError] = useState(false);
  const [success, setSuccess] = useState(false);
  const [confirmedEmail, setConfirmedEmail] = useState<string>();
  const lock = useRef(false);
  const seconds = expiresAt ? Math.max(0, Math.ceil((expiresAt - now) / 1000)) : 0;
  const expired = step === 'verify' && seconds === 0;
  const validEmail =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    email.trim().length <= 254 &&
    email.trim().toLowerCase() !== currentEmail.toLowerCase();

  useEffect(() => {
    if (!expiresAt) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= expiresAt) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  function back() {
    if (busy) return;
    setError('');
    setSessionError(false);
    setCode('');
    setPassword('');
    if (step === 'verify') setStep('password');
    else if (step === 'password') setStep('email');
    else router.push('/profile/edit');
  }
  function done() {
    setSuccess(false);
    router.push('/profile');
    router.refresh();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    if (step === 'email') {
      if (validEmail) {
        setError('');
        setStep('password');
      }
      return;
    }
    if (step === 'password' && !password) return;
    if (step === 'verify' && (code.length !== 6 || expired)) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setSessionError(false);
    try {
      if (step === 'password') {
        const result = await requestPatientEmailChange({ email: email.trim(), password });
        if (!result.success) {
          setError(result.message);
          setSessionError(result.kind === 'session');
          return;
        }
        setPassword('');
        setEmail(result.data.email);
        setExpiresAt(result.data.expiresAt);
        setNow(Date.now());
        setCode('');
        setStep('verify');
      } else {
        const result = await verifyPatientEmailChange(code);
        if (!result.success) {
          setError(result.message);
          setSessionError(result.kind === 'session');
          if (result.kind === 'expired') {
            const time = Date.now();
            setExpiresAt(time);
            setNow(time);
          }
          return;
        }
        setConfirmedEmail(result.data.email);
        setCode('');
        setSuccess(true);
      }
    } catch {
      setError(
        step === 'password'
          ? 'We couldn’t send a verification code. Please check your connection and try again.'
          : 'We couldn’t verify the code right now. Please check your connection and try again.',
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto min-w-0 max-w-lg space-y-6">
      <header className="grid min-h-14 grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center border-b border-[#f0f0f0] pb-2">
        <button
          type="button"
          onClick={back}
          disabled={busy}
          aria-label="Go back"
          className="grid size-11 place-items-center rounded-full hover:bg-slate-50"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
        </button>
        <h1 className="text-center text-base font-medium">Change Email</h1>
        <span aria-hidden="true" />
      </header>
      <form onSubmit={submit} aria-busy={busy} className="space-y-6 pt-1">
        <div className="space-y-2">
          <h2
            className={
              (step === 'verify' ? 'text-[26px] leading-[39px]' : 'text-[32px] leading-10') +
              ' font-bold text-[#1b1b1b]'
            }
          >
            {step === 'email'
              ? 'New Email Address'
              : step === 'password'
                ? 'Confirm Your Password'
                : 'Verify Your New Email'}
          </h2>
          <p className="text-sm leading-[21px] text-[#494949]">
            {step === 'email' ? (
              <>
                Your current email is{' '}
                <strong className="font-semibold text-[#1b1b1b]">{currentEmail}</strong>. Enter the
                new address below.
              </>
            ) : step === 'password' ? (
              <>
                Enter your password to send a verification code to{' '}
                <strong className="font-semibold text-[#1b1b1b] [overflow-wrap:anywhere]">
                  {email}
                </strong>
                .
              </>
            ) : (
              <>
                Enter the 6-digit code we sent to{' '}
                <strong className="font-bold text-[#1b1b1b] [overflow-wrap:anywhere]">
                  {maskEmail(email)}
                </strong>
              </>
            )}
          </p>
        </div>
        {step === 'email' ? (
          <div className="space-y-2">
            <label htmlFor="new-email" className="block text-sm font-medium">
              New Email Address
            </label>
            <Input
              id="new-email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder="Enter new email address"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError('');
              }}
              className="min-h-13 rounded-xl px-4 text-base"
            />
            {email.trim().toLowerCase() === currentEmail.toLowerCase() && (
              <p className="text-sm text-red-700">Enter a different email address.</p>
            )}
          </div>
        ) : step === 'password' ? (
          <div className="space-y-2">
            <label htmlFor="email-change-password" className="block text-sm font-medium">
              Current Password
            </label>
            <PatientPasswordInput
              id="email-change-password"
              passwordLabel="current password"
              autoComplete="current-password"
              required
              maxLength={72}
              disabled={busy}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError('');
              }}
              placeholder="Enter your password"
              className="min-h-13 rounded-xl px-4 text-base"
            />
          </div>
        ) : (
          <div>
            <label htmlFor="email-change-code" className="sr-only">
              Verification code
            </label>
            <div className="relative rounded-xl focus-within:ring-2 focus-within:ring-primary-blue focus-within:ring-offset-2">
              <div aria-hidden="true" className="grid grid-cols-6 gap-2">
                {Array.from({ length: 6 }, (_, index) => (
                  <span
                    key={index}
                    className={
                      'grid h-14 min-w-0 place-items-center rounded-lg border text-xl font-medium ' +
                      (error ? 'border-red-500' : 'border-[#d1d5db]')
                    }
                  >
                    {code[index] ?? ''}
                  </span>
                ))}
              </div>
              <input
                id="email-change-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                disabled={busy || expired}
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.replace(/\D/g, '').slice(0, 6));
                  setError('');
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'email-change-error' : 'email-change-timer'}
                className="absolute inset-0 h-full w-full cursor-text opacity-0"
              />
            </div>
          </div>
        )}
        {error && (
          <p id="email-change-error" role="alert" className="text-sm leading-5 text-red-700">
            {error}
            {sessionError && (
              <>
                {' '}
                <Link href="/login" className="font-semibold underline">
                  Login
                </Link>
              </>
            )}
          </p>
        )}
        <Button
          type="submit"
          variant="brand"
          disabled={
            busy ||
            (step === 'email'
              ? !validEmail
              : step === 'password'
                ? !password
                : code.length !== 6 || expired)
          }
          className="min-h-13 w-full gap-2 rounded-xl text-base font-semibold"
        >
          {busy && <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
          {busy
            ? step === 'password'
              ? 'Sending code…'
              : 'Verifying Code'
            : step === 'email'
              ? 'Continue'
              : step === 'password'
                ? 'Send Verification Code'
                : 'Verify Email'}
        </Button>
        {step === 'verify' && (
          <div id="email-change-timer" className="text-center text-sm text-[#494949]">
            {expired ? (
              <>
                Code expired.{' '}
                <button
                  type="button"
                  onClick={back}
                  className="min-h-11 font-semibold text-primary-blue underline"
                >
                  Go back to resend
                </button>
              </>
            ) : (
              <>
                Code expires in <strong className="text-[#1b1b1b]">{timerText(seconds)}</strong>
              </>
            )}
          </div>
        )}
      </form>
      <Dialog.Root
        open={success}
        onOpenChange={(open) => {
          if (!open) done();
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/35" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-[20px] bg-white p-6 text-center shadow-xl outline-none">
            <Image
              src="/assets/profile/checked.png"
              width={110}
              height={110}
              alt=""
              className="mx-auto mb-5"
            />
            <Dialog.Title className="text-2xl font-semibold">Email updated</Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-5 whitespace-pre-line text-[#374151]">
              {confirmedEmail
                ? `Your email address has been\nsuccessfully changed to\n${confirmedEmail}`
                : 'Your email address has been successfully changed.'}
            </Dialog.Description>
            <Button variant="brand" onClick={done} className="mt-6 min-h-12 w-full rounded-xl">
              Done
            </Button>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
