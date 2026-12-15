import { PasswordForm } from '@/components/profile/PasswordForm';
import { ProfilePageHeader } from '@/components/profile/ProfilePageHeader';

export const metadata = { title: 'Change Password · Clinsight' };
export default function ChangePasswordPage() {
  return (
    <div className="mx-auto min-w-0 max-w-lg space-y-6">
      <ProfilePageHeader title="Change Password" backHref="/profile" />
      <div className="space-y-2">
        <h2 className="text-[32px] leading-10 font-bold">Create New Password</h2>
        <p className="text-sm leading-5 text-[#374151]">Choose a new password for your account.</p>
      </div>
      <PasswordForm />
    </div>
  );
}
