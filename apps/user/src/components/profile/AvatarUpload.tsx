'use client';

import { Avatar } from '@clinsight/ui';
import { Camera, ImageIcon, Pencil, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useRef, useState } from 'react';

export type AvatarSelection = { file: File; preview: string };
export function AvatarUpload({
  avatarUrl,
  fallback,
  selection,
  onSelect,
  disabled,
  maxSizeMb,
}: {
  avatarUrl: string | null;
  fallback: string;
  selection?: AvatarSelection;
  onSelect: (selection: AvatarSelection) => void;
  disabled: boolean;
  maxSizeMb: number;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const camera = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);
  function select(file?: File) {
    if (!file || disabled) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPEG, PNG or WebP image.');
      return;
    }
    if (!file.size || file.size > maxSizeMb * 1048576) {
      setError(`Choose a non-empty image no larger than ${maxSizeMb} MB.`);
      return;
    }
    setError('');
    onSelect({ file, preview: URL.createObjectURL(file) });
    setOpen(false);
  }
  return (
    <div className="space-y-3">
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <button
            type="button"
            disabled={disabled}
            aria-label="Edit profile picture"
            className="relative mx-auto block size-[110px] rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-blue disabled:opacity-60"
          >
            <Avatar
              key={selection?.preview ?? avatarUrl}
              src={selection?.preview ?? avatarUrl ?? undefined}
              fallback={fallback}
              alt="Your profile photo"
              className="size-[110px] border-0 bg-[#e8eff8] text-[32px] text-primary-blue"
            />
            <span className="absolute right-0 bottom-0 grid size-8 place-items-center rounded-full border border-[#f0f0f0] bg-white text-[#111827]">
              <Pencil aria-hidden="true" className="size-[15px]" />
            </span>
          </button>
        </Dialog.Trigger>
        {[
          { ref: camera, capture: 'environment' as const },
          { ref: library, capture: undefined },
        ].map(({ ref, capture }, index) => (
          <input
            key={index}
            ref={ref}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture={capture}
            hidden
            onChange={(event) => {
              select(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        ))}
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/35" />
          <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-lg rounded-t-3xl bg-white p-6 pb-[max(2rem,env(safe-area-inset-bottom))] outline-none sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[calc(100%-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl">
            <div className="mb-5 flex items-center justify-between gap-3">
              <Dialog.Title className="text-base font-medium">Edit profile picture</Dialog.Title>
              <Dialog.Close
                aria-label="Close photo picker"
                className="grid size-11 place-items-center rounded-full hover:bg-slate-50"
              >
                <X aria-hidden="true" className="size-5" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">
              Take a photo or choose one from your photo library.
            </Dialog.Description>
            <div className="divide-y divide-[#f0f0f0] overflow-hidden rounded-xl border border-[#f0f0f0]">
              <button
                type="button"
                onClick={() => camera.current?.click()}
                className="flex min-h-14 w-full items-center justify-between px-4 text-base hover:bg-slate-50"
              >
                Take photo
                <Camera aria-hidden="true" className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => library.current?.click()}
                className="flex min-h-14 w-full items-center justify-between px-4 text-base hover:bg-slate-50"
              >
                Choose photo
                <ImageIcon aria-hidden="true" className="size-5" />
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {error && (
        <p role="alert" className="text-center text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
