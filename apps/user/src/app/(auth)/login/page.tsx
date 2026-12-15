import Link from 'next/link';
import { PatientAuthHeading } from '@/components/PatientAuthHeading';
import { PatientGuestUploadSheet } from '@/components/PatientGuestUploadSheet';
import { guestLabFileLimitMb } from '@/lib/guest-lab-file';
import { PatientSignInForm } from '@/components/PatientSignInForm';
import { GoogleAuthButton } from '@/components/patient/GoogleAuthButton';
import { loginContinuation } from '@/lib/patient-login-context';

export default async function UserLoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    signout?: string;
    password?: string;
    reason?: string;
    oauth_error?: string;
    caseId?: string;
    from?: string;
  }>;
}) {
  const query = await searchParams;
  const { signout, password, reason, oauth_error } = query;
  const continuation = loginContinuation(query);
  return (
    <>
      <PatientAuthHeading
        title="Welcome Back"
        description="Sign in to access your health insights"
      />
      {signout === 'local' && (
        <p role="status" className="mt-5 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          You signed out of this browser. We couldn’t confirm that the server session ended.
        </p>
      )}
      {oauth_error === 'wrong_role' && (
        <p role="alert" className="mt-5 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          That Google account is registered as a doctor account. Please use the doctor portal.
        </p>
      )}
      {reason === 'refresh_failed' && (
        <p role="alert" className="mt-5 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          Your session could not be renewed. Please sign in again.
        </p>
      )}
      {password === 'updated' && (
        <p role="status" className="mt-5 rounded-md bg-primary-subtle p-3 text-sm text-slate-700">
          Your password was updated. Sign in with your new password.
        </p>
      )}
      {continuation && (
        <p className="mt-5 rounded-xl bg-primary-subtle p-3 text-sm leading-5 text-slate-700">
          Sign in to continue with your report and health insights.
        </p>
      )}
      {oauth_error === 'unavailable' && (
        <p role="alert" className="mt-5 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          Google sign-in is temporarily unavailable. Please try again or sign in with your email.
        </p>
      )}
      <PatientSignInForm continuation={continuation} />
      <div className="mt-5 flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-gray-200" /> or <span className="h-px flex-1 bg-gray-200" />
      </div>
      <div className="mt-4 grid gap-3">
        <GoogleAuthButton label="Sign in with Google" continuation={continuation} />
        <PatientGuestUploadSheet maxSizeMb={guestLabFileLimitMb()} className="h-[50px] text-sm" />
      </div>
      <p className="mt-6 text-center text-sm text-slate-600">
        Don’t have an account?{' '}
        <Link
          href="/signup"
          className="font-semibold text-primary-blue underline underline-offset-2"
        >
          Sign Up
        </Link>
      </p>
    </>
  );
}
