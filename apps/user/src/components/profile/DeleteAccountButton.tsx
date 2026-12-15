'use client';

import { useRef, useState } from 'react';
import { AlertDialog } from 'radix-ui';
import { Button, Input } from '@clinsight/ui';
import { LoaderCircle, Trash2 } from 'lucide-react';
import { deletePatientAccountAction } from '@/actions/patient-profile';

export function DeleteAccountButton({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [step, setStep] = useState<'warning' | 'confirm'>('warning');
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  function changeOpen(next: boolean) {
    if (lock.current) return;
    setOpen(next);
    setStep('warning');
    setConfirmation('');
    setError('');
  }
  async function remove() {
    if (lock.current || confirmation.trim() !== 'Delete') return;
    lock.current = true;
    setPending(true);
    setError('');
    try {
      const result = await deletePatientAccountAction({ confirmation: 'DELETE' });
      if (!result.success) setError(result.message);
    } catch {
      setError('Could not delete account. Please try again.');
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  return (
    <AlertDialog.Root open={open} onOpenChange={changeOpen}>
      <AlertDialog.Trigger asChild>
        <button
          type="button"
          className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-[#fdf0f0] px-4 py-3.5 text-base font-medium text-[#7a3030] hover:bg-red-100"
        >
          <Trash2 aria-hidden="true" className="size-5" />
          Delete Account
        </button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/35" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white p-6 text-center shadow-xl outline-none">
          <div
            aria-hidden="true"
            className="mx-auto mb-5 grid size-20 place-items-center rounded-full bg-[#fce8e8]"
          >
            <Trash2 className="size-8 text-[#ef4444]" />
          </div>
          <AlertDialog.Title className="text-xl font-semibold">
            {step === 'warning' ? 'Delete Account' : 'Confirm Account Deletion'}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-3 text-sm leading-6 text-[#374151]">
            {step === 'warning'
              ? 'Deleting your account will permanently erase your medical insights, history, and saved records. This action cannot be undone.'
              : 'Type Delete below to confirm you want to permanently delete your account.'}
          </AlertDialog.Description>
          {step === 'confirm' && (
            <div className="mt-5 text-left">
              <label htmlFor="account-delete-confirmation" className="sr-only">
                Type Delete to confirm
              </label>
              <Input
                id="account-delete-confirmation"
                autoComplete="off"
                placeholder="Delete"
                value={confirmation}
                disabled={pending}
                onChange={(event) => {
                  setConfirmation(event.target.value);
                  setError('');
                }}
                className="min-h-13 rounded-xl text-base"
              />
            </div>
          )}
          {error && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="mt-6 grid gap-3">
            {step === 'warning' ? (
              <Button
                variant="destructive"
                onClick={() => setStep('confirm')}
                className="min-h-12 rounded-xl"
              >
                Delete Account
              </Button>
            ) : (
              <AlertDialog.Action asChild>
                <Button
                  variant="destructive"
                  disabled={pending || confirmation.trim() !== 'Delete'}
                  onClick={(event) => {
                    event.preventDefault();
                    void remove();
                  }}
                  className="min-h-12 gap-2 rounded-xl"
                >
                  {pending && (
                    <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
                  )}
                  {pending ? 'Deleting…' : 'Delete Account'}
                </Button>
              </AlertDialog.Action>
            )}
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
