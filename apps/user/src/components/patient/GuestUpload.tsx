import { UploadCard } from './UploadCard';

export function GuestUpload({ maxSizeMb }: { maxSizeMb: number }) {
  return <UploadCard mode="guest" maxSizeMb={maxSizeMb} />;
}
