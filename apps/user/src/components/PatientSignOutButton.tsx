'use client';

import Image from 'next/image';
import { Button } from '@clinsight/ui';
import { ChevronRight, LogOut } from 'lucide-react';
import { AlertDialog } from 'radix-ui';
import { useRef, useState } from 'react';
import { signOut } from '@/actions/patient-session';
import { withSessionLock } from '@/lib/browser-session-lock';

export function PatientSignOutButton({
  appearance = 'button',
  collapsed = false,
}: {
  appearance?: 'button' | 'navigation' | 'row';
  collapsed?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const lock = useRef(false);
  const navigation = appearance === 'navigation';
  const row = appearance === 'row';
  async function confirm() {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setFailed(false);
    try {
      await withSessionLock(signOut);
    } catch {
      lock.current = false;
      setFailed(true);
      setPending(false);
    }
  }
  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!lock.current) {
          setOpen(next);
          if (next) setFailed(false);
        }
      }}
    >
      <AlertDialog.Trigger asChild>
        <Button
          type="button"
          variant={navigation || row ? 'ghost' : 'outline'}
          size="sm"
          aria-label={collapsed ? 'Sign out' : undefined}
          title={collapsed ? 'Sign out' : undefined}
          className={
            row
              ? 'h-auto min-h-14 w-full justify-start gap-3 rounded-none px-4 py-3.5 text-base font-normal text-[#7a3030]'
              : navigation
                ? collapsed
                  ? 'h-11 w-full justify-center rounded-xl px-0 text-slate-600'
                  : 'h-11 w-full justify-start gap-2.5 rounded-xl px-3 text-slate-600'
                : 'min-h-11 rounded-lg'
          }
        >
          {(navigation || row) && <LogOut aria-hidden="true" className="size-5 shrink-0" />}
          <span className={collapsed ? 'sr-only' : row ? 'flex-1 text-left' : undefined}>
            {row ? 'Logout' : 'Sign out'}
          </span>
          {row && <ChevronRight aria-hidden="true" className="size-[18px] shrink-0" />}
        </Button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/35" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[20px] bg-white p-6 text-center shadow-xl outline-none">
          <Image
            src="/assets/profile/exit.png"
            width={120}
            height={120}
            alt=""
            className="mx-auto mb-5"
          />
          <AlertDialog.Title className="text-xl font-semibold text-[#111827]">
            Logout From Clinsight?
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm leading-5 text-[#374151]">
            Sign in again anytime to continue accessing your reports and consultations.
          </AlertDialog.Description>
          {failed && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              Please try signing out again.
            </p>
          )}
          <div className="mt-6 grid gap-3">
            <AlertDialog.Action asChild>
              <Button
                variant="destructive"
                disabled={pending}
                onClick={(event) => {
                  event.preventDefault();
                  void confirm();
                }}
                className="min-h-12 rounded-xl"
              >
                {pending ? 'Logging out…' : 'Logout'}
              </Button>
            </AlertDialog.Action>
            <AlertDialog.Cancel asChild>
              <Button variant="outline" disabled={pending} className="min-h-12 rounded-xl">
                Cancel
              </Button>
            </AlertDialog.Cancel>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
