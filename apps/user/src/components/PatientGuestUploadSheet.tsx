'use client';

import { Button } from '@clinsight/ui';
import { cn } from '@clinsight/lib';
import { LabUploadPicker } from './patient/upload/LabUploadPicker';

export function PatientGuestUploadSheet({
  maxSizeMb,
  className,
}: {
  maxSizeMb: number;
  className?: string;
}) {
  return (
    <LabUploadPicker
      mode="guest"
      maxSizeMb={maxSizeMb}
      trigger={
        <Button
          variant="outline"
          className={cn(
            'h-12 rounded-xl border-gray-300 bg-white text-base text-gray-800',
            className,
          )}
        >
          Continue as guest
        </Button>
      }
    />
  );
}
