'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { loginPath } from '@/lib/patient-login-context';
import type { UploadOrigin } from '@/lib/lab-upload';

export function GuestLimitSheet({
  open,
  onOpenChange,
  caseId,
  origin = 'home',
}: {
  open: boolean;
  caseId?: string;
  origin?: UploadOrigin;
  onOpenChange: (open: boolean) => void;
}) {
  const dragStart = useRef<{ y: number; time: number } | null>(null);
  const [drag, setDrag] = useState(0);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0" />
        <Dialog.Content
          style={drag ? { transform: `translateY(${drag}px)` } : undefined}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[calc(100dvh-1rem)] max-w-lg overflow-y-auto rounded-t-[32px] bg-white px-6 pt-2.5 pb-[max(3rem,env(safe-area-inset-bottom))] text-center shadow-xl outline-none motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:slide-in-from-bottom"
        >
          <div
            className="mx-auto flex h-[37px] w-30 touch-none items-center justify-center"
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
                  onOpenChange(false);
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
          <Dialog.Close
            aria-label="Close account invitation"
            className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-[#6b7280]"
          >
            <X className="size-5" />
          </Dialog.Close>
          <Image src="/assets/chat/speak.png" width={120} height={120} alt="" className="mx-auto" />
          <Dialog.Title className="mt-6 text-2xl leading-[31px] font-semibold tracking-[-0.48px] text-[#111827]">
            Continue your conversation
          </Dialog.Title>
          <Dialog.Description className="mt-1.5 text-xs leading-[18px] text-[#6b7280]">
            Create an account to keep chatting with Flo and save your health insights securely.
          </Dialog.Description>
          <Link
            href="/signup?guest=1"
            className="mt-10 block w-full rounded-xl bg-primary-blue px-4 py-4 text-base leading-6 font-semibold text-white"
          >
            Get started
          </Link>
          <p className="mt-4 text-sm leading-[21px] text-[#6b7280]">
            Already have an account?{' '}
            <Link
              href={loginPath(caseId ? { caseId, origin } : undefined)}
              className="font-medium text-primary-blue underline"
            >
              Login
            </Link>
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
