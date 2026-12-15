import { DeleteAccountButton } from '@/components/profile/DeleteAccountButton';
import { ProfilePageHeader } from '@/components/profile/ProfilePageHeader';

export const metadata = { title: 'Delete Account · Clinsight' };
export default function DeleteAccountPage() {
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <ProfilePageHeader title="Delete Account" backHref="/profile" />
      <DeleteAccountButton defaultOpen />
    </div>
  );
}
