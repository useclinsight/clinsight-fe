'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, LoaderCircle, Mail } from 'lucide-react';
import { Button, Input } from '@clinsight/ui';
import { savePatientProfileAction } from '@/actions/patient-profile';
import { AvatarUpload, type AvatarSelection } from './AvatarUpload';

export function ProfileForm({
  firstName,
  lastName,
  avatarUrl,
  maxSizeMb,
}: {
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  maxSizeMb: number;
}) {
  const router = useRouter();
  const originalName = `${firstName} ${lastName}`.trim();
  const [nameEdit, setNameEdit] = useState<string>();
  const name = nameEdit ?? originalName;
  const [photo, setPhoto] = useState<AvatarSelection>();
  const [savedAvatar, setSavedAvatar] = useState<string | null | undefined>();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const lock = useRef(false);
  const valid =
    name.trim().split(/\s+/).length >= 2 &&
    name
      .trim()
      .split(/\s+/)
      .every((part) => part.length > 0);
  const changed = name.trim().replace(/\s+/g, ' ') !== originalName;
  useEffect(() => {
    if (photo) return () => URL.revokeObjectURL(photo.preview);
  }, [photo]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !valid || (!changed && !photo)) return;
    lock.current = true;
    setPending(true);
    setError('');
    const form = new FormData();
    form.set('full_name', name);
    form.set('save_name', changed ? '1' : '0');
    if (photo) form.set('avatar', photo.file);
    try {
      const result = await savePatientProfileAction(form);
      if (result.avatarSaved) {
        setPhoto(undefined);
        setSavedAvatar(result.avatar_url);
      }
      if (!result.success) {
        setError(result.message);
        if (result.avatarSaved) router.refresh();
        return;
      }
      router.push('/profile');
      router.refresh();
    } catch {
      setError('Could not save profile. Please try again. Your changes are still here.');
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  return (
    <form onSubmit={save} aria-busy={pending} className="space-y-7 pt-3">
      <AvatarUpload
        avatarUrl={savedAvatar === undefined ? avatarUrl : savedAvatar}
        fallback={`${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()}
        selection={photo}
        onSelect={(next) => {
          setPhoto(next);
          setError('');
        }}
        disabled={pending}
        maxSizeMb={maxSizeMb}
      />
      <div className="space-y-5">
        <div className="space-y-2">
          <label htmlFor="profile-full-name" className="block text-sm font-medium text-[#111827]">
            Full Name
          </label>
          <Input
            id="profile-full-name"
            autoComplete="name"
            value={name}
            disabled={pending}
            required
            maxLength={201}
            placeholder="Enter your full name"
            onChange={(event) => {
              setNameEdit(event.target.value);
              setError('');
            }}
            aria-invalid={Boolean(nameEdit && !valid)}
            aria-describedby={nameEdit && !valid ? 'profile-name-hint' : undefined}
            className="min-h-13 rounded-xl border-[#e5e7eb] px-4 text-base"
          />
          {nameEdit && !valid && (
            <p id="profile-name-hint" className="text-sm text-red-700">
              Enter your first and last name.
            </p>
          )}
        </div>
        <Link
          href="/profile/email"
          className="flex min-h-14 items-center gap-3 border-b border-[#f0f0f0] px-1 text-base text-[#111827]"
        >
          <Mail aria-hidden="true" className="size-5" />
          <span className="flex-1">Change Email</span>
          <ChevronRight aria-hidden="true" className="size-[18px]" />
        </Link>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <Button
        type="submit"
        variant="brand"
        disabled={pending || !valid || (!changed && !photo)}
        className="min-h-13 w-full gap-2 rounded-xl text-base font-semibold"
      >
        {pending && <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
        {pending ? 'Saving…' : 'Save Changes'}
      </Button>
    </form>
  );
}
