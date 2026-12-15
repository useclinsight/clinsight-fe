'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { AnimatePresence, motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ViewOffSlashIcon as EyeOffIcon } from '@hugeicons/core-free-icons';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import InputFieldContainer from '@/components/ui/InputFieldContainer';
import SuccessModal from '@/components/auth/SuccessModal';
import { backendUrl } from '@/lib/backend-url';

// ─── Schema ────────────────────────────────────────────────────────────────────

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getFutureTimestamp = (durationMs: number): number => {
  return Date.now() + durationMs;
};

function getSafeRedirectTarget(rawFrom: string | null): string {
  if (!rawFrom) return '/user';
  if (
    !rawFrom.startsWith('/') ||
    rawFrom.startsWith('//') ||
    rawFrom === '/login' ||
    rawFrom.startsWith('/login?')
  ) {
    return '/user';
  }
  return rawFrom;
}

const loginSchema = z.object({
  email: z
    .string()
    .min(1, { message: 'Email address is required' })
    .regex(EMAIL_REGEX, { message: 'Please enter a valid email address.' }),
  password: z.string().min(1, { message: 'Password is required' }),
});

type LoginValues = z.infer<typeof loginSchema>;

// ─── Main Component ────────────────────────────────────────────────────────────

export default function LoginContent() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [isLockedOut, setIsLockedOut] = useState(false);
  const redirectTargetRef = useRef<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
    clearErrors,
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema as any),
    defaultValues: { email: '', password: '' },
    mode: 'onChange',
  });

  // eslint-disable-next-line react-hooks/incompatible-library
  const values = watch();
  const emailValue = values.email || '';
  const isEmailValid = emailValue ? EMAIL_REGEX.test(emailValue.trim()) : false;
  const isPasswordValid = !!(values.password && values.password.trim().length > 0);

  const isFormValid = isEmailValid && isPasswordValid && !isLockedOut;

  // Lockout effect
  useEffect(() => {
    if (!emailValue) return;

    const checkLockout = () => {
      const stored = localStorage.getItem(`loginLockoutUntil_${emailValue}`);
      if (stored) {
        const lockoutTime = parseInt(stored, 10);
        const now = Date.now();
        if (now < lockoutTime) {
          setIsLockedOut(true);
          const remainingMinutes = Math.ceil((lockoutTime - now) / (60 * 1000));
          const msg = `Too many unsuccessful sign-in attempts. Please try again in ${remainingMinutes} minute${remainingMinutes > 1 ? 's' : ''} or reset your password.`;
          setApiError(msg);
          return true;
        } else {
          localStorage.removeItem(`loginLockoutUntil_${emailValue}`);
          setIsLockedOut(false);
          setFailedAttempts(0);
          setApiError(null);
        }
      } else {
        setIsLockedOut(false);
        setFailedAttempts(0);
        setApiError((prev) =>
          prev && prev.includes('unsuccessful sign-in attempts') ? null : prev,
        );
      }
      return false;
    };

    const wasLocked = checkLockout();
    let interval: NodeJS.Timeout | null = null;
    if (wasLocked || isLockedOut) {
      interval = setInterval(() => {
        const isStillLocked = checkLockout();
        if (!isStillLocked && interval) {
          clearInterval(interval);
        }
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [emailValue, isLockedOut]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromParam = params.get('from');
    if (fromParam) {
      redirectTargetRef.current = fromParam;
    }

    const oauthError = params.get('error') || params.get('oauth_error');
    const code = params.get('code');
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    const state = params.get('state');
    const role = params.get('role');

    if (!oauthError && !code && !accessToken) return;

    window.history.replaceState(null, '', window.location.pathname);

    if (role && role !== 'doctor') {
      const msg = 'That Google account is registered as a patient. Please use the patient app.';
      queueMicrotask(() => setApiError(msg));
      toast.error(msg);
      return;
    }

    if (oauthError) {
      const msg =
        oauthError === 'access_denied'
          ? 'Google sign in was cancelled.'
          : 'Unable to complete Google authentication. Please try again.';

      queueMicrotask(() => setApiError(msg));
      toast.error(msg);
      return;
    }

    const completeGoogleLogin = async () => {
      setApiError(null);

      try {
        const res = await fetch('/api/auth/google/callback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            code,
            access_token: accessToken,
            refresh_token: refreshToken,
            state,
          }),
        });

        const json = await res.json().catch(() => null);
        const redirectUrl = json?.data?.redirect_url;

        if (redirectUrl) {
          window.location.href = redirectUrl;
          return;
        }

        if (!res.ok) {
          const msg = mapApiError(res.status, json?.message ?? '');
          setApiError(msg);
          toast.error(msg);
          return;
        }

        // Session is set via HTTP-only cookie by callback API route.

        setShowSuccessModal(true);
      } catch {
        const msg = 'Something went wrong, please check your connection and try again';
        setApiError(msg);
        toast.error(msg);
      }
    };

    void completeGoogleLogin();
  }, []);

  // ── Submit ──────────────────────────────────────────────────────────────────

  const onSubmit = async (data: LoginValues) => {
    if (isLockedOut) return;
    setApiError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: data.email, password: data.password }),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok) {
        if (isInvalidCredentialResponse(res.status)) {
          const nextAttempts = failedAttempts + 1;
          setFailedAttempts(nextAttempts);

          if (nextAttempts >= 5) {
            const lockoutDuration = 15 * 60 * 1000; // 15 minutes lockout
            const lockoutTime = getFutureTimestamp(lockoutDuration);
            localStorage.setItem(`loginLockoutUntil_${data.email}`, lockoutTime.toString());
            setIsLockedOut(true);
            const lockoutMsg =
              'Too many unsuccessful sign-in attempts. Please try again in 15 minutes or reset your password.';
            setApiError(lockoutMsg);
            toast.error(lockoutMsg);
          } else {
            const credentialMsg = "We couldn't verify your email or password. Please try again.";
            setApiError(credentialMsg);
            toast.error(credentialMsg);
          }
          return;
        }

        const msg = mapApiError(res.status, json?.message ?? '');
        if (
          res.status === 429 ||
          msg.toLowerCase().includes('too many') ||
          msg.toLowerCase().includes('unsuccessful')
        ) {
          const lockoutDuration = 15 * 60 * 1000;
          const lockoutTime = getFutureTimestamp(lockoutDuration);
          localStorage.setItem(`loginLockoutUntil_${data.email}`, lockoutTime.toString());
          setIsLockedOut(true);
        }
        setApiError(msg);
        toast.error(msg);

        if (res.status === 403) {
          toast.info('Redirecting to verification page...');
          setTimeout(() => {
            router.push(`/verify-otp?email=${encodeURIComponent(data.email)}&resend=true`);
          }, 3000);
        }
        return;
      }

      // Session is set via HTTP-only cookie by login API.

      setFailedAttempts(0);
      localStorage.removeItem(`loginLockoutUntil_${data.email}`);
      setShowSuccessModal(true);
    } catch {
      const msg = 'Something went wrong, please check your connection and try again';
      setApiError(msg);
      toast.error(msg);
    }
  };

  const handleCredentialChange = () => {
    if (apiError) setApiError(null);
    clearErrors(['email', 'password']);
  };

  // ── Google OAuth ────────────────────────────────────────────────────────────

  const handleGoogleLogin = () => {
    try {
      const googleUrl = new URL(backendUrl('/api/v1/auth/google'));
      googleUrl.searchParams.set('role', 'doctor');
      googleUrl.searchParams.set('platform', 'web');
      const returnUrl = new URL(`${window.location.origin}/login`);
      if (redirectTargetRef.current) {
        returnUrl.searchParams.set('from', redirectTargetRef.current);
      }
      googleUrl.searchParams.set('return_url', returnUrl.toString());
      window.location.href = googleUrl.toString();
    } catch {
      const msg = 'Unable to initiate Google authentication. Please try again.';
      setApiError(msg);
      toast.error(msg);
    }
  };

  // ── Derived state ───────────────────────────────────────────────────────────

  return (
    <>
      {/* ── Split layout ─────────────────────────────────────────────────── */}
      <div className="flex min-h-dvh w-full bg-[#FFFFFE] lg:bg-white">
        {/* Left — hero image (desktop only) */}
        <div className="relative hidden min-h-dvh shrink-0 overflow-hidden lg:block lg:w-[46.18%]">
          <div className="absolute left-1/2 top-0 aspect-[665/1024] w-[max(100%,64.94140625dvh)] -translate-x-1/2">
            <Image
              src="/assets/login-design/doctor.png"
              alt="Doctor smiling in a white coat"
              fill
              sizes="46.18vw"
              className="object-fill"
              priority
              unoptimized
            />
          </div>

          <div className="absolute inset-0 bg-[linear-gradient(141.36deg,rgba(0,0,0,0.9)_1.88%,rgba(101,101,101,0.007)_46.53%,rgba(102,102,102,0)_92.84%)]" />
          <div className="absolute left-10 top-6 z-10 flex items-center gap-[4.087px] text-white">
            <Image src="/assets/login-design/logo-mark.svg" alt="" width={33.0375} height={41} />
            <span className="text-[20.436px] leading-none tracking-[-0.4087px]">Clinsight</span>
          </div>
        </div>

        {/* Right — form pane */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* The form is top aligned on mobile and centered in the right pane on desktop. */}
          <div className="flex flex-1 items-start justify-center px-4 pb-8 pt-[78px] lg:items-center lg:px-8 lg:py-8">
            <div className="w-full max-w-[519px] lg:translate-y-[1.5px]">
              <LoginForm
                register={register}
                handleSubmit={handleSubmit}
                errors={errors}
                isSubmitting={isSubmitting}
                isValid={isFormValid}
                apiError={apiError}
                showPassword={showPassword}
                setShowPassword={setShowPassword}
                onSubmit={onSubmit}
                onCredentialChange={handleCredentialChange}
                onGoogleLogin={handleGoogleLogin}
              />
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showSuccessModal && (
          <SuccessModal
            title="Welcome Back!"
            message="You have successfully logged in."
            onComplete={() => {
              setShowSuccessModal(false);
              router.push(getSafeRedirectTarget(redirectTargetRef.current));
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Error mapper ───────────────────────────────────────────────────────────────

function mapApiError(status: number, message: string): string {
  if (isInvalidCredentialResponse(status))
    return "We couldn't verify your email or password. Please try again.";
  if (status === 403) return 'Please verify your email before logging in.';
  if (status === 429 || message.toLowerCase().includes('too many'))
    return 'Too many unsuccessful sign-in attempts. Please try again in 15 minutes or reset your password.';
  return 'Something went wrong, please check your connection and try again';
  return message || 'Something went wrong. Please try again.';
}

function isInvalidCredentialResponse(status: number): boolean {
  return status === 400 || status === 401 || status === 404 || status === 422;
}

// ─── Inner Form ─────────────────────────────────────────────────────────────────

interface LoginFormProps {
  register: any;
  handleSubmit: any;
  errors: any;
  isSubmitting: boolean;
  isValid: boolean;
  apiError: string | null;
  showPassword: boolean;
  setShowPassword: (v: boolean) => void;
  onSubmit: (data: LoginValues) => Promise<void>;
  onCredentialChange: () => void;
  onGoogleLogin: () => void;
}

function LoginForm({
  register,
  handleSubmit,
  errors,
  isSubmitting,
  isValid,
  apiError,
  showPassword,
  setShowPassword,
  onSubmit,
  onCredentialChange,
  onGoogleLogin,
}: LoginFormProps) {
  return (
    <div className="flex w-full flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col gap-2 lg:gap-4">
        <h1 className="font-sans text-2xl font-semibold leading-[1.3] tracking-[-0.48px] text-text-primary lg:text-4xl lg:leading-[1.2] lg:tracking-[-0.72px]">
          Welcome back
        </h1>
        <p className="font-sans text-sm font-normal leading-[21px] tracking-[-0.14px] text-secondary-3 lg:text-base lg:leading-6 lg:tracking-[-0.16px]">
          Review patient cases, interpret lab results, and manage your consultations securely.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-col gap-5" noValidate>
        {/* Fields */}
        <div className="flex flex-col gap-4 [&_label]:text-sm">
          {/* Email */}
          <InputFieldContainer
            label="Email address"
            mobileLabel="Email"
            htmlFor="email"
            error={errors.email?.message}
          >
            <Input
              id="email"
              {...register('email', { onChange: onCredentialChange })}
              type="email"
              placeholder="Enter your email"
              className="h-[52px] rounded-[12px] border-[#D0D0D0] bg-[#FFFFFE] leading-[21px] tracking-[-0.14px]"
              error={!!errors.email}
              autoComplete="email"
            />
          </InputFieldContainer>

          {/* Password */}
          <div className="flex flex-col gap-1">
            <InputFieldContainer
              label="Password"
              htmlFor="password"
              error={errors.password?.message}
            >
              <div className="relative w-full">
                <Input
                  id="password"
                  {...register('password', { onChange: onCredentialChange })}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  className="h-[52px] rounded-[12px] border-[#D0D0D0] bg-[#FFFFFE] pr-12 leading-[21px] tracking-[-0.14px]"
                  error={!!errors.password}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-4 top-1/2 flex size-[15px] -translate-y-1/2 cursor-pointer items-center justify-center text-text-disabled transition-colors hover:text-text-primary lg:size-[20px]"
                >
                  {showPassword ? (
                    <HugeiconsIcon icon={EyeOffIcon} size={15} className="lg:size-5" />
                  ) : (
                    <>
                      <Image
                        src="/assets/login-design/eye-mobile.svg"
                        alt=""
                        width={13.3438}
                        height={12.0937}
                        className="lg:hidden"
                      />
                      <Image
                        src="/assets/login-design/eye.svg"
                        alt=""
                        width={17.5104}
                        height={15.8437}
                        className="hidden lg:block"
                      />
                    </>
                  )}
                </button>
              </div>
            </InputFieldContainer>
            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="font-sans text-xs font-normal leading-[21px] tracking-[-0.12px] text-primary-blue underline transition-opacity hover:opacity-80 lg:text-sm lg:tracking-[-0.14px]"
              >
                Forgot Password?
              </Link>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-[11px] flex flex-col items-center gap-[17px] lg:mt-3">
          <Button
            type="submit"
            disabled={isSubmitting || !isValid}
            className={cn(
              'h-[52px] w-full rounded-[12px] px-6 py-3 font-sans text-base font-medium leading-6 tracking-[-0.16px] transition-colors select-none',
              !isSubmitting && isValid
                ? 'bg-primary-blue text-white hover:bg-primary-blue/90 cursor-pointer'
                : 'bg-[#F5F5F5] text-text-disabled cursor-not-allowed',
            )}
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <Spinner />
                Signing in…
              </span>
            ) : (
              'Sign in'
            )}
          </Button>

          {/* API-level error (non-field) */}
          <AnimatePresence>
            {apiError && !errors.email && !errors.password && (
              <motion.p
                key="api-error"
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="text-xs italic font-medium text-red-500 w-full text-center"
              >
                {apiError}
              </motion.p>
            )}
          </AnimatePresence>

          {/* Divider */}
          <div className="flex h-[22px] w-full items-center gap-1.5">
            <div className="h-0 flex-1 border-t border-[#F0F0F0]" />
            <span className="font-sans text-sm font-normal leading-[21px] tracking-[-0.14px] text-text-disabled">
              or
            </span>
            <div className="h-0 flex-1 border-t border-[#F0F0F0]" />
          </div>

          {/* Google */}
          <Button
            type="button"
            variant="outline"
            onClick={onGoogleLogin}
            className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-[8px] border-[0.6px] border-[#D0D0D0] bg-[#FFFFFE] font-sans text-base font-medium tracking-[-0.16px] text-secondary-3 transition-colors hover:bg-slate-50 lg:border"
          >
            <span className="flex size-6 items-center justify-center">
              <Image src="/assets/login-design/google.svg" alt="" width={20} height={20} />
            </span>
            Google
          </Button>

          {/* Sign up link */}
          <div className="text-center font-sans">
            <span className="text-sm font-normal leading-[21px] tracking-[-0.14px] text-secondary-3">
              Don&apos;t have an account?{' '}
            </span>
            <Link
              href="/signup"
              className="text-sm font-normal leading-[21px] tracking-[-0.14px] text-primary-blue underline"
            >
              Sign up
            </Link>
          </div>
        </div>

        {/* Footer terms */}
        <div className="flex min-h-14 w-full justify-center p-2.5">
          <p className="w-[302px] text-center font-sans text-xs font-normal leading-[18px] tracking-[-0.12px] text-text-primary">
            By continuing, you have read and agreed to Clinsight&apos;s{' '}
            <Link
              href="/terms-and-conditions"
              className="font-medium leading-[18px] text-primary-blue underline"
            >
              Terms and Conditions.
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}

// ─── Spinner ────────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <svg
      className="animate-spin h-5 w-5 text-white"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <line
        x1="12"
        y1="6"
        x2="12"
        y2="2"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="1.0"
      />
      <line
        x1="16.24"
        y1="7.76"
        x2="19.07"
        y2="4.93"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.875"
      />
      <line
        x1="18"
        y1="12"
        x2="22"
        y2="12"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.75"
      />
      <line
        x1="16.24"
        y1="16.24"
        x2="19.07"
        y2="19.07"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.625"
      />
      <line
        x1="12"
        y1="18"
        x2="12"
        y2="22"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.5"
      />
      <line
        x1="7.76"
        y1="16.24"
        x2="4.93"
        y2="19.07"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.375"
      />
      <line
        x1="6"
        y1="12"
        x2="2"
        y2="12"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.25"
      />
      <line
        x1="7.76"
        y1="7.76"
        x2="4.93"
        y2="4.93"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.125"
      />
    </svg>
  );
}
