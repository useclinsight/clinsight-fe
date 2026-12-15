'use client';

import { useRef, useState, type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Folder, ImageIcon, Upload, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { Button } from '@clinsight/ui';
import { guestLabTypes } from '@/lib/guest-lab-file';
import { stageLabUpload } from '@/lib/lab-upload-session';
import { uploadPreviewPath, type UploadMode, type UploadOrigin } from '@/lib/lab-upload';

export function LabUploadPicker({
  mode,
  origin = 'home',
  maxSizeMb = 10,
  trigger,
}: {
  mode: UploadMode;
  origin?: UploadOrigin;
  maxSizeMb?: number;
  trigger: ReactElement;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sources, setSources] = useState(false);
  const [drag, setDrag] = useState(0);
  const dragStart = useRef<{ y: number; time: number } | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const photos = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) {
      setSources(false);
      setDrag(0);
      dragStart.current = null;
    }
  }

  function selectFile(selected?: File) {
    if (!selected) return;
    // Some browsers provide an empty or generic MIME type for a valid document.
    const extension = selected.name.split('.').pop()?.toLowerCase();
    const inferred = (
      {
        pdf: 'application/pdf',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        webp: 'image/webp',
      } as Record<string, string>
    )[extension ?? ''];
    const type =
      !selected.type || selected.type === 'application/octet-stream' ? inferred : selected.type;
    const file =
      type && type !== selected.type
        ? new File([selected], selected.name, { type, lastModified: selected.lastModified })
        : selected;
    const failure = !guestLabTypes.includes(file.type)
      ? 'file-type'
      : !file.size || file.size > maxSizeMb * 1048576
        ? 'file-size'
        : undefined;
    const draftId = stageLabUpload(mode, origin, failure ? undefined : file, failure);
    changeOpen(false);
    router.push(uploadPreviewPath(mode, origin, undefined, draftId));
  }

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      {[
        { ref: camera, accept: 'image/jpeg,image/png', capture: 'environment' as const },
        { ref: photos, accept: 'image/jpeg,image/png,image/webp' },
        { ref: files, accept: guestLabTypes.join(',') },
      ].map((input, index) => (
        <input
          key={index}
          ref={input.ref}
          type="file"
          accept={input.accept}
          capture={input.capture}
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            selectFile(file);
          }}
        />
      ))}
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          style={drag ? { transform: `translateY(${drag}px)` } : undefined}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[calc(100dvh-1rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-[32px] bg-white px-6 pt-2.5 pb-[max(3rem,env(safe-area-inset-bottom))] shadow-xl outline-none sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[calc(100%-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:p-8"
        >
          <div
            className="mx-auto flex h-[37px] w-30 touch-none justify-center sm:hidden"
            onPointerDown={(event) => {
              dragStart.current = { y: event.clientY, time: Date.now() };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (dragStart.current) setDrag(Math.max(0, event.clientY - dragStart.current.y));
            }}
            onPointerUp={(event) => {
              const start = dragStart.current;
              if (start) {
                const distance = Math.max(0, event.clientY - start.y);
                if (distance > 100 || distance / Math.max(1, Date.now() - start.time) > 0.4)
                  changeOpen(false);
              }
              dragStart.current = null;
              setDrag(0);
            }}
            onPointerCancel={() => {
              dragStart.current = null;
              setDrag(0);
            }}
          >
            <span aria-hidden="true" className="h-[5px] w-16 rounded-full bg-[#c7c7c7]" />
          </div>
          <Dialog.Title
            className={
              sources ? 'sr-only' : 'px-6 text-center text-xl leading-[26px] font-medium text-black'
            }
          >
            {sources ? 'Choose an upload source' : 'Upload Your Lab Result'}
          </Dialog.Title>
          <Dialog.Description
            className={
              sources
                ? 'sr-only'
                : 'mt-2 text-center text-sm leading-[21px] tracking-[-0.14px] text-[#494949]'
            }
          >
            {sources
              ? 'Take a photo, choose from your photo library, or browse your files.'
              : 'Upload a lab report to get started'}
          </Dialog.Description>
          {sources ? (
            <div className="sm:pt-2">
              <div className="divide-y divide-[#e5e7eb] overflow-hidden rounded-[14px] border border-[#f0f0f0]">
                {[
                  { label: 'Take Photo', icon: Camera, input: camera },
                  { label: 'Photo Library', icon: ImageIcon, input: photos },
                  { label: 'Browse Files', icon: Folder, input: files },
                ].map(({ label, icon: Icon, input }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => input.current?.click()}
                    className="flex min-h-14 w-full items-center gap-3 bg-white px-4 text-left text-[15px] leading-[22px] text-[#1b1b1b] hover:bg-[#f5f5f5]"
                  >
                    <Icon aria-hidden="true" className="size-[21px] shrink-0" />
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setSources(false)}
                className="mt-2 min-h-12 w-full rounded-[14px] text-[15px] font-medium text-primary-blue hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="text-center">
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close upload"
                  className="absolute top-2 right-2 grid size-11 place-items-center rounded-full text-slate-500 hover:bg-slate-50"
                >
                  <X aria-hidden="true" className="size-5" />
                </button>
              </Dialog.Close>
              <p className="mt-2 text-xs leading-[18px] text-[#767676]">
                JPEG, PDF and PNG formats up to {maxSizeMb} MB
              </p>
              <Button
                variant="brand"
                onClick={() => setSources(true)}
                className="mx-auto mt-6 min-h-12 gap-2 rounded-lg px-6 text-sm font-medium"
              >
                <Upload aria-hidden="true" className="size-[18px]" />
                Upload Result
              </Button>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
