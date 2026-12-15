'use client';

import { useSyncExternalStore } from 'react';
import { uploadLabAction } from '@/actions/patient-data';
import { guestUploadAction } from '@/actions/patient-guest';
import type { UploadFailure, UploadMode, UploadOrigin } from './lab-upload';

export type UploadDraft = {
  id: string;
  file?: File;
  preview?: string;
  origin: UploadOrigin;
  status: 'selected' | 'uploading' | 'uploaded' | 'failed';
  caseId?: string;
  failure?: UploadFailure;
  message?: string;
};

// File contents stay in memory for this journey, never in URLs or browser storage.
const drafts: Record<UploadMode, UploadDraft | null> = { patient: null, guest: null };
const listeners = new Set<() => void>();
function publish(mode: UploadMode, draft: UploadDraft | null) {
  drafts[mode] = draft;
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const serverSnapshot = () => null;

export function useUploadDraft(mode: UploadMode) {
  return useSyncExternalStore(subscribe, () => drafts[mode], serverSnapshot);
}

export function stageLabUpload(
  mode: UploadMode,
  origin: UploadOrigin,
  file?: File,
  failure?: UploadFailure,
) {
  if (drafts[mode]?.preview) URL.revokeObjectURL(drafts[mode]!.preview!);
  const id = crypto.randomUUID();
  publish(mode, {
    id,
    file,
    preview: file?.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
    origin,
    status: failure ? 'failed' : 'selected',
    failure,
  });
  return id;
}

export function clearLabUpload(mode: UploadMode, caseId: string) {
  if (drafts[mode]?.caseId === caseId) {
    if (drafts[mode]?.preview) URL.revokeObjectURL(drafts[mode]!.preview!);
    publish(mode, null);
  }
}

export async function uploadSelectedLab(mode: UploadMode, retry = false) {
  const draft = drafts[mode];
  if (!draft?.file || draft.status === 'uploading' || draft.status === 'uploaded') return;
  if (draft.status === 'failed' && !retry) return;
  // Claim the draft before awaiting, including across React Strict Mode remounts.
  publish(mode, { ...draft, status: 'uploading', failure: undefined, message: undefined });
  const form = new FormData();
  form.set('file', draft.file);
  try {
    const result = await (mode === 'guest' ? guestUploadAction(form) : uploadLabAction(form));
    if (drafts[mode]?.id !== draft.id) return;
    if (result.ok) {
      publish(mode, { ...draft, status: 'uploaded', caseId: result.data.caseId });
    } else {
      const status = result.status;
      const failure: UploadFailure =
        status === 401
          ? 'session'
          : status === 403 && mode === 'guest'
            ? 'limit'
            : status !== undefined && [0, 502, 503, 504].includes(status)
              ? 'network'
              : 'upload';
      publish(mode, { ...draft, status: 'failed', failure, message: result.message });
    }
  } catch {
    if (drafts[mode]?.id === draft.id)
      publish(mode, { ...draft, status: 'failed', failure: 'network' });
  }
}
