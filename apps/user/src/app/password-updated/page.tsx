'use client';

import Image from 'next/image';
import { Dialog } from 'radix-ui';
import { Button } from '@clinsight/ui';

export default function PasswordUpdatedPage() {
  function done() {
    window.location.replace('/login?password=updated');
  }
  return (
    <main className="min-h-dvh bg-white">
      <Dialog.Root
        open
        onOpenChange={(open) => {
          if (!open) done();
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/45" />
          <Dialog.Content className="fixed top-1/2 left-1/2 w-[calc(100%-3rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-white px-6 pt-9 pb-7 text-center shadow-xl outline-none">
            <Image
              src="/assets/profile/password-checked.png"
              width={96}
              height={96}
              alt=""
              className="mx-auto"
            />
            <Dialog.Title className="mt-6 text-xl font-bold">Success</Dialog.Title>
            <Dialog.Description className="mt-3 text-sm leading-[22px] text-[#555]">
              Your password has successfully been updated. Sign in again with your new password.
            </Dialog.Description>
            <Button variant="brand" onClick={done} className="mt-7 min-h-13 w-full rounded-xl">
              Back To Login
            </Button>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </main>
  );
}
