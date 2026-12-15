'use client';

import { useId } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUpCircle } from 'lucide-react';
import { Button } from '@clinsight/ui';
import type { UploadMode } from '@/lib/lab-upload';
import { LabUploadPicker } from './upload/LabUploadPicker';

export function UploadCard({
  mode = 'patient',
  maxSizeMb = 10,
}: {
  mode?: UploadMode;
  maxSizeMb?: number;
}) {
  const heading = useId();
  const pathname = usePathname();
  return (
    <section
      aria-labelledby={heading}
      className="flex min-w-0 flex-col justify-center rounded-2xl border border-[#f0f0f0] bg-[#fafafa] p-8 text-center"
    >
      <h2 id={heading} className="text-2xl leading-8 font-bold text-[#111827]">
        Upload your result
      </h2>
      <p className="mt-2 text-sm leading-5 text-[#374151]">Upload your lab report to get started</p>
      <LabUploadPicker
        mode={mode}
        origin={pathname.startsWith('/insights') ? 'insights' : 'home'}
        maxSizeMb={maxSizeMb}
        trigger={
          <Button
            variant="brand"
            aria-label="Upload lab result"
            className="mx-auto mt-6 min-h-13 w-full max-w-md gap-2 rounded-xl px-4 py-3.5 text-base leading-6 font-semibold"
          >
            <ArrowUpCircle aria-hidden="true" className="size-5 shrink-0" />
            Upload Result
          </Button>
        }
      />
      <p className="mt-4 text-xs leading-4 font-medium text-[#374151]">
        JPEG, PDF and PNG formats up to {maxSizeMb}MB
      </p>
    </section>
  );
}
