import { Avatar, Button } from '@clinsight/ui';
import {
  Bell,
  ChevronRight,
  FileText,
  LockKeyhole,
  MessageCircle,
  RefreshCw,
  Shield,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { PatientSignOutButton } from '@/components/PatientSignOutButton';
import { DeleteAccountButton } from '@/components/profile/DeleteAccountButton';
import { ProfilePageHeader } from '@/components/profile/ProfilePageHeader';
import { patientApi } from '@/lib/patient-api';

export const metadata = { title: 'Account Settings · Clinsight' };

function MenuSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-[11px] font-semibold tracking-[0.8px] text-[#757575] uppercase">
        {title}
      </h2>
      <div className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white [&>*+*]:border-t [&>*+*]:border-[#f0f0f0]">
        {children}
      </div>
    </section>
  );
}
function MenuRow({ href, label, icon: Icon }: { href: string; label: string; icon: LucideIcon }) {
  return (
    <Link
      href={href}
      className="flex min-h-14 items-center gap-3 px-4 py-3.5 text-base text-[#111827] hover:bg-[#fafafa]"
    >
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      <span className="min-w-0 flex-1">{label}</span>
      <ChevronRight aria-hidden="true" className="size-[18px] shrink-0" />
    </Link>
  );
}
async function ProfileContent() {
  const result = await patientApi.getProfile();
  if (!result.ok)
    return (
      <div role="alert" className="space-y-3 rounded-xl border border-[#e5e7eb] p-5">
        <h2 className="text-lg font-semibold">We couldn’t load your profile</h2>
        <p className="text-sm text-[#374151]">{result.message}</p>
        <Button asChild variant="outline" className="min-h-11 gap-2">
          <Link href="/profile">
            <RefreshCw aria-hidden="true" className="size-4" />
            Retry
          </Link>
        </Button>
      </div>
    );
  const profile = result.data;
  const name = `${profile.first_name} ${profile.last_name}`.trim();
  const initials = `${profile.first_name.charAt(0)}${profile.last_name.charAt(0)}`.toUpperCase();
  return (
    <div className="space-y-6">
      <div className="flex min-w-0 items-center gap-4 rounded-xl border border-[#e5e7eb] bg-white p-4">
        <Avatar
          src={profile.avatar_url ?? undefined}
          alt={`${name}'s profile photo`}
          fallback={initials}
          size="xl"
          className="size-16 shrink-0 border-0 bg-[#e8eff8] text-[22px] font-semibold text-primary-blue"
        />
        <div className="min-w-0 space-y-1">
          <h2 className="text-base leading-6 font-semibold text-[#111827] [overflow-wrap:anywhere]">
            {name}
          </h2>
          <p className="text-sm leading-5 text-[#374151] [overflow-wrap:anywhere]">
            {profile.email}
          </p>
        </div>
      </div>
      <MenuSection title="Account">
        <MenuRow href="/profile/edit" label="Edit Profile" icon={UserRound} />
        <MenuRow href="/profile/password" label="Change Password" icon={LockKeyhole} />
        <MenuRow href="/profile/notifications" label="Notifications" icon={Bell} />
        <PatientSignOutButton appearance="row" />
      </MenuSection>
      <MenuSection title="Support and Legal">
        <MenuRow href="/privacy" label="Privacy Policy" icon={Shield} />
        <MenuRow href="/terms" label="Terms" icon={FileText} />
        <MenuRow href="mailto:clinsightai@gmail.com" label="Support" icon={MessageCircle} />
      </MenuSection>
      <section className="space-y-2">
        <h2 className="text-[11px] font-semibold tracking-[0.8px] text-[#7a3030] uppercase">
          Danger Zone
        </h2>
        <DeleteAccountButton />
      </section>
    </div>
  );
}
export default function ProfilePage() {
  return (
    <div className="mx-auto min-w-0 max-w-2xl space-y-6">
      <ProfilePageHeader title="Account Settings" backHref="/dashboard" />
      <Suspense
        fallback={
          <div role="status" className="space-y-6">
            <p className="sr-only">Loading your profile…</p>
            <div className="h-24 animate-pulse rounded-xl bg-slate-50" />
            <div className="h-56 animate-pulse rounded-xl bg-slate-50" />
          </div>
        }
      >
        <ProfileContent />
      </Suspense>
    </div>
  );
}
